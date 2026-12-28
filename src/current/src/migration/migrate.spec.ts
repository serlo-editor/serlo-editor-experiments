import { expect, test } from "bun:test"

import { validate } from "@editor/schema"
import { inspectExercise } from "@editor/test-utils/inspect-exercise"
import { loadExpressionEvaluator } from "@editor/utils/math-expression"

import { TextInput } from "../blocks/text-input/TextInput.tsx"
import { Worksheet } from "../blocks/worksheet/Worksheet.tsx"
import { migrate } from "./migrate.ts"

// Unchanged content of serlo.org (CC BY-SA 4.0) from github.com/elbotho/serlo-content.
const fixtures = {
  137077: ["text-input", "text"],
  142464: ["text", "multiple-choice", "text", "multiple-choice", "text"],
  1773: ["text"],
  256633: ["text"],
}

test.each(Object.entries(fixtures))("migrates serlo.org/%s", async (id, types) => {
  const entity = await Bun.file(`${import.meta.dir}/fixtures/${id}.json`).json()
  const document: unknown = JSON.parse(entity.content)
  const { worksheet, losses } = migrate(document)

  expect(validate(Worksheet, worksheet)).toEqual([])
  expect(worksheet.items.map(({ type }): string => type)).toEqual(types)
  const migrated = collectStrings(worksheet).join("\n")
  const lost = losses.map(({ path }) => path)
  const missing = collectTexts(document).filter(
    ({ text, path }) =>
      !migrated.includes(text) && !lost.some((lostPath) => path.startsWith(lostPath)),
  )
  expect(missing).toEqual([])
})

test("rejects JSON that is not an old document", () => {
  expect(() => migrate({ type: "worksheet" })).toThrow(TypeError)
})

test("converts formatting, links and formulas", () => {
  const { content, losses } = migrateContent(
    text(
      { type: "h", level: 2, children: [{ text: "Titel" }] },
      p(
        { text: "a", strong: true, em: true, code: true },
        { type: "a", href: "/1555", children: [{ text: "b" }] },
        { type: "math", src: "x^2", inline: true, children: [{ text: "" }] },
        { text: "c\nd" },
        {},
      ),
      {
        type: "ordered-list",
        children: [
          { type: "list-item", children: [{ type: "list-item-child", children: [{ text: "e" }] }] },
        ],
      },
    ),
  )

  expect(content).toMatchObject([
    { type: "heading", attrs: { level: 2 } },
    {
      type: "paragraph",
      content: [
        { text: "a", marks: [{ type: "bold" }, { type: "italic" }, { type: "code" }] },
        { text: "b", marks: [{ type: "link", attrs: { href: "https://serlo.org/1555" } }] },
        { type: "math", attrs: { latex: "x^2", display: false } },
        { text: "c" },
      ],
    },
    { type: "paragraph", content: [{ text: "d" }] },
    { type: "list", attrs: { kind: "ordered" }, content: [{ type: "paragraph" }] },
  ])
  expect(losses).toEqual([])
})

test("moves explanations between equations to the following step", () => {
  const step = (left: string, explanation: string) => ({
    left,
    sign: "less-than",
    right: "1",
    transform: "+1",
    explanation: text(p({ text: explanation })),
  })
  const { content } = migrateContent(
    plugin("equations", {
      firstExplanation: text(p({ text: "first" })),
      steps: [step("a", "50 %"), step("b", "last")],
      transformationTarget: "equation",
    }),
  )

  expect(content).toMatchObject([
    { type: "paragraph", content: [{ text: "first" }] },
    {
      type: "equationChain",
      attrs: {
        steps: [
          { left: "a", sign: "<", right: "1", operation: "+1", note: "" },
          { left: "b", sign: "<", right: "1", operation: "+1", note: "\\text{50 \\%}" },
        ],
      },
    },
    { type: "paragraph", content: [{ text: "last" }] },
  ])
})

test("keeps media that cannot be embedded as links and reports unsupported plugins", () => {
  const { content, losses } = migrateContent(
    plugin("video", { src: "https://youtu.be/dQw4w9WgXcQ", alt: "" }),
    plugin("video", { src: "https://vimeo.com/1", alt: "" }),
    plugin("h5p", "x"),
  )

  expect(content).toMatchObject([
    { type: "video" },
    { type: "paragraph", content: [{ text: "https://vimeo.com/1" }] },
  ])
  expect(losses).toEqual([
    { path: "state[1]", message: "Embedded video became a link." },
    { path: "state[2]", message: 'Plugin "h5p" is not supported.' },
  ])
})

