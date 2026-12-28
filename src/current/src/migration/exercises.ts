import type { RichTextJSON } from "@editor/rich-text"

import type { ElementSnapshot } from "../blocks/arrangement/element.ts"
import {
  convertPlugin,
  convertReference,
  onlyNodes,
  toParts,
  wrap,
  type Context,
  type Part,
} from "./plugins.ts"
import {
  childrenOf,
  convertText,
  orParagraph,
  paragraph,
  plainText,
  toGapContent,
  toPlainText,
} from "./rich-text.ts"
import { get, items, readNumber, readString, type Source } from "./source.ts"

/** The old exercise: a task with an optional interactive part and solution. */
export function convertExercise(source: Source, context: Context): Part[] {
  const state = get(source, "state")
  reportLicense(state, context)
  const task = convertPlugin(get(state, "content"), context)
  const interactive = get(state, "interactive")
  const solution = convertSolution(get(state, "solution"), context)
  if (interactive.value === undefined || interactive.value === null) return [...task, ...solution]

  // The task can contain exercises itself, in a spoiler. They stay in front of this one.
  const lastElement = task.findLastIndex(({ kind }) => kind !== "node")
  return [
    ...task.slice(0, lastElement + 1),
    ...convertInteractive(
      interactive,
      onlyNodes(task.slice(lastElement + 1), source, context),
      context,
    ),
    ...solution,
  ]
}

function convertSolution(source: Source, context: Context): Part[] {
  const state = get(source, "state")
  reportLicense(state, context)
  const prerequisite = convertReference(get(state, "prerequisite"), "id", context)
  const strategy = convertPlugin(get(state, "strategy"), context)
  const parts = [
    ...(prerequisite.length > 0
      ? toParts([paragraph(plainText("Für diese Aufgabe benötigst Du folgendes Grundwissen:"))])
      : []),
    ...prerequisite,
    ...(strategy.length > 0
      ? wrap("box", [], strategy, source, context, { type: "approach" })
      : []),
    ...convertPlugin(get(state, "steps"), context),
  ]
  const title = [paragraph(plainText("Lösungsvorschlag"))]
  return parts.length === 0 ? [] : wrap("spoiler", title, parts, source, context)
}

function reportLicense(state: Source, { report }: Context): void {
  const license = get(state, "licenseId")
  if (typeof license.value === "number") report(license, "License of an exercise or solution.")
}

/** The interactive part becomes an element that includes the task, if there is a field for it. */
export function convertInteractive(source: Source, task: RichTextJSON[], context: Context): Part[] {
  switch (readString(source, "plugin")) {
    case "scMcExercise":
      return [toPart(convertChoice(source, task, context))]
    case "inputExercise":
      return [toPart(convertInput(source, task, context))]
    case "textAreaExercise":
      return [
        toPart({ type: "free-text", id: context.createId(source), task: doc(task), minLength: 0 }),
      ]
    case "blanksExercise":
      return [...toParts(task), toPart(convertBlanks(source, context))]
    case "dropzoneImage":
      return [toPart(convertDropzones(source, task, context))]
    default:
      return [...toParts(task), ...convertPlugin(source, context)]
  }
}

function toPart(element: ElementSnapshot): Part {
  return { kind: "element", element }
}

function doc(nodes: RichTextJSON[]): RichTextJSON {
  return { type: "doc", content: orParagraph(nodes) }
}

function convertChoice(source: Source, task: RichTextJSON[], context: Context): ElementSnapshot {
  const { report, createId } = context
  const state = get(source, "state")
  const options = items(get(state, "answers")).map((answer) => {
    reportFeedback(answer, context)
    const content = get(answer, "content")
    return {
      id: createId(content),
      text: convertPlainText(content, context),
      correct: get(answer, "isCorrect").value === true,
    }
  })
  const isSingle = get(state, "isSingleChoice").value === true
  const correctCount = options.filter(({ correct }) => correct).length
  if (isSingle && correctCount > 1) {
    report(source, "Single choice with several correct answers became multiple choice.")
  }
  return {
    type: isSingle && correctCount <= 1 ? "single-choice" : "multiple-choice",
    id: createId(source),
    task: doc(task),
    options,
  }
}

function convertInput(source: Source, task: RichTextJSON[], context: Context): ElementSnapshot {
  const { report, createId } = context
  const state = get(source, "state")
  const answers = items(get(state, "answers"))
  for (const answer of answers) reportFeedback(answer, context)
  if (readString(state, "type") !== "input-string-normalized-match-challenge") {
    report(source, "Other spellings of the same number no longer count as correct.")
  }
  const unit = readString(state, "unit").trim()
  return {
    type: "text-input",
    id: createId(source),
    // There is no field for the unit, but learners need to know it.
    task: doc(unit === "" ? task : [...task, paragraph(plainText(`(${unit})`))]),
    answers: answers
      .filter((answer) => get(answer, "isCorrect").value === true)
      .map((answer) => readString(answer, "value")),
  }
}

