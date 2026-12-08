import { createContext } from "react"

/**
 * The unit the author is working on, so views next to the editor (like the learner preview)
 * can show it. Local to this tab; it never enters the shared content.
 */
export const FocusedUnit = createContext<{ id: string | null; focus: (id: string | null) => void }>(
  { id: null, focus: () => {} },
)
