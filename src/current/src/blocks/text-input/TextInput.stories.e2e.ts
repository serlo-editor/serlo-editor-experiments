import { clickInView, replaceText, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const content = "[data-editor-story-content]"
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  "blocks/text-input/TextInput/Calculation",
  "authors switch from comparing values to comparing the exact text",
  async (view) => {
    const check = async (result: string) => {
      await replaceText(view, `${preview} [aria-label="Deine Antwort"]`, "1.0")
      await clickInView(view, `${preview} footer button`)
      await waitForText(view, `${preview} section [role=status]`, result)
    }

    await check("Genau richtig!")
    // Native select popups are not part of the page, so set the value directly.
    await view.evaluate(`(() => {
      const select = document.querySelector('${content} [aria-label="Inhalt bearbeiten"] select')
      select.value = "text"
      select.dispatchEvent(new Event("change", { bubbles: true }))
    })()`)
    await clickInView(view, `${content} [aria-label*="zurücksetzen"]`)
    await check("Das stimmt leider noch nicht ganz.")
  },
)
