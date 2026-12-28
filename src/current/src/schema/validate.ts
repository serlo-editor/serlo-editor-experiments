import { FlatDocumentStore } from "@editor/store"
import { isObject } from "@editor/utils"

import { describeError, formatPath, type SnapshotPath } from "./snapshot-error.ts"
import type { AnySchema } from "./types.ts"
import { toSnapshot } from "./utils.ts"

export interface ValidationIssue {
  /** Position in the JSON like `items[0].task`, empty for the document itself. */
  readonly path: string
  readonly message: string
}

/**
 * Lists why JSON does not match a schema; an empty list means it does. Invalid values stop
 * at the first issue. Otherwise all fields that loading would drop or fill in are listed.
 */
export function validate(schema: AnySchema, json: unknown): ValidationIssue[] {
  const store = new FlatDocumentStore()
  try {
    const snapshot = toSnapshot(schema.bind(store, schema.create(store, json)))
    return compareFields(json, snapshot, [], false)
  } catch (error) {
    const { path, reason } = describeError(error)
    return [{ path: formatPath(path), message: reason }]
  } finally {
    store.dispose()
  }
}

function compareFields(
  input: unknown,
  loaded: unknown,
  path: SnapshotPath,
  insideRichText: boolean,
): ValidationIssue[] {
  if (Array.isArray(input) && Array.isArray(loaded)) {
    // shortcut: ProseMirror joins adjacent text nodes with equal marks, which shifts indexes, so
    // unknown fields next to them go unnoticed; compare parsed nodes if that matters.
    if (input.length !== loaded.length) return []
    // ProseMirror also sorts marks, but each type occurs only once per node.
    const isMarks = insideRichText && path.at(-1) === "marks"
    return input.flatMap((item, index) => {
      const match = isMarks ? loaded.find((mark) => mark.type === item.type) : loaded[index]
      return compareFields(item, match, [...path, index], insideRichText)
    })
  }
  if (!isObject(input) || !isObject(loaded)) return []

  const richText = insideRichText || loaded.type === "doc"
  const missing = Object.keys(loaded)
    // Rich text may omit attributes that have a default.
    .filter((key) => !richText && !Object.hasOwn(input, key))
    .map((key) => ({ path: formatPath([...path, key]), message: "Missing field." }))
  const present = Object.entries(input).flatMap(([key, value]) => {
    const childPath = [...path, key]
    if (Object.hasOwn(loaded, key)) return compareFields(value, loaded[key], childPath, richText)
    // ProseMirror leaves out empty `attrs`, `marks` and `content`.
    if (richText && isEmpty(value)) return []
    return [{ path: formatPath(childPath), message: "Unknown field." }]
  })
  return [...missing, ...present]
}

function isEmpty(value: unknown): boolean {
  return Array.isArray(value) ? value.length === 0 : isObject(value) && !Object.keys(value).length
}
