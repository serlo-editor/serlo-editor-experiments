import { expect, test } from "bun:test"

import { useTestDom } from "@editor/test-utils/dom"

import { renderStaticRichText } from "./static.ts"

useTestDom()

function render(html: string) {
  const root = document.createElement("div")
  root.innerHTML = html
  renderStaticRichText(root)
  return root
}

test("groups adjacent images into a gallery and drops images without a source", () => {
  const root = render(
    '<img src="a"><img src="b"><p>text</p><img src="c"><p>text</p><img src="d"><img src=""><img src="e">',
  )

  const galleries = [...root.querySelectorAll(".image-gallery")].map((gallery) =>
    [...gallery.children].map((image) => image.getAttribute("src")),
  )
  expect(galleries).toEqual([
    ["a", "b"],
    ["d", "e"],
  ])
  expect(root.querySelectorAll("img")).toHaveLength(5)
})

test("typesets formulas from their TeX", () => {
  const root = render('<p><span class="math" data-latex="x^2"></span></p>')

  expect(root.querySelector(".math math msup")?.textContent).toBe("x2")
})

test("spoilers start collapsed", () => {
  const root = render(
    '<div class="spoiler"><div class="spoiler__title">Tipp</div><div class="spoiler__content"><p>Lösung</p></div></div>',
  )

  const details = root.querySelector("details")
  expect(details?.open).toBe(false)
  expect(details?.querySelector("summary")?.textContent).toBe("Tipp")
  expect(details?.querySelector(".spoiler__content")?.textContent).toBe("Lösung")
})

test("opens links in a new tab without crawlers following and removes script URLs", () => {
  const root = render(
    '<a href="javascript:alert(1)">a</a><a href="serlo.org" target="_self" rel="author">b</a>',
  )
  const [script, link] = root.querySelectorAll("a")

  expect(script?.hasAttribute("href")).toBe(false)
  expect(link?.getAttribute("href")).toBe("https://serlo.org")
  expect(link?.getAttribute("target")).toBe("_blank")
  expect(link?.getAttribute("rel")?.split(" ")).toEqual(
    expect.arrayContaining(["nofollow", "noopener"]),
  )
})
