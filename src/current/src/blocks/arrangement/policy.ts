import {
  count,
  discriminatedUnion,
  taggedObject,
  type Schema,
  type SnapshotOf,
  type StoredValue,
} from "@editor/schema"

type Retries = number | "unlimited"

const retryCount = count()

const retries: Schema<Retries, StoredValue<Retries>, "cell"> = {
  defaultValue: () => "unlimited",
  create(store, value) {
    return value === "unlimited" ? store.cell.create(value) : retryCount.create(store, value)
  },
  bind(store, ref) {
    const finite = retryCount.bind(store, ref)
    return { snapshot: () => (store.cell.get(ref) === "unlimited" ? "unlimited" : finite.get()) }
  },
}

const variants = discriminatedUnion([
  taggedObject({ type: "practice", fields: { retries } }),
  taggedObject({ type: "submission", fields: {} }),
])
type Policy = SnapshotOf<typeof variants>

interface StoredPolicy extends StoredValue<Policy> {
  set(policy: Policy): void
}

export const arrangementPolicy: Schema<Policy, StoredPolicy, "map"> = {
  ...variants,
  bind(store, ref) {
    return {
      snapshot: () => variants.bind(store, ref).snapshot(),
      set(policy) {
        store.transact((write) => {
          const retryRef =
            policy.type === "practice" ? retries.create(store, policy.retries) : undefined
          write.map.set(ref, "type", store.cell.create(policy.type))
          if (retryRef === undefined) write.map.remove(ref, "retries")
          else write.map.set(ref, "retries", retryRef)
        })
      },
    }
  },
}
