import { ContentBox } from "./content-box"

export function WithTitle() {
  return <ContentBox title="Gemüse">Zucchini</ContentBox>
}

export function WithoutTitle() {
  return <ContentBox>Zucchini</ContentBox>
}
