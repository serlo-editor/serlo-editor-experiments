import { count, union, taggedObject, type SnapshotOf } from "@editor/schema"
import type { DocumentStore, Ref } from "@editor/store"

type Retries = number | "unlimited"

const retryCount = count()

class RetriesSchema {
  static isSnapshot(value: unknown): value is Retries {
    return value === "unlimited" || retryCount.isSnapshot(value)
  }
  static matchesStored(store: DocumentStore, ref: Ref) {
    return store.nodeKind(ref) === "cell" && this.isSnapshot(store.cell.get(ref))
  }
  static defaultValue(): Retries {
    return "unlimited"
  }
  static create(store: DocumentStore, value: Retries) {
    return value === "unlimited" ? store.cell.create(value) : retryCount.create(store, value)
  }
  static bind(store: DocumentStore, ref: Ref) {
    return new this(store, ref)
  }
  constructor(
    private store: DocumentStore,
    private ref: Ref,
  ) {}
  snapshot(): Retries {
    return this.store.cell.get(this.ref) === "unlimited"
      ? "unlimited"
      : retryCount.bind(this.store, this.ref).get()
  }
}

const variants = union([
  taggedObject({ type: "practice", fields: { retries: RetriesSchema } }),
  taggedObject({ type: "submission", fields: {} }),
])
type Policy = SnapshotOf<typeof variants>

export class arrangementPolicy {
  static isSnapshot = variants.isSnapshot
  static matchesStored = variants.matchesStored
  static defaultValue() {
    return variants.defaultValue()
  }
  static create(store: DocumentStore, snapshot: Policy) {
    return variants.create(store, snapshot)
  }
  static bind(store: DocumentStore, ref: Ref) {
    return new this(store, ref)
  }

  constructor(
    private store: DocumentStore,
    private ref: Ref,
  ) {}

  snapshot(): Policy {
    return variants.bind(this.store, this.ref).snapshot()
  }

  set(policy: Policy) {
    this.store.transact(() => {
      const retryRef =
        policy.type === "practice" ? RetriesSchema.create(this.store, policy.retries) : undefined
      this.store.map.set(this.ref, "type", this.store.cell.create(policy.type))
      if (retryRef === undefined) this.store.map.remove(this.ref, "retries")
      else this.store.map.set(this.ref, "retries", retryRef)
    })
  }
}
