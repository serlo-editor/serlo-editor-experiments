export type SnapshotPath = readonly (string | number)[]

/** Rejects a snapshot and names the invalid value's position in it. */
class SnapshotError extends TypeError {
  constructor(
    readonly path: SnapshotPath,
    readonly reason: string,
    options?: ErrorOptions,
  ) {
    super(`${formatPath(path)}: ${reason}`, options)
  }
}

/** Creates the items of an array snapshot, adding their index to the path of errors. */
export function createItems<Item, Result>(
  snapshots: readonly Item[],
  create: (snapshot: Item, index: number) => Result,
): Result[] {
  if (!Array.isArray(snapshots)) throw new TypeError("Expected array.")
  return snapshots.map((snapshot, index) => atPath(index, () => create(snapshot, index)))
}

/** Adds the key of a child to the path of errors thrown while creating it. */
export function atPath<Result>(key: string | number, create: () => Result): Result {
  try {
    return create()
  } catch (error) {
    const { path, reason } = describeError(error)
    throw new SnapshotError([key, ...path], reason, { cause: error })
  }
}

export function describeError(error: unknown): { path: SnapshotPath; reason: string } {
  if (error instanceof SnapshotError) return error
  return { path: [], reason: error instanceof Error ? error.message : String(error) }
}

/** Formats a path like `items[0].task`; the document itself has an empty path. */
export function formatPath(path: SnapshotPath): string {
  return path
    .map((key) => (typeof key === "number" ? `[${key}]` : `.${key}`))
    .join("")
    .replace(/^\./, "")
}
