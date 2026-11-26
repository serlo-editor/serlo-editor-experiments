import type { JSONValue } from "./json-value.ts"

export function freezeJSON<T extends JSONValue>(value: T): T {
  if (value !== null && typeof value === "object") {
    Object.values(value).forEach(freezeJSON)
    Object.freeze(value)
  }
  return value
}
