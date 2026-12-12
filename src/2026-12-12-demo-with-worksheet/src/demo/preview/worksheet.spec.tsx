import { expect, test } from "bun:test"

import { renderToStaticMarkup } from "react-dom/server"

import { TextInput } from "../../editor/content"
import { Worksheet } from "../../editor/content/worksheet"
import { createDocument } from "../../editor/schema/document"
import { FlatNodeStore } from "../../editor/storage/flat"
import { CheckBar, useAnswerCheck } from "./shared"
import { WorksheetPhase, WorksheetPreview } from "./worksheet"

function Answer({ canCheck, isCorrect }: { canCheck: boolean; isCorrect: boolean }) {
  const { status, isChecked, check, reset } = useAnswerCheck(canCheck, isCorrect)
  return (
    <div>
      <input aria-label="Antwort" readOnly={isChecked} />
      <CheckBar status={status} canCheck={canCheck} onCheck={check} onRetry={reset} />
    </div>
  )
}

test("worksheet reviews answered and missing questions without individual check buttons", () => {
  const html = renderToStaticMarkup(
    <WorksheetPhase value="review">
      <Answer canCheck isCorrect />
      <Answer canCheck isCorrect={false} />
      <Answer canCheck={false} isCorrect={false} />
    </WorksheetPhase>,
  )

  expect(html).toContain("✓ Genau richtig!")
  expect(html).toContain("✗ Das stimmt leider noch nicht ganz.")
  expect(html).toContain("Noch nicht beantwortet.")
  expect(html).not.toContain("Überprüfen")
  expect(html.match(/readOnly=""/g)).toHaveLength(3)
})

test("worksheet answering leaves answers editable and hides feedback", () => {
  const html = renderToStaticMarkup(
    <WorksheetPhase value="answering">
      <Answer canCheck isCorrect />
    </WorksheetPhase>,
  )

  expect(html).not.toContain("readOnly")
  expect(html).not.toContain("Genau richtig!")
  expect(html).not.toContain("Überprüfen")
})

test("standalone exercises retain individual check action", () => {
  const html = renderToStaticMarkup(<Answer canCheck isCorrect />)

  expect(html).toContain("Überprüfen")
  expect(html).not.toContain("readOnly")
})

test("worksheet offers one shared check action below its exercises", () => {
  const task = { type: "doc", content: [{ type: "paragraph" }] }
  const child = TextInput.createUnit({ task, answers: [] })
  const { root } = createDocument(
    new FlatNodeStore(),
    Worksheet,
    Worksheet.createUnit({ items: [{ position: 0, child }] }),
  )

  const html = renderToStaticMarkup(
    <WorksheetPreview handle={root} renderChild={() => <p>Aufgabe</p>} />,
  )

  expect(html).toMatch(/Aufgabe.*Überprüfen/s)
  expect(html.match(/<button/g)).toHaveLength(1)
})
