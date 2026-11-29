import { Choice } from "../components/choice"
import { ContentBox } from "../components/content-box"

import styles from "./worksheet.module.css"

export const VegetableLesson = () => (
  <article className={styles.worksheet} aria-label="Gemüse Arbeitsblatt">
    <h2>Gemüse entdecken</h2>
    <p>Lies das Beispiel und beantworte danach die Frage.</p>
    <ContentBox title="Wusstest du schon?">
      Karotten wachsen unter der Erde und speichern dort Nährstoffe.
    </ContentBox>
    <Choice
      kind="single"
      prompt="Welches Gemüse wächst unter der Erde?"
      options={["Karotte", "Paprika", "Zucchini"]}
    />
  </article>
)
