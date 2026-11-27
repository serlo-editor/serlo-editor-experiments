import { useState } from "react"

import { ContentBox, DataTable, Disclosure, ShortAnswer } from "./content"

export function ReadingContentBlocks() {
  return (
    <article className="example-card example-reading">
      <p className="example-eyebrow">Editor plugins · reading blocks</p>
      <h2>A small solar-system field guide</h2>
      <p>Compare the rocky planets, then open the field note for a closer look.</p>
      <ContentBox title="Remember" tone="tip">
        <p>
          A planet’s natural satellites are called moons. The number of moons differs from planet to
          planet.
        </p>
      </ContentBox>
      <DataTable
        caption="Natural moons of the inner planets"
        columns={["Planet", "Known moons", "Observation"]}
        rows={[
          ["Mercury", "0", "Closest to the Sun"],
          ["Venus", "0", "Similar in size to Earth"],
          ["Earth", "1", "Our Moon"],
          ["Mars", "2", "Phobos and Deimos"],
        ]}
      />
      <Disclosure title="Why does Mars have two moons?">
        <p>
          Phobos and Deimos are small, irregularly shaped moons. Scientists are still investigating
          how they formed.
        </p>
      </Disclosure>
    </article>
  )
}

export function ShortAnswerReflection() {
  const [response, setResponse] = useState("")

  return (
    <section className="example-card">
      <p className="example-eyebrow">Editor plugin · written response</p>
      <h2>Make an observation</h2>
      <ShortAnswer
        id="moon-observation"
        prompt="How are Earth and Mars different in the number of moons they have?"
        placeholder="Earth has …, while Mars has …"
        value={response}
        onChange={setResponse}
      />
      {response.trim() && (
        <ContentBox title="Your draft">
          <p>{response}</p>
        </ContentBox>
      )}
    </section>
  )
}
