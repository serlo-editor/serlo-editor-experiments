import type { DocumentStore } from "@editor/store"

import type { AnySchema, SnapshotOf, StoredValueOf } from "./types.ts"

export function openRoot<RootSchema extends AnySchema>(
  store: DocumentStore,
  schema: RootSchema,
  initialSnapshot: SnapshotOf<RootSchema>,
): StoredValueOf<RootSchema> {
  const ref = store.transact(() =>
    store.root.getOrCreate(() => schema.create(store, structuredClone(initialSnapshot))),
  )

  return schema.bind(store, ref)
}
