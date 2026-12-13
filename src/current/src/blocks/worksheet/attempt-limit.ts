import type { Schema, StoredValue } from "@editor/schema"

export type AttemptLimit = number | "unlimited" | null

type StoredAttemptLimit = StoredValue<AttemptLimit> & {
  get(): AttemptLimit
  set(value: AttemptLimit): void
}

export function attemptLimit(): Schema<AttemptLimit, StoredAttemptLimit, "cell"> {
  return {
    defaultValue: () => null,
    create(store, value) {
      if (!isAttemptLimit(value))
        throw new TypeError("Expected positive attempt limit, unlimited or null.")
      return store.cell.create(value)
    },
    bind(store, ref) {
      const get = () => {
        const value = store.cell.get(ref)
        if (!isAttemptLimit(value)) throw new TypeError("Invalid persisted attempt limit.")
        return value
      }
      return {
        get,
        snapshot: get,
        set(value) {
          if (!isAttemptLimit(value))
            throw new RangeError("Expected positive attempt limit, unlimited or null.")
          store.transact((write) => write.cell.set(ref, value))
        },
      }
    },
  }
}

function isAttemptLimit(value: unknown): value is AttemptLimit {
  return (
    value === null ||
    value === "unlimited" ||
    (typeof value === "number" && Number.isSafeInteger(value) && value > 0)
  )
}
