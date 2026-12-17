import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/single-choice/SingleChoice"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`

testStory(
  `${story}/Authoring`,
  "restoring an option does not replace the current correct answer",
  async (view) => {
    const mark = (row: number) => `${authoring} li:nth-child(${row}) label:has(input[type=radio])`
    await clickInView(view, mark(1))
    await clickInView(view, `${authoring} [aria-label="Antwort 1 löschen"]`)
    await clickInView(view, mark(1))
    await view.evaluate(
      `Array.from(document.querySelectorAll('${authoring} button')).find(button => button.textContent.trim() === 'Löschen rückgängig machen').focus()`,
    )
    await view.press("Enter")
    await expectElement(view, `${authoring} [aria-label="Antwort 1"][value="4"]`)
    await expectElement(view, `${authoring} [aria-label="Antwort 1: Falsch"]:not(:checked)`)
    await expectElement(view, `${authoring} [aria-label="Antwort 2: Richtig"]:checked`)
  },
)

testStory(
  `${story}/Answering`,
  "radio selection replaces the answer and review marks only that response",
  async (view) => {
    const four = `${content} input[value=four]`
    const five = `${content} input[value=five]`
    const action = `${content} footer button`
    const result = `${content} section [role=status]`
    await expectElement(view, `${action}:disabled`)
    await expectNoElement(view, `${content} input[value=draft]`)
    await view.click(five)
    await view.press("ArrowUp")
    await expectElement(view, `${four}:checked:focus`)
    await expectElement(view, `${five}:not(:checked)`)

    await clickInView(view, action)
    await waitForText(view, result, "Das stimmt leider noch nicht ganz.")
    await waitForText(view, `${content} label:has(input[value=four])`, "Falsch")
    await expectNoElement(view, `${content} label:has(input[value=five]) small`)
    await expectNoElement(view, `${content} input[type=radio]:enabled`)

    await clickInView(view, action)
    await clickInView(view, five)
    await clickInView(view, action)
    await waitForText(view, result, "Genau richtig!")
    await expectElement(view, `${five}:checked:disabled`)
  },
)