test("combines the task of an exercise with its interactive part", () => {
  const { items, losses } = migrateItems(
    exercise(
      plugin("scMcExercise", {
        isSingleChoice: true,
        answers: [
          {
            content: text(
              p({ text: "yes", strong: true }, { type: "math", src: "x", inline: true }),
            ),
            isCorrect: true,
            feedback: text(p({})),
          },
          { content: text(p({ text: "no" })), isCorrect: false, feedback: text(p({ text: "?" })) },
        ],
      }),
    ),
    exercise(
      plugin("inputExercise", {
        type: "input-string-normalized-match-challenge",
        unit: "km",
        answers: [
          { value: "1", isCorrect: true, feedback: text(p({ text: "Super" })) },
          { value: "2", isCorrect: false, feedback: text(p({ text: "Fast" })) },
        ],
      }),
    ),
    exercise(plugin("textAreaExercise", {})),
  )

  expect(items).toMatchObject([
    {
      type: "single-choice",
      task: { content: [task] },
      options: [
        {
          text: {
            content: [{ content: [{ text: "yes" }, { type: "math", attrs: { latex: "x" } }] }],
          },
          correct: true,
          feedback: "",
        },
        { correct: false, feedback: "?" },
      ],
    },
    {
      type: "text-input",
      task: { content: [task, { content: [{ text: "(km)" }] }] },
      answers: [{ text: "1", feedback: "Super" }],
      comparison: "text",
    },
    { type: "free-text", task: { content: [task] }, minLength: 0 },
  ])
  expect(losses).toEqual([
    {
      path: "state[0].state.interactive.state.answers[0].content",
      message: "Bold, italic or linked text in an answer option.",
    },
    {
      path: "state[1].state.interactive.state.answers[1].feedback",
      message: "Feedback for an answer.",
    },
  ])
})

test("turns single choice with several correct answers into multiple choice", () => {
  const answer = { content: text(p({ text: "a" })), isCorrect: true, feedback: text(p({})) }
  const { items, losses } = migrateItems(
    plugin("scMcExercise", { isSingleChoice: true, answers: [answer, answer] }),
  )

  expect(items).toMatchObject([{ type: "multiple-choice" }])
  expect(losses).toHaveLength(1)
})

test.each([
  ["input-number-exact-match-challenge", "1,5", "1.5", 1],
  ["input-expression-equal-match-challenge", "2", "sqrt(4)", 0],
  ["input-string-normalized-match-challenge", "ab", "AB", 0],
])("accepts answers to %s", async (type, value, submission, lossCount) => {
  await loadExpressionEvaluator()
  const { items, losses } = migrateItems(
    plugin("inputExercise", { type, unit: "", answers: [{ value, isCorrect: true }] }),
  )

  const [unit] = items
  if (unit?.type !== "text-input") throw new Error("Expected a text input.")
  const grade = (value: string) => inspectExercise(TextInput, { unit, answer: { value } })
  expect(grade(submission)).toMatchObject({ result: { correct: true } })
  expect(grade("7")).toMatchObject({ result: { correct: false } })
  expect(losses).toHaveLength(lossCount)
})

test("keeps tables with blanks but not what they cannot contain", () => {
  const cell = (content: object) => ({ content })
  const { items, losses } = migrateItems(
    plugin("blanksExercise", {
      mode: "typing",
      text: plugin("serloTable", {
        tableType: "OnlyColumnHeader",
        rows: [
          { columns: [cell(text(p({ text: "x" }))), cell(plugin("image", { src: "a.png" }))] },
          {
            columns: [
              cell(text(p({ type: "textBlank", blankId: "a", correctAnswers: [{ answer: "1" }] }))),
              cell(text(p({}))),
            ],
          },
        ],
      }),
    }),
  )

  expect(items).toMatchObject([
    {
      type: "fill-in-the-blank",
      content: {
        content: [
          {
            type: "table",
            content: [
              { content: [{ type: "tableHeaderCell" }, { type: "tableHeaderCell" }] },
              { content: [{ content: [{ content: [{ text: "1" }] }] }, { type: "tableCell" }] },
            ],
          },
        ],
      },
    },
  ])
  expect(losses.map(({ message }) => message)).toEqual(['"image" in a text with blanks.'])
})

test("puts the task in front of texts with blanks", () => {
  const blanks = (mode: string) =>
    plugin("blanksExercise", {
      mode,
      text: text(
        p(
          { text: "1 + 1 = " },
          {
            type: "textBlank",
            blankId: "sum",
            correctAnswers: [{ answer: "2" }, { answer: "zwei" }],
            acceptMathEquivalents: false,
            children: [{ text: "" }],
          },
        ),
      ),
      extraDraggableAnswers: [{ answer: "3" }],
    })
  const { items, losses } = migrateItems(exercise(blanks("typing")), blanks("drag-and-drop"))

  const content = {
    content: [
      {
        content: [
          { text: "1 + 1 = " },
          {
            text: "2",
            marks: [
              {
                type: "gap",
                attrs: { id: "sum", alternatives: ["zwei"], acceptsSameValue: false },
              },
            ],
          },
        ],
      },
    ],
  }
  expect(items).toMatchObject([
    { type: "text", content: { content: [task] } },
    { type: "fill-in-the-blank", content },
    { type: "drag-and-drop-blanks", content, distractors: [{ text: "3" }] },
  ])
  expect(losses.map(({ message }) => message)).toEqual([
    "Only the first answer of each blank counts as correct for drag and drop.",
  ])
})

