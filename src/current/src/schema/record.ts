import type { DocumentStore, Ref } from "@editor/store"
import { isObject } from "@editor/utils"

import type { AnySchema, SnapshotOf, StoredValueOf } from "./types.ts"
import { toSnapshot } from "./utils.ts"

export function record<ChildSchema extends AnySchema>(childSchema: ChildSchema) {
  return class {
    static isSnapshot(value: unknown): value is Readonly<Record<string, SnapshotOf<ChildSchema>>> {
      return isObject(value) && Object.values(value).every((item) => childSchema.isSnapshot(item))
    }

    static matchesStored(store: DocumentStore, ref: Ref) {
      return (
        store.nodeKind(ref) === "map" &&
        Object.values(store.map.get(ref)).every((item) => childSchema.matchesStored(store, item))
      )
    }

    static defaultValue(): Readonly<Record<string, SnapshotOf<ChildSchema>>> {
      return {}
    }

    static create(
      store: DocumentStore,
      snapshots: Readonly<Record<string, SnapshotOf<ChildSchema>>>,
    ) {
      return store.map.create(
        Object.fromEntries(
          Object.entries(snapshots).map(([key, snapshot]) => [
            key,
            childSchema.create(store, snapshot),
          ]),
        ),
      )
    }

    static bind(store: DocumentStore, ref: Ref) {
      return new this(store, ref)
    }

    constructor(
      private store: DocumentStore,
      private ref: Ref,
    ) {}

    get(key: string): StoredValueOf<ChildSchema> | undefined {
      const current = this.store.map.getField(this.ref, key)
      return current === undefined ? undefined : childSchema.bind(this.store, current)
    }

    /** Replaces the child reference; previously bound children may become invalid. */
    set(key: string, snapshot: SnapshotOf<ChildSchema>) {
      this.store.transact(() => {
        const childRef = childSchema.create(this.store, snapshot)
        this.store.map.set(this.ref, key, childRef)
      })
    }

    remove(key: string) {
      this.store.transact(() => this.store.map.remove(this.ref, key))
    }

    snapshot(): Readonly<Record<string, SnapshotOf<ChildSchema>>> {
      return Object.fromEntries(
        Object.entries(this.store.map.get(this.ref)).map(([key, childRef]) => [
          key,
          toSnapshot(childSchema.bind(this.store, childRef)),
        ]),
      )
    }
  }
}
