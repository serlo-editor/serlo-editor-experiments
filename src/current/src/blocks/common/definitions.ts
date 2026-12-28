import { identifier, object, string, type SnapshotOf } from "@editor/schema"

export const idSchema = identifier()
export const chipSchema = object({ id: idSchema, text: string() })
export type Chip = SnapshotOf<typeof chipSchema>
