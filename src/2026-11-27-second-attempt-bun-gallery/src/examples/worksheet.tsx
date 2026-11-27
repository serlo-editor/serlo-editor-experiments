import { SingleChoice } from "./choice"
import { ContentBox, Disclosure, ShortAnswer } from "./content"

export type WorksheetDraft = { choice: string; note: string }

type WorksheetProps = { draft: WorksheetDraft; onChange: (draft: WorksheetDraft) => void }

export function MoonWorksheet({ draft, onChange }: WorksheetProps) {
  const complete = draft.choice === "mars" && draft.note.trim().length > 0

  return (
    <article className="example-card example-worksheet">
      <header className="example-worksheet-header">
        <div>
          <p className="example-eyebrow">Integration · saved worksheet</p>
          <h2>Moons of the inner planets</h2>
          <p>Read, choose, and explain. Your answers are saved in this browser.</p>
        </div>
        <button
          className="example-button"
          type="button"
          onClick={() => onChange({ choice: "", note: "" })}
        >
          Start over
        </button>
      </header>
      <ContentBox title="Field note" tone="tip">
        <p>Mercury and Venus have no moons. Earth has one. Mars has two: Phobos and Deimos.</p>
      </ContentBox>
      <SingleChoice
        name="worksheet-planet"
        prompt="Which inner planet has the most moons?"
        options={[
          { id: "venus", label: "Venus" },
          { id: "earth", label: "Earth" },
          { id: "mars", label: "Mars" },
        ]}
        value={draft.choice}
        onChange={(choice) => onChange({ ...draft, choice })}
      />
      <ShortAnswer
        id="worksheet-explanation"
        prompt="Explain your choice using evidence from the field note."
        placeholder="I chose … because …"
        value={draft.note}
        onChange={(note) => onChange({ ...draft, note })}
      />
      <Disclosure title="Need a hint?">
        <p>Compare the number of moons for each planet. Which number is greatest?</p>
      </Disclosure>
      <p className="example-feedback" role="status">
        {complete
          ? "Nice work! Your choice and explanation are saved."
          : draft.choice || draft.note.trim()
            ? "In progress — choose Mars and write an explanation to finish."
            : "Ready when you are. Your work saves automatically."}
      </p>
    </article>
  )
}
