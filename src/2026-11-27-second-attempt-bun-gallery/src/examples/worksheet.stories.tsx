import { useEffect, useState } from "react"

import { MoonWorksheet, type WorksheetDraft } from "./worksheet"

const storageKey = "bun-gallery:moon-worksheet"

export function SavedMoonWorksheet() {
  const [draft, setDraft] = useState<WorksheetDraft>(loadDraft)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft))
    } catch {
      // The worksheet remains usable when browser storage is unavailable.
    }
  }, [draft])

  return <MoonWorksheet draft={draft} onChange={setDraft} />
}

function loadDraft(): WorksheetDraft {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      const parsed: unknown = JSON.parse(stored)
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "choice" in parsed &&
        typeof parsed.choice === "string" &&
        "note" in parsed &&
        typeof parsed.note === "string"
      ) {
        return { choice: parsed.choice, note: parsed.note }
      }
    }
  } catch {
    // Invalid or inaccessible browser data starts a fresh worksheet.
  }
  return { choice: "", note: "" }
}
