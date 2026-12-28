import type { DocumentStore, Ref } from "@editor/store/index.ts"

import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"
import { toSnapshot } from "./utils.ts"

interface StoredArray<ChildSchema extends AnySchema> extends StoredValue<
  readonly SnapshotOf<ChildSchema>[]
> {
  readonly length: number
  children(): StoredValueOf<ChildSchema>[]
  map<Result>(callback: (child: StoredValueOf<ChildSchema>, index: number) => Result): Result[]
  remove(index: number): void
  insert(index: number, value: SnapshotOf<ChildSchema>): void
}

export function array<ChildSchema extends AnySchema>(
  childSchema: ChildSchema,
  { defaultLength = 1 }: { defaultLength?: number } = {},
): Schema<readonly SnapshotOf<ChildSchema>[], StoredArray<ChildSchema>> {
  if (!Number.isSafeInteger(defaultLength) || defaultLength < 0) {
    throw new RangeError("Expected a non-negative integer array default length.")
  }

  return class {
    static defaultValue() {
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
      private store: DocumentStore,
      private ref: Ref,
    ) {}

    children() {
      return this.store.array
        .get(this.ref)
        .map((childRef) => childSchema.bind(this.store, childRef))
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
      return this.children().map((child) => toSnapshot(child))
    }
  }
}
