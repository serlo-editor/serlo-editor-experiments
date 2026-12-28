import { formatPath, type SnapshotPath } from "@editor/schema/snapshot-error"
import { isObject } from "@editor/utils"

/** A value of the old document that remembers where it came from. */
export interface Source {
  readonly value: unknown
  readonly path: SnapshotPath
}

/** Something of the old document that the new format cannot hold. */
export interface Loss {
  /** Position in the old JSON like `document.state.content`. */
  readonly path: string
  readonly message: string
}

export type ReportLoss = (source: Source, message: string) => void

export function lossReporter(losses: Loss[]): ReportLoss {
  return ({ path }, message) => losses.push({ path: formatPath(path), message })
}

export function get(source: Source, ...keys: string[]): Source {
  return keys.reduce<Source>(
    ({ value, path }, key) => ({
      value: isObject(value) && Object.hasOwn(value, key) ? value[key] : undefined,
      path: [...path, key],
    }),
    source,
  )
}

export function items({ value, path }: Source): Source[] {
  return Array.isArray(value)
    ? value.map((item: unknown, index) => ({ value: item, path: [...path, index] }))
    : []
}

export function readString(source: Source, ...keys: string[]): string {
  const { value } = get(source, ...keys)
  return typeof value === "string" ? value : ""
}

export function readNumber(source: Source, ...keys: string[]): number {
  const { value } = get(source, ...keys)
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}
