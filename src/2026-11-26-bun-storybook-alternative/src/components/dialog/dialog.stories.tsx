import { useState } from "react"

import { Dialog } from "./dialog"

export function Closed() {
  return (
    <Dialog title="Help">Open and close this native dialog. Press Escape to dismiss it.</Dialog>
  )
}

export function InitiallyOpen() {
  return (
    <Dialog title="Welcome" initiallyOpen>
      Dialog opens when story mounts.
    </Dialog>
  )
}

export function WithForm() {
  const [name, setName] = useState("")
  const [submitted, setSubmitted] = useState("")

  return (
    <>
      <Dialog title="Your name">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setSubmitted(name)
          }}
        >
          <label>
            Name <input required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <button type="submit">Save</button>
        </form>
      </Dialog>
      {submitted && <p role="status">Saved {submitted}</p>}
    </>
  )
}
