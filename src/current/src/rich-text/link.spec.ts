import { expect, test } from "bun:test"

import { parseLink } from "./link.ts"

test.each([
  ["https://serlo.org/a", "https://serlo.org/a"],
  ["serlo.org", "https://serlo.org"],
  ["mailto:hi@example.org", "mailto:hi@example.org"],
  ["javascript:alert(1)", null],
  ["", null],
])("parses %j as %j", (text, href) => {
  expect(parseLink(text)).toBe(href)
})
