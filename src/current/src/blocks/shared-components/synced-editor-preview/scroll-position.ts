export type AnchorPair = { source: number; target: number }

// Pairs are ordered by source position and monotonic in target position.
export function mapScrollPosition(
  scrollTop: number,
  pairs: readonly AnchorPair[],
  targetMax: number,
): number {
  const first = pairs[0]
  const last = pairs.at(-1)
  if (!first || !last || first.source === last.source) return 0

  // Upper bound: exact anchor hits use the interval starting at that anchor.
  let low = 0
  let high = pairs.length
  while (low < high) {
    const middle = (low + high) >>> 1
    if ((pairs[middle]?.source ?? Infinity) <= scrollTop) low = middle + 1
    else high = middle
  }

  const a = pairs[Math.max(0, Math.min(low - 1, pairs.length - 2))]
  const b = pairs[Math.max(1, Math.min(low, pairs.length - 1))]
  if (!a || !b) return 0
  const distance = b.source - a.source
  const mapped =
    distance === 0
      ? b.target
      : a.target + ((scrollTop - a.source) / distance) * (b.target - a.target)
  return Math.max(0, Math.min(targetMax, mapped))
}
