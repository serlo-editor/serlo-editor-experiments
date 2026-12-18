import { isBoolean, isString } from "@editor/utils"
import type { Guard, Primitive } from "@editor/utils"

import type { Schema, StoredValue } from "./types.ts"

export function string(defaultValue: string | (() => string) = "") {
  return primitive("string", isString, defaultValue)
}

export function boolean() {
  return primitive("boolean", isBoolean, false)
}

export function count() {
  return primitive(
    "count",
    (value): value is number => typeof value === "number",
    0,
    (value) => Number.isSafeInteger(value) && value >= 0,
  )
}

interface StoredPrimitive<Value extends Primitive> extends StoredValue<Value> {
  get(): Value
  set(value: Value): void
}

function primitive<Value extends Primitive>(
  expected: string,
  isValue: Guard<Value>,
  defaultValue: Value | (() => Value),
  validate?: (value: Value) => boolean,
): Schema<Value, StoredPrimitive<Value>, "cell"> {
  const check = (value: unknown): Value => {
    if (!isValue(value) || (validate && !validate(value))) {
      throw new TypeError(`Expected ${expected} cell.`)
    }
    return value
  }

  return {
    defaultValue: typeof defaultValue === "function" ? defaultValue : () => defaultValue,

    create(store, snapshot) {
      return store.cell.create(check(snapshot))
    },

    bind(store, ref) {
      const read = (): Value => {
        return check(store.cell.get(ref))
      }

      return {
        get: read,
        snapshot: read,
        set(value) {
          check(value)
          store.transact((write) => write.cell.set(ref, value))
        },
      }
    },
  }
}
