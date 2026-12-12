import { expect, test } from "bun:test"

import { mapScrollPosition, type AnchorPair } from "./scroll-position"

const anchors: AnchorPair[] = [
  { source: 0, target: 0 },
  { source: 100, target: 250 },
  { source: 300, target: 350 },
  { source: 500, target: 900 },
]

test("maps exact anchors and interpolates between neighboring anchors", () => {
  expect(mapScrollPosition(50, anchors, 900)).toBe(125)
  expect(mapScrollPosition(100, anchors, 900)).toBe(250)
  expect(mapScrollPosition(200, anchors, 900)).toBe(300)
  expect(mapScrollPosition(400, anchors, 900)).toBe(625)
})

test("clamps out-of-range scroll positions to the document boundaries", () => {
  expect(mapScrollPosition(-20, anchors, 900)).toBe(0)
  expect(mapScrollPosition(999, anchors, 900)).toBe(900)
})

test("scrolls proportionally when only the endpoints match", () => {
  const endpoints = [
    { source: 0, target: 0 },
    { source: 100, target: 300 },
  ]

  expect(mapScrollPosition(25, endpoints, 300)).toBe(75)
})

test("interpolates from the last anchor at a duplicate position", () => {
  const duplicates = [
    { source: 0, target: 0 },
    { source: 0, target: 50 },
    { source: 100, target: 200 },
  ]

  expect(mapScrollPosition(25, duplicates, 200)).toBe(87.5)
})

test("stays at the top when either document cannot scroll", () => {
  const fixedSource = [
    { source: 0, target: 0 },
    { source: 0, target: 300 },
  ]

  expect(mapScrollPosition(0, fixedSource, 300)).toBe(0)
  expect(mapScrollPosition(25, anchors, 0)).toBe(0)
})
