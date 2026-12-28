const format = new Intl.RelativeTimeFormat("de-DE")
const minute = 60_000
const units = [
  ["year", 365 * 24 * 60 * minute],
  ["month", 30 * 24 * 60 * minute],
  ["day", 24 * 60 * minute],
  ["hour", 60 * minute],
  ["minute", minute],
] as const

/** Says how long ago a time was, in the largest unit that fits, e.g. "vor 3 Tagen". */
export function relativeTime(time: number, now = Date.now()): string {
  const elapsed = now - time
  const unit = units.find(([, length]) => elapsed >= length)
  return unit ? format.format(-Math.floor(elapsed / unit[1]), unit[0]) : "gerade eben"
}
