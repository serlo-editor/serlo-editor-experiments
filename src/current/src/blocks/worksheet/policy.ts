import {
  count,
  discriminatedUnion,
  taggedObject,
  type Schema,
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

export const worksheetPolicy = discriminatedUnion([
  taggedObject({ type: "practice", fields: { retries } }),
  taggedObject({ type: "submission", fields: {} }),
])
