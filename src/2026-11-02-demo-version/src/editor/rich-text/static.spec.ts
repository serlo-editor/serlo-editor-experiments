import { expect, test } from "bun:test"

import { Window } from "happy-dom"

import { renderStaticRichText } from "./static.ts"

test("groups two or more adjacent images into a gallery", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document")
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: Reflect.get(new Window(), "document"),
  })
  const root = document.createElement("div")
  root.innerHTML =
    '<img src="a"><img src="b"><p>text</p><img src="c"><p>text</p><img src="d"><img src=""><img src="e">'

  renderStaticRichText(root)

  expect(root.innerHTML).toBe(
    '<div class="image-gallery"><img src="a" draggable="false"><img src="b" draggable="false"></div>' +
      '<p>text</p><img src="c"><p>text</p>' +
      '<div class="image-gallery"><img src="d" draggable="false"><img src="e" draggable="false"></div>',
  )
  if (previous) Object.defineProperty(globalThis, "document", previous)
  else Reflect.deleteProperty(globalThis, "document")
})
