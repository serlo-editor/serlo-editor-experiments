import type { NodeKind, NodeRefs, NodeStore } from "../storage/types.ts"
import type { JSONValue } from "../utils/index.ts"
import type { Handle, Schema } from "./types.ts"

export interface Document<Snapshot extends JSONValue, Root extends Handle<Snapshot>> {
  readonly root: Root
  snapshot(): Snapshot
  reset(): void
}

export function createDocument<
  Snapshot extends JSONValue,
  Root extends Handle<Snapshot>,
  Kind extends NodeKind,
  Refs extends NodeRefs,
>(
  store: NodeStore<Refs>,
  schema: Schema<Snapshot, Root, Kind>,
  initialSnapshot: Snapshot,
): Document<Snapshot, Root> {
  const createRoot = () => schema.create(store, structuredClone(initialSnapshot))
  store.root.getOrCreate(createRoot)

  return {
    get root() {
      return schema.bind(store, store.root.getOrCreate(createRoot))
    },
    snapshot() {
      return structuredClone(this.root.snapshot())
    },
    reset() {
      // Replace the whole root so concurrent resets cannot merge duplicate content.
      store.transact((write) => write.root.save(createRoot()))
    },
  }
}
