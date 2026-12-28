import { createContext } from "react"

/**
 * The exercise the author last selected in a video, so the preview can open it.
 * Every selection is a new object: selecting the same exercise again reopens it.
 */
export const SelectedMark = createContext<{
  selected: { id: string } | undefined
  setSelected: (selected: { id: string } | undefined) => void
}>({ selected: undefined, setSelected: () => {} })
