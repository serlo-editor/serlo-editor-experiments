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

const retries: Schema<Retries, StoredValue<Retries>> = {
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

export const arrangementPolicy: Schema<Policy, StoredPolicy> = {
  ...variants,
  bind(store, ref) {
    const bound = variants.bind(store, ref)
    return {
      snapshot: () => bound.snapshot(),
      set(policy) {
        store.transact(() => {
          const retryRef =
            policy.type === "practice" ? retries.create(store, policy.retries) : undefined
          store.map.set(ref, "type", store.cell.create(policy.type))
          if (retryRef === undefined) store.map.remove(ref, "retries")
          else store.map.set(ref, "retries", retryRef)
        })
      },
    }
  },
}
