import { createContext } from "react"

/** A nested exercise checks itself, never its worksheet siblings. */
export const PracticeRetries = createContext<number | "unlimited" | undefined>(undefined)
