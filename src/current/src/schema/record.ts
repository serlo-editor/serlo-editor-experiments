import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"

export interface StoredRecord<ChildSchema extends AnySchema> extends StoredValue<
  Readonly<Record<string, SnapshotOf<ChildSchema>>>
> {
  getOrCreate(key: string, create: () => SnapshotOf<ChildSchema>): StoredValueOf<ChildSchema>
  /** Replaces the child reference; previously bound children may become invalid. */
  set(key: string, snapshot: SnapshotOf<ChildSchema>): void
  remove(key: string): void
}

/** Dynamic string keys sharing one child schema. */
export function record<ChildSchema extends AnySchema>(
  childSchema: ChildSchema,
  canWrite: (key: string) => boolean = () => true,
): Schema<Readonly<Record<string, SnapshotOf<ChildSchema>>>, StoredRecord<ChildSchema>, "map"> & {
  withWriteGuard(guard: (key: string) => boolean): ReturnType<typeof record<ChildSchema>>
} {
  return {
    withWriteGuard: (guard) => record(childSchema, guard),
    defaultValue: () => ({}),

    create(store, snapshots) {
      const refs = Object.fromEntries(
        Object.entries(snapshots).map(([key, snapshot]) => {
          return [key, childSchema.create(store, snapshot)]
        }),
      )
      return store.map.create(refs)
    },

    bind(store, ref) {
      const scoped = (key: string): typeof store => ({
        ...store,
        transact(callback) {
          if (!canWrite(key)) throw new Error("Write not permitted for this answer.")
          return store.transact(callback)
        },
      })
      return {
        getOrCreate(key, create) {
          const current = store.map.getField(ref, key)
          if (current !== undefined) return childSchema.bind(scoped(key), current)
          return scoped(key).transact((write) => {
            const snapshot = create()
            const childRef = childSchema.create(store, snapshot)
            write.map.set(ref, key, childRef)
            return childSchema.bind(scoped(key), childRef)
          })
        },

        set(key, snapshot) {
          scoped(key).transact((write) => {
            const childRef = childSchema.create(store, snapshot)
            write.map.set(ref, key, childRef)
          })
        },

        remove(key) {
          scoped(key).transact((write) => write.map.remove(ref, key))
        },

        snapshot() {
          return Object.fromEntries(
            Object.entries(store.map.get(ref)).map(([key, childRef]) => [
              key,
              childSchema.bind(store, childRef).snapshot(),
            ]),
          )
        },
      }
    },
  }
}
