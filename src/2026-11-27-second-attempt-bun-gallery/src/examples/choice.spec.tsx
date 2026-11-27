import { expect, test } from "bun:test"

import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import { SingleChoice } from "./choice"

test("single choice exposes one selected radio answer", () => {
  const markup = renderToStaticMarkup(
    createElement(SingleChoice, {
      name: "planet",
      prompt: "Which planet has two moons?",
      options: [
        { id: "earth", label: "Earth" },
        { id: "mars", label: "Mars" },
      ],
      value: "mars",
      onChange: () => {},
    }),
  )

  const earth = markup.match(/<input[^>]*value="earth"[^>]*>/)?.[0]
  const mars = markup.match(/<input[^>]*value="mars"[^>]*>/)?.[0]
  expect(earth).not.toContain('checked=""')
  expect(mars).toContain('checked=""')
  expect(markup).toContain("Which planet has two moons?")
})
