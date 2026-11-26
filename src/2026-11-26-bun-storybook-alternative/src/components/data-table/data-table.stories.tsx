import { DataTable } from "./data-table"

export function FruitAndVegetables() {
  return (
    <DataTable
      columns={["Obst", "Gemüse"]}
      rows={[
        ["Apfel", "Zucchini"],
        ["Birne", "Gurke"],
        ["Traube", "Paprika"],
      ]}
    />
  )
}
