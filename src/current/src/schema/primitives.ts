import type { DocumentStore, Ref } from "@editor/store"
import { isBoolean, isString } from "@editor/utils"
import type { Guard, Primitive } from "@editor/utils"

import { bindAsSnapshot } from "./transformations.ts"

export function literal<Value extends Primitive>(value: Value) {
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new TypeError("Expected a finite literal number.")
  }

  return bindAsSnapshot(primitive("literal", (v): v is Value => v === value, value))
}

export function identifier() {
  return bindAsSnapshot(
    primitive(
      "identifier",
      isString,
      () => crypto.randomUUID(),
      (id) => id.length > 0,
    ),
  )
}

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

function primitive<Value extends Primitive>(
  expected: string,
  isValue: Guard<Value>,
  defaultValue: Value | (() => Value),
  validate?: (value: Value) => boolean,
) {
  const check = (value: unknown): Value => {
    if (!isValue(value) || (validate && !validate(value))) {
      throw new TypeError(`Expected ${expected} cell.`)
    }
    return value
  }

  return class {
    static isSnapshot(value: unknown): value is Value {
      return isValue(value) && (!validate || validate(value))
    }

    static matchesStored(store: DocumentStore, ref: Ref) {
      return store.nodeKind(ref) === "cell" && this.isSnapshot(store.cell.get(ref))
    }

    static defaultValue = typeof defaultValue === "function" ? defaultValue : () => defaultValue

    static create(store: DocumentStore, snapshot: Value) {
      return store.cell.create(check(snapshot))
    }

    static bind(store: DocumentStore, ref: Ref) {
      return new this(store, ref)
    }

    constructor(
      private store: DocumentStore,
      private ref: Ref,
    ) {}

    get(): Value {
      return check(this.store.cell.get(this.ref))
    }

    snapshot(): Value {
      return this.get()
    }

    set(value: Value) {
      check(value)
      this.store.transact(() => this.store.cell.set(this.ref, value))
    }
  }
}