function reportFeedback(answer: Source, context: Context): void {
  const feedback = get(answer, "feedback")
  if (convertText(get(feedback, "state"), () => {}).length > 0) {
    context.report(feedback, "Feedback for an answer.")
  }
}

function convertBlanks(source: Source, context: Context): ElementSnapshot {
  const { report, createId } = context
  const state = get(source, "state")
  const text = get(state, "text")
  const nodes =
    readString(text, "plugin") === "serloTable"
      ? convertBlanksTable(text, context)
      : convertText(get(text, "state"), report)
  const base = { id: createId(source), content: doc(toGapContent(nodes, text, report)) }
  if (readString(state, "mode") !== "drag-and-drop") return { type: "fill-in-the-blank", ...base }
  return {
    type: "drag-and-drop-blanks",
    ...base,
    distractors: items(get(state, "extraDraggableAnswers")).map((answer) => ({
      id: createId(answer),
      text: readString(answer, "answer"),
    })),
  }
}

function convertBlanksTable(table: Source, { report }: Context): RichTextJSON[] {
  report(table, "Table with blanks, its rows became paragraphs.")
  return items(get(table, "state", "rows")).map((row) =>
    paragraph(
      items(get(row, "columns")).flatMap((column, index) => [
        ...(index > 0 ? plainText(" | ") : []),
        ...convertText(get(column, "content", "state"), report).flatMap(childrenOf),
      ]),
    ),
  )
}

function convertDropzones(source: Source, task: RichTextJSON[], context: Context): ElementSnapshot {
  const { report, createId } = context
  const state = get(source, "state")
  const image = readString(state, "backgroundImage", "state", "src")
  if (image === "") report(source, "Drop zones without a background image.")
  const convertAnswers = (answers: Source) =>
    items(answers).flatMap((answer) => {
      const text = convertPlainText(get(answer, "text"), context)
      if (readString(answer, "image", "state", "src") !== "") {
        report(get(answer, "image"), "Image as an answer.")
      }
      return text === "" ? [] : [{ id: createId(answer), text }]
    })
  return {
    type: "image-drag-and-drop",
    id: createId(source),
    task: doc(task),
    image,
    zonesVisible: readString(state, "dropzoneVisibility") !== "none",
    zones: items(get(state, "answerZones")).map((zone) => ({
      id: createId(zone),
      title: readString(zone, "name"),
      x: toPercent(readNumber(zone, "position", "left")),
      y: toPercent(readNumber(zone, "position", "top")),
      width: toPercent(readNumber(zone, "layout", "width")),
      height: toPercent(readNumber(zone, "layout", "height")),
      answers: convertAnswers(get(zone, "answers")),
    })),
    distractors: convertAnswers(get(state, "extraDraggableAnswers")),
  }
}

function toPercent(fraction: number): number {
  return Math.round(Math.min(1, Math.max(0, fraction)) * 100)
}

function convertPlainText(textPlugin: Source, context: Context): string {
  const nodes = onlyNodes(convertPlugin(textPlugin, context), textPlugin, context)
  return toPlainText(nodes, textPlugin, context.report)
}

export function convertInteractiveVideo(source: Source, context: Context): Part[] {
  const { report, createId } = context
  const state = get(source, "state")
  const marks = items(get(state, "marks")).flatMap((mark) => {
    const parts = convertPlugin(get(mark, "child"), context)
    const [child, ...others] = parts.flatMap((part) =>
      part.kind === "element" &&
      part.element.type !== "text" &&
      part.element.type !== "interactive-video"
        ? [part.element]
        : [],
    )
    if (!child) {
      report(mark, "Mark without an interactive exercise.")
      return []
    }
    if (others.length > 0 || parts.some(({ kind }) => kind === "node")) {
      report(mark, "Content next to the exercise of a mark, e.g. its solution.")
    }
    return [
      {
        title: readString(mark, "title"),
        time: Math.max(0, Math.round(readNumber(mark, "startTime"))),
        autoOpen: get(mark, "autoOpen").value === true,
        required: get(mark, "mandatory").value === true,
        child,
      },
    ]
  })
  const src = readString(state, "video", "state", "src")
  return [toPart({ type: "interactive-video", id: createId(source), src, marks })]
}
