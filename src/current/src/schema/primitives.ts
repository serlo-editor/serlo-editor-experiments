import { isBoolean, isString } from "@editor/utils"
import type { Guard, JSONValue } from "@editor/utils"

import type { Schema, StoredValue } from "./types.ts"

export function string() {
  return cell("string", isString, "")
}

export function boolean() {
  return cell("boolean", isBoolean, false)
}

export interface StoredCell<Value extends JSONValue> extends StoredValue<Value> {
  get(): Value
  set(value: Value): void
}

/** One atomic JSON value, including constrained unions that must change as a whole. */
export function cell<Value extends JSONValue>(
  expected: string,
  isValue: Guard<Value>,
  defaultValue: Value,
): Schema<Value, StoredCell<Value>, "cell"> {
  function validate(value: unknown): Value {
    if (!isValue(value)) throw new TypeError(`Expected ${expected} cell.`)
    return value !== null && typeof value === "object" ? structuredClone(value) : value
  }
  return {
    defaultValue: () => validate(defaultValue),

    create(store, snapshot) {
      return store.cell.create(validate(snapshot))
    },

    bind(store, ref) {
      const read = () => validate(store.cell.get(ref))

      return {
        get: read,
        snapshot: read,
        set(value) {
          store.transact((write) => write.cell.set(ref, validate(value)))
        },
      }
    },
  }
}
