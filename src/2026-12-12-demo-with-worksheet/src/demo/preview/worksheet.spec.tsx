import { expect, test } from "bun:test"

import { renderToStaticMarkup } from "react-dom/server"

import { CheckBar, useAnswerCheck } from "./shared"
import { WorksheetPhase } from "./worksheet"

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
