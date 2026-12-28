import { expect, test } from "bun:test"

import { relativeTime } from "./relative-time.ts"

const now = new Date("2026-12-28T12:00:00Z").getTime()

test.each([
  ["2026-12-28T11:59:30Z", "gerade eben"],
  ["2026-12-28T11:59:00Z", "vor 1 Minute"],
  ["2026-12-28T11:00:01Z", "vor 59 Minuten"],
  ["2026-12-28T10:00:00Z", "vor 2 Stunden"],
  ["2026-12-25T12:00:00Z", "vor 3 Tagen"],
  ["2026-10-20T12:00:00Z", "vor 2 Monaten"],
  ["2025-12-01T12:00:00Z", "vor 1 Jahr"],
])("%s is %s", (time, text) => {
  expect(relativeTime(new Date(time).getTime(), now)).toBe(text)
})