test("converts drop zones from fractions to percent", () => {
  const { items, losses } = migrateItems(
    plugin("dropzoneImage", {
      answerZones: [
        {
          id: "zone",
          name: "Zone",
          position: { left: 0.05, top: 0.1 },
          layout: { width: 0.2, height: 0.333 },
          answers: [
            { id: "answer", text: text(p({ text: "A" })), image: plugin("image", { src: "" }) },
            { id: "picture", text: text(p({})), image: plugin("image", { src: "b.png" }) },
          ],
        },
      ],
      backgroundImage: plugin("image", { src: "a.png", alt: "A" }),
      dropzoneVisibility: "none",
      extraDraggableAnswers: [],
    }),
  )

  expect(items).toMatchObject([
    {
      image: "a.png",
      imageAlt: "A",
      zonesVisible: false,
      zones: [
        {
          title: "Zone",
          x: 5,
          y: 10,
          width: 20,
          height: 33,
          answers: [{ id: "answer", text: "A" }],
        },
      ],
      distractors: [],
    },
  ])
  expect(losses.map(({ message }) => message)).toEqual(["Image as an answer."])
})

test("converts interactive videos with their exercises", () => {
  const mark = (child: object) => ({
    title: "Mark",
    startTime: 1.6,
    autoOpen: true,
    mandatory: false,
    child,
  })
  const { items, losses } = migrateItems(
    plugin("interactiveVideo", {
      video: plugin("video", { src: "https://youtu.be/dQw4w9WgXcQ", alt: "" }),
      marks: [mark(exercise(plugin("textAreaExercise", {}))), mark(exercise())],
    }),
  )

  expect(items).toMatchObject([
    {
      type: "interactive-video",
      src: "https://youtu.be/dQw4w9WgXcQ",
      marks: [{ title: "Mark", time: 2, autoOpen: true, child: { type: "free-text" } }],
    },
  ])
  expect(losses).toEqual([
    { path: "state[0].state.marks[1]", message: "Mark without an interactive exercise." },
  ])
})

test("unwraps spoilers with exercises and keeps group exercises apart", () => {
  const { items, losses } = migrateItems(
    plugin("spoiler", {
      title: "Mehr",
      content: plugin("rows", [exercise(plugin("textAreaExercise", {}))]),
    }),
    plugin("exerciseGroup", { content: plugin("rows", []), exercises: [exercise(), exercise()] }),
  )

  expect(items.map(({ type }) => type)).toEqual(["text", "free-text", "text", "text"])
  expect(losses).toHaveLength(1)
})

test("gives copied plugins with the same ID distinct ones", () => {
  const copy = { ...plugin("textAreaExercise", {}), id: "same" }
  const { items } = migrateItems(copy, copy)

  expect(items[0]?.id).toBe("same")
  expect(items[1]?.id).not.toBe("same")
})

const task = { type: "paragraph", content: [{ text: "Task" }] }

function exercise(interactive?: object) {
  return plugin("exercise", {
    content: plugin("rows", [text(p({ text: "Task" }))]),
    ...(interactive && { interactive }),
  })
}

function plugin(name: string, state: unknown) {
  return { plugin: name, state }
}

function text(...state: object[]) {
  return plugin("text", state)
}

function p(...children: object[]) {
  return { type: "p", children }
}

function migrateItems(...rows: object[]) {
  const { worksheet, losses } = migrate(plugin("rows", rows))
  expect(validate(Worksheet, worksheet)).toEqual([])
  return { items: worksheet.items, losses }
}

function migrateContent(...rows: object[]) {
  const { items, losses } = migrateItems(...rows)
  const [item] = items
  if (items.length !== 1 || item?.type !== "text") throw new Error("Expected a single text.")
  return { content: item.content.content, losses }
}

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value]
  if (typeof value !== "object" || value === null) return []
  return Object.values(value).flatMap(collectStrings)
}

/** Everything learners could read: texts and formulas, but not the unused text inside formulas. */
function collectTexts(value: unknown, path = ""): { text: string; path: string }[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectTexts(item, `${path}[${index}]`))
  }
  if (typeof value !== "object" || value === null) return []
  if ("type" in value && value.type === "math" && "src" in value) {
    return [{ text: String(value.src), path }]
  }
  if ("text" in value && typeof value.text === "string") {
    return value.text
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => ({ text: line, path }))
  }
  return Object.entries(value).flatMap(([key, child]) =>
    collectTexts(child, path === "" ? key : `${path}.${key}`),
  )
}
