import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet/OneExercise"
const content = "[data-editor-story-content]"

testStory(story, "keyboard practice moves focus through review and exhaustion", async (view) => {
  const exercise = `${content} [data-id=prime-exercise]`
  const action = `${content} footer button`
  const status = `${content} footer [role=status]`
  const inputs = `${exercise} input[type=checkbox]`

  await expectElement(view, `${action}:disabled`)
  await clickInView(view, `${exercise} label:nth-of-type(2)`)
  await view.press("Tab")
  await view.press("Tab")
  await expectElement(view, `${action}:focus`)
  await view.press("Enter")
  await waitForText(view, `${action}:focus`, "Weiter bearbeiten")
  await waitForText(view, status, "Deine Antworten wurden überprüft.")
  await waitForText(view, `${exercise} [role=status]`, "Das stimmt leider noch nicht ganz.")
  await expectNoElement(view, `${inputs}:enabled`)

  await view.press("Enter")
  await waitForText(view, `${action}:focus`, "Überprüfen")
  await expectElement(view, `${inputs}:checked:enabled`)

  await view.press("Enter")
  await waitForText(view, `${status}:focus`, "Keine weiteren Überprüfungen möglich.")
  await expectElement(view, `${inputs}:checked:disabled`)
})
