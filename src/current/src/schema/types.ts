import type { DocumentStore, Ref } from "@editor/store"
import type { JSONValue } from "@editor/utils"

/** Schema-bound access to stored data. Snapshot returns its current JSON representation. */
export interface StoredValue<Snapshot extends JSONValue = JSONValue> {
  snapshot(): Snapshot
}

export interface Schema<
  Snapshot extends JSONValue,
  BoundValue extends StoredValue<Snapshot> | Snapshot,
> {
  /** Builds a detached snapshot without creating stored nodes. */
  defaultValue(): Snapshot

  create(store: DocumentStore, snapshot: Snapshot): Ref

  bind(store: DocumentStore, ref: Ref): BoundValue
}

export type AnySchema = Schema<any, any>

export type SnapshotOf<ChildSchema> =
  ChildSchema extends Schema<infer Snapshot, any> ? Snapshot : never

export type StoredValueOf<ChildSchema> =
  ChildSchema extends Schema<any, infer ChildValue> ? ChildValue : never
