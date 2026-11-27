import { Choice } from "./choice"

export const SingleChoice = () => (
  <Choice
    kind="single"
    prompt="Welches Gemüse wächst unter der Erde?"
    options={["Karotte", "Zucchini", "Paprika"]}
  />
)

export const MultipleChoice = () => (
  <Choice
    kind="multiple"
    prompt="Welche dieser Früchte sind Beeren?"
    options={["Blaubeeren", "Erdbeeren", "Himbeeren"]}
  />
)

export const WithoutPrompt = () => <Choice kind="multiple" options={["Beeren", "Nüsse", "Obst"]} />
