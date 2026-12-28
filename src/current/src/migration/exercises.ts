import type { RichTextJSON } from "@editor/rich-text"

import type { ElementSnapshot } from "../blocks/arrangement/element.ts"
import {
  convertPlugin,
  convertReference,
  convertTable,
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
  toOptionText,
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
  const answers = items(get(state, "answers"))
  const base = { id: createId(source), task: doc(task) }
  const convertOption = (answer: Source) => {
    const content = get(answer, "content")
    const nodes = onlyNodes(convertPlugin(content, context), content, context)
    return {
      id: createId(content),
      text: toOptionText(nodes, content, report),
      correct: isCorrect(answer),
    }
  }

  const isSingle = get(state, "isSingleChoice").value === true
  if (isSingle && answers.filter(isCorrect).length <= 1) {
    const options = answers.map((answer) => ({
      ...convertOption(answer),
      feedback: convertPlainText(get(answer, "feedback"), context),
    }))
    return { type: "single-choice", ...base, options }
  }
  if (isSingle) {
    report(source, "Single choice with several correct answers became multiple choice.")
  }
  for (const answer of answers) reportFeedback(answer, context)
  return { type: "multiple-choice", ...base, options: answers.map(convertOption) }
}

const comparisons: Readonly<Record<string, string>> = {
  "input-string-normalized-match-challenge": "text",
  "input-expression-equal-match-challenge": "expression",
}

function convertInput(source: Source, task: RichTextJSON[], context: Context): ElementSnapshot {
  const { report, createId } = context
  const state = get(source, "state")
  const answers = items(get(state, "answers"))
  // Only accepted answers exist now, so there is no place for feedback on typical mistakes.
  for (const answer of answers) if (!isCorrect(answer)) reportFeedback(answer, context)
  const comparison = comparisons[readString(state, "type")] ?? "number"
  if (comparison === "number") {
    report(source, "Calculations with the same value, such as 2/2 for 1, count as correct now.")
  }
  const unit = readString(state, "unit").trim()
  return {
    type: "text-input",
    id: createId(source),
    // There is no field for the unit, but learners need to know it.
    task: doc(unit === "" ? task : [...task, paragraph(plainText(`(${unit})`))]),
    answers: answers
      .filter(isCorrect)
      .map((answer) => ({
        text: readString(answer, "value"),
        feedback: convertPlainText(get(answer, "feedback"), context),
      })),
    comparison,
  }
}

function isCorrect(answer: Source): boolean {
  return get(answer, "isCorrect").value === true
}

function reportFeedback(answer: Source, { report }: Context): void {
  const feedback = get(answer, "feedback")
  if (convertText(get(feedback, "state"), () => {}).length > 0) {
    report(feedback, "Feedback for an answer.")
  }
}

function convertBlanks(source: Source, context: Context): ElementSnapshot {
  const { report, createId } = context
  const state = get(source, "state")
  const text = get(state, "text")
  const nodes =
    readString(text, "plugin") === "serloTable"
      ? [convertTable(get(text, "state"), context)]
      : convertText(get(text, "state"), report)
  const base = { id: createId(source), content: doc(toGapContent(nodes, text, report)) }
  if (readString(state, "mode") !== "drag-and-drop") return { type: "fill-in-the-blank", ...base }
  if (hasAlternatives(nodes)) {
    report(text, "Only the first answer of each blank counts as correct for drag and drop.")
  }
  return {
    type: "drag-and-drop-blanks",
    ...base,
    distractors: items(get(state, "extraDraggableAnswers")).map((answer) => ({
      id: createId(answer),
      text: readString(answer, "answer"),
    })),
  }
}

function hasAlternatives(nodes: readonly RichTextJSON[]): boolean {
  return nodes.some(
    (node) =>
      node.marks?.some(({ type, attrs }) => type === "gap" && attrs?.alternatives.length > 0) ||
      hasAlternatives(childrenOf(node)),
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
    imageAlt: readString(state, "backgroundImage", "state", "alt"),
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
