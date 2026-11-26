import { useState } from "react"

export function FillGaps({ layout }: { layout: "sentence" | "table" }) {
  const [first, setFirst] = useState("")
  const [second, setSecond] = useState("")

  return (
    <section className="exercise-card gap-exercise">
      <span className="exercise-kind">
        {layout === "sentence" ? "Lückentext" : "Lückentabelle"} <span aria-hidden="true">ⓘ</span>
      </span>
      <h3>Tippe die richtigen Antworten in die Lücken</h3>
      {layout === "sentence" ? (
        <p className="gap-sentence">
          Was soll in die{" "}
          <input
            aria-label="Lücke im Satz"
            value={first}
            onChange={(event) => setFirst(event.target.value)}
          />
          ?
        </p>
      ) : (
        <table className="data-table gap-table">
          <thead>
            <tr>
              <th scope="col">Obst</th>
              <th scope="col">Gemüse</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Apfel</td>
              <td>Zucchini</td>
            </tr>
            <tr>
              <td>Birne</td>
              <td>
                <input
                  aria-label="Gemüse zu Birne"
                  value={first}
                  onChange={(event) => setFirst(event.target.value)}
                />
              </td>
            </tr>
            <tr>
              <td>
                <input
                  aria-label="Obst zu Paprika"
                  value={second}
                  onChange={(event) => setSecond(event.target.value)}
                />
              </td>
              <td>Paprika</td>
            </tr>
          </tbody>
        </table>
      )}
    </section>
  )
}
