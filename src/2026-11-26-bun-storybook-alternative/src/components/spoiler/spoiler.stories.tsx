import { Spoiler } from "./spoiler"

export function Closed() {
  return (
    <Spoiler title="Gemüse">
      Zucchini
      <br />
      Aubergine
    </Spoiler>
  )
}

export function Open() {
  return (
    <Spoiler title="Gemüse" initiallyOpen>
      Zucchini
      <br />
      Aubergine
    </Spoiler>
  )
}
