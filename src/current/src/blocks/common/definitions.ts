import { array, identifier, object, string, type SnapshotOf } from "@editor/schema"

export const idSchema = identifier()
export const chipSchema = object({ id: idSchema, text: string() })
export const chipsSchema = array(chipSchema, { defaultLength: 0 })
export type Chip = SnapshotOf<typeof chipSchema>
