import type { DocumentStore, Ref } from "@editor/store/index.ts"

import type { AnySchema, SnapshotOf, StoredValueOf } from "./types.ts"
import { toSnapshot } from "./utils.ts"

export function array<ChildSchema extends AnySchema>(
  childSchema: ChildSchema,
  { defaultLength = 1 }: { defaultLength?: number } = {},
) {
  if (!Number.isSafeInteger(defaultLength) || defaultLength < 0) {
    throw new RangeError("Expected a non-negative integer array default length.")
  }

  return class {
    static isSnapshot(value: unknown): value is readonly SnapshotOf<ChildSchema>[] {
      return Array.isArray(value) && value.every((item) => childSchema.isSnapshot(item))
    }

    static matchesStored(store: DocumentStore, ref: Ref) {
      return (
        store.nodeKind(ref) === "array" &&
        store.array.get(ref).every((item) => childSchema.matchesStored(store, item))
      )
    }

    static defaultValue(): readonly SnapshotOf<ChildSchema>[] {
      return Array.from({ length: defaultLength }, () => childSchema.defaultValue())
    }

    static create(store: DocumentStore, snapshots: readonly SnapshotOf<ChildSchema>[]) {
      const refs = snapshots.map((snapshot) => childSchema.create(store, snapshot))
      return store.array.create(refs)
    }

    static bind(store: DocumentStore, ref: Ref) {
      return new this(store, ref)
    }

    constructor(
      protected store: DocumentStore,
      private ref: Ref,
    ) {}

    children() {
      return this.store.array
        .get(this.ref)
        .map<StoredValueOf<ChildSchema>>((childRef) => childSchema.bind(this.store, childRef))
    }

    get length() {
      return this.children().length
    }

    map<Result>(callback: (child: StoredValueOf<ChildSchema>, index: number) => Result): Result[] {
      return this.children().map((child, index) => callback(child, index))
    }

    remove(index: number) {
      this.store.transact(() => this.store.array.remove(this.ref, index))
    }

    insert(index: number, snapshot: SnapshotOf<ChildSchema>) {
      this.store.transact(() => {
        const childRef = childSchema.create(this.store, snapshot)
        this.store.array.insert(this.ref, index, childRef)
      })
    }

    snapshot() {
      return this.children().map<SnapshotOf<ChildSchema>>(toSnapshot)
    }
  }
}
