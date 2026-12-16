import { createContext } from "react"

export type WorksheetItemTarget =
  | { kind: "replace"; id: string }
  | { kind: "insert"; beforeId?: string }

export const WorksheetAssistantContext = createContext<
  ((target: WorksheetItemTarget) => void) | null
>(null)
