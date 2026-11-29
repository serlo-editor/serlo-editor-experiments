import { expect, test } from "bun:test"

import { mapScrollPosition, type AnchorPair } from "./scroll-position"

const anchors: AnchorPair[] = [
  { source: 0, target: 0 },
  { source: 100, target: 250 },
  { source: 300, target: 350 },
  { source: 500, target: 900 },
]

test("interpolates between document anchors, not scroll percentages", () => {
  expect(mapScrollPosition(50, anchors, 900)).toBe(125)
  expect(mapScrollPosition(200, anchors, 900)).toBe(300)
  expect(mapScrollPosition(400, anchors, 900)).toBe(625)
  expect(
    mapScrollPosition(
      250,
      anchors.map(({ source, target }) => ({ source: target, target: source })),
      500,
    ),
  ).toBe(100)
})

test("preserves start and end and clamps out-of-range scroll positions", () => {
  expect(mapScrollPosition(-20, anchors, 900)).toBe(0)
  expect(mapScrollPosition(0, anchors, 900)).toBe(0)
  expect(mapScrollPosition(500, anchors, 900)).toBe(900)
  expect(mapScrollPosition(999, anchors, 900)).toBe(900)
})

test("works with no matches or a single match", () => {
  expect(
    mapScrollPosition(
      25,
      [
        { source: 0, target: 0 },
        { source: 100, target: 300 },
      ],
      300,
    ),
  ).toBe(75)
  expect(
    mapScrollPosition(
      75,
      [
        { source: 0, target: 0 },
        { source: 50, target: 200 },
        { source: 100, target: 300 },
      ],
      300,
    ),
  ).toBe(250)
})

test("handles duplicate positions and unscrollable documents", () => {
  expect(
    mapScrollPosition(
      0,
      [
        { source: 0, target: 0 },
        { source: 0, target: 300 },
      ],
      300,
    ),
  ).toBe(0)
  expect(
    mapScrollPosition(
      25,
      [
        { source: 0, target: 0 },
        { source: 0, target: 50 },
        { source: 100, target: 200 },
      ],
      200,
    ),
  ).toBe(87.5)
  expect(
    mapScrollPosition(
      25,
      [
        { source: 0, target: 0 },
        { source: 100, target: 0 },
      ],
      0,
    ),
  ).toBe(0)
})
