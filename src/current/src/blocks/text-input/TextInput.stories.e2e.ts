import {
  clickInView,
  replaceText,
  testStory,
  waitFor,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const content = "[data-editor-story-content]"
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  "blocks/text-input/TextInput/Calculation",
  "authors choose how answers are compared",
  async (view) => {
    const check = async (answer: string, result: string) => {
      await replaceText(view, `${preview} [aria-label="Deine Antwort"]`, answer)
      await clickInView(view, `${preview} footer button`)
      await waitForText(view, `${preview} section [role=status]`, result)
    }

    // Native select popups are not part of the page, so set the value directly.
    const compareAs = async (comparison: string) => {
      await view.evaluate(`(() => {
      const select = document.querySelector('${content} [aria-label="Inhalt bearbeiten"] select')
      select.value = "${comparison}"
      select.dispatchEvent(new Event("change", { bubbles: true }))
    })()`)
      await clickInView(view, `${content} [aria-label*="zurücksetzen"]`)
    }

    await check("1.0", "Genau richtig!")
    await compareAs("text")
    await check("1.0", "Das stimmt leider noch nicht ganz.")
    await compareAs("expression")
    await check("sqrt(1)", "Genau richtig!")
  },
)

testStory(
  "blocks/text-input/TextInput/Calculation",
  "learners see the feedback written for their answer",
  async (view) => {
    const authoring = `${content} [aria-label="Inhalt bearbeiten"]`

    await clickInView(view, `${authoring} [aria-label="Feedback (optional)"]`)
    await waitFor(view, `document.activeElement?.matches(":popover-open textarea")`)
    await view.type("Gut gerechnet!")
    await view.press("Escape")
    await replaceText(view, `${preview} [aria-label="Deine Antwort"]`, "1")
    await clickInView(view, `${preview} footer button`)

    await waitForText(view, `${preview} section [role=status]`, "Gut gerechnet!")
  },
)
