import { expect, test } from "bun:test"

import { renderToStaticMarkup } from "react-dom/server"

import { Choice } from "./choice"

test("single choice renders one radio group with accessible option labels", () => {
  const html = renderToStaticMarkup(
    <Choice kind="single" prompt="Wähle aus" options={["Karotte", "Paprika"]} />,
  )

  expect(html).toContain("Wähle aus")
  expect(html.match(/type="radio"/g)).toHaveLength(2)
  expect(html).toContain("Karotte")
  expect(html).toContain("Paprika")
})

test("multiple choice renders independently selectable checkboxes without prompt", () => {
  const html = renderToStaticMarkup(<Choice kind="multiple" options={["A", "B"]} />)

  expect(html.match(/type="checkbox"/g)).toHaveLength(2)
  expect(html).not.toContain("exercise-prompt")
})
