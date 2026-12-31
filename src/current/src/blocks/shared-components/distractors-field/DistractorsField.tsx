import type { StoredValueOf } from "@editor/schema"

import type { chipsSchema } from "../../common/definitions.ts"
import { ChipsField } from "../chips-field/ChipsField.tsx"

import styles from "./DistractorsField.module.css"

export function DistractorsField({
  distractors,
  hint,
}: {
  distractors: StoredValueOf<typeof chipsSchema>
  hint: string
}) {
  return (
    <div className={styles.box}>
      <ChipsField
        chips={distractors}
        label="Falsche Antworten"
        hint={hint}
        empty="Noch keine falschen Antworten."
        inputLabel="Falsche Antwort"
        placeholder="Eine falsche Antwort"
        unique
      />
    </div>
  )
}
