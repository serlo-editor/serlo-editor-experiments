import { expect, test } from "bun:test"

import {
  clickInView,
  expectElement,
  expectNoElement,
  waitFor,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const editor = '[contenteditable="true"][aria-label="Kompetenzerwartung 1: Beschreibung"]'

test(
  "rich text and matrix changes appear in the document, preview and JSON",
  { timeout: 15_000 },
  async () => {
    await using view = await openDemo()
    await clickInView(view, editor)
    await view.press("Home")
    await view.type("Demo: ")
    await clickButton(view, "Matrix", "nav[aria-label=Ansicht]")
    await waitForText(view, "table", "Demo:")
    // Identify the row by the edited document content, not by its fixture position.
    const selected = await view.evaluate<string>(
      `[...document.querySelectorAll('tbody tr')].find(row => row.textContent.includes('Demo:')).querySelector('input').getAttribute('aria-label')`,
    )
    expect(selected).toStartWith("Argumentieren ·")
    expect(selected).toEndWith("M7 4")
    const input = `[aria-label=${JSON.stringify(selected)}]`
    await clickInView(view, input)
    await expectElement(view, `${input}:checked`)
    await clickButton(view, "Dokument", "nav[aria-label=Ansicht]")
    await waitForText(view, '[aria-label="Kompetenzerwartungen"] li', "Argumentieren")
    await clickButton(view, "Vorschau", "nav[aria-label=Ansicht]")
    await waitForText(view, "article", "Demo:")
    await expectNoElement(view, "[contenteditable=true]")
    await clickButton(view, "JSON", "nav[aria-label=Ansicht]")
    await waitForText(view, "pre", '"estimatedLessons": 8')
    await waitForText(view, "pre", "Demo:")
    await clickButton(view, "Rückgängig")
    await clickButton(view, "Rückgängig")
    expect(
      await view.evaluate<boolean>(`document.querySelector('pre').textContent.includes('Demo:')`),
    ).toBe(false)
  },
)

test(
  "another same-origin editor receives rich-text and structural updates",
  { timeout: 15_000 },
  async () => {
    await using view = await openDemo()
    await view.evaluate(
      `(() => { const frame = document.createElement('iframe'); frame.src = '/'; frame.hidden = true; document.body.append(frame) })()`,
    )
    await waitForText(view, '[role="status"]', "Lokal · 2 Tabs")
    await clickInView(view, editor)
    await view.press("Home")
    await view.type("Gemeinsam: ")
    const peer = "document.querySelector('iframe').contentDocument"
    await waitFor(
      view,
      `${peer}?.querySelector(${JSON.stringify(editor)})?.textContent.includes('Gemeinsam:')`,
    )
    await clickButton(view, "Unterlernbereich")
    const disclosure = `${peer}?.querySelector('[aria-label="Unterlernbereiche: Kenngrößen von Daten"]')`
    await waitFor(view, `Boolean(${disclosure})`)
    await view.evaluate(`${disclosure}.click()`)
    await waitFor(
      view,
      `${peer}.querySelector('[aria-label="Gliederung"]').textContent.includes('M7 4.1 Neuer Lernbereich')`,
    )
  },
)

test(
  "the reference picker fits a narrow screen and stores only the selected ID",
  { timeout: 15_000 },
  async () => {
    await using view = await openDemo()
    await view.evaluate(
      `[...document.querySelectorAll('summary')].find(item => item.textContent.startsWith('Querverweise')).click()`,
    )
    const search = '[aria-label="Querverweise durchsuchen"]'
    await clickInView(view, search)
    await view.type("Prozent")
    const picker = `fieldset:has(${search})`
    await view.resize(390, 820)
    expect(
      await view.evaluate(
        `document.documentElement.scrollWidth <= document.documentElement.clientWidth`,
      ),
    ).toBe(true)
    const filterGrade = (grade: string) =>
      view.evaluate(
        `(() => { const select = document.querySelectorAll(${JSON.stringify(`${picker} select`)})[1]; select.value = ${JSON.stringify(grade)}; select.dispatchEvent(new Event('change', { bubbles: true })) })()`,
      )
    await filterGrade("7")
    await waitForText(view, `${picker} [role="status"]`, "Keine Treffer.")
    await filterGrade("6")
    await waitForText(view, `${picker} input[type=checkbox] + span`, "Prozentrechnung")
    await clickInView(view, `${picker} input[type=checkbox]`)
    await clickButton(view, "JSON", "nav[aria-label=Ansicht]")
    expect(
      await view.evaluate(
        `JSON.parse(document.querySelector('pre').textContent).learningAreas.find(area => area.id === 'daten').crossReferenceIds`,
      ),
    ).toEqual(["geo7-data", "it7-data", "m6-percent"])
  },
)

async function openDemo() {
  const view = new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
    headless: true,
  })
  try {
    await view.navigate("http://localhost:3000/")
    await waitForText(view, 'header [role="status"]', "Lokal ·")
    await waitFor(view, `Boolean(document.querySelector(${JSON.stringify(editor)}))`)
    return view
  } catch (error) {
    view.close()
    throw error
  }
}

async function clickButton(view: Bun.WebView, label: string, scope = "main") {
  await view.evaluate(
    `[...document.querySelectorAll(${JSON.stringify(`${scope} button`)})].find(button => button.textContent.trim() === ${JSON.stringify(label)}).click()`,
  )
}
