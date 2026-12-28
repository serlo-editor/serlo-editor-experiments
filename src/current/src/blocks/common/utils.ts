import { idSchema } from "./definitions.ts"

export function copyWithFreshId<T extends { id: string }>(
  snapshot: T,
): Omit<T, "id"> & { id: string } {
  return { ...snapshot, id: idSchema.defaultValue() }
}
