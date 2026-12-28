import {
  clickInView,
  expectElement,
  expectNoElement,
  replaceText,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "migration/Migration/Default"

testStory(story, "previews migrated content by ID and reports unknown IDs", async (view) => {
  // Keep the test independent of GitHub.
  const fixture = await Bun.file(`${import.meta.dir}/fixtures/137077.json`).text()
  await view.evaluate(`window.fetch = async (url) => url.endsWith("/137077.json")
    ? new Response(${JSON.stringify(fixture)})
    : new Response("", { status: 404 })`)

  await replaceText(view, "input[name=id]", "137077")
  await clickInView(view, "form button")
  await waitForText(view, "[data-editor-story-content]", "Streichhölzer")
  await expectElement(view, "details")

  await replaceText(view, "input[name=id]", "1")
  await clickInView(view, "form button")
  await waitForText(view, "[role=alert]", "no content with ID 1.")
  await expectNoElement(view, "[data-editor-story-content]")
})
