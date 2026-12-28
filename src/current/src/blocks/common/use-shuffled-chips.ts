import { useState } from "react"

import type { Chip } from "./definitions.ts"

/** Mixes chips so their order hides the solution. The order stays stable while mounted. */
export function useShuffledChips(chips: readonly Chip[]): Chip[] {
  const [seed] = useState(Math.random)
  const rank = (id: string) => {
    let hash = Math.floor(seed * 2 ** 31)
    for (const char of id) hash = (Math.imul(hash ^ char.charCodeAt(0), 2654435761) >>> 0) % 2 ** 31
    return hash
  }
  return chips.toSorted((a, b) => rank(a.id) - rank(b.id))
}
