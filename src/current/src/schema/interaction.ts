import { isObject } from "@editor/utils"

import { cell } from "./primitives.ts"

export type CheckSource = "individual" | "collective"
export type AttemptLimit = number | "unlimited"
export type Interaction =
  | { readonly type: CheckSource; readonly maxAttempts: AttemptLimit }
  | { readonly type: "teacher-feedback" }
  | { readonly type: "collect-only" }

export const practice: Interaction = { type: "individual", maxAttempts: "unlimited" }
export const defaultInteraction = cell("interaction", isInteraction, practice)
export const interactionOverride = cell(
  "interaction override",
  (value): value is Interaction | null => value === null || isInteraction(value),
  null,
)

export function resolveInteraction(
  defaults: Interaction,
  override: Interaction | null,
  automatic: boolean,
): Interaction {
  const interaction = override ?? defaults
  return !automatic && "maxAttempts" in interaction ? { type: "collect-only" } : interaction
}

function isInteraction(value: unknown): value is Interaction {
  if (!isObject(value)) return false
  switch (value.type) {
    case "individual":
    case "collective":
      return (
        value.maxAttempts === "unlimited" ||
        (typeof value.maxAttempts === "number" &&
          Number.isSafeInteger(value.maxAttempts) &&
          value.maxAttempts > 0)
      )
    case "teacher-feedback":
    case "collect-only":
      return !("maxAttempts" in value)
    default:
      return false
  }
}
