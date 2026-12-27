import { isObject, type JSONValue } from "@editor/utils"

import type { StoredValue } from "./types.ts"

export function toSnapshot<Snapshot extends JSONValue>(
  value: StoredValue<Snapshot> | Snapshot,
): Snapshot {
  return isStoredValue(value) ? value.snapshot() : value
}

function isStoredValue<Snapshot extends JSONValue>(
  value: StoredValue<Snapshot> | Snapshot,
): value is StoredValue<Snapshot> {
  return isObject(value) && "snapshot" in value && typeof value.snapshot === "function"
}
