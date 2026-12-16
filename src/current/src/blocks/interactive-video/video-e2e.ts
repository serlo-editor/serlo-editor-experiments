import { waitFor } from "@editor/test-utils/gallery-e2e"

// A local eight-second VP8 clip keeps seeking and timeline layout independent of Wikimedia.
const fixture = Bun.file(new URL("./seek-fixture.webm", import.meta.url))
const source = `data:video/webm;base64,${Buffer.from(await fixture.arrayBuffer()).toString("base64")}`

export async function loadVideo(view: Bun.WebView, selector: string) {
  const video = `document.querySelector(${JSON.stringify(selector)})`
  await waitFor(view, `${video} !== null`)
  await view.evaluate(`${video}.src = ${JSON.stringify(source)}`)
  await waitFor(view, `${video}?.duration === 8`)
}
