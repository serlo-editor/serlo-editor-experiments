import { createRoot } from "react-dom/client"

import { App } from "./curriculum/App.tsx"

const root = document.getElementById("root")
if (!root) throw new Error("Missing application root.")
createRoot(root).render(<App syncHost={readSyncHost()} />)

function readSyncHost() {
  try {
    return process.env.PUBLIC_SYNC_HOST?.trim() || undefined
  } catch {
    // Bun leaves the expression intact when the variable is unset.
    return undefined
  }
}
