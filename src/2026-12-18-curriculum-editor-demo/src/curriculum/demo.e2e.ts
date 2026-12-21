import { expect, test } from "bun:test"

import {
  clickInView,
  expectElement,
  expectNoElement,
  waitFor,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const editor = '[contenteditable="true"][aria-label="Kompetenzerwartung 1: Beschreibung"]'
const outline = 'nav[aria-label="Gliederung"]'
const overflow = '[aria-label="Weitere Aktionen"]'
const assignment = '[aria-label="Zuordnung hinzufügen"]'
const nav = 'nav[aria-label="Ansicht"]'
const firstCompetency = `article li:has(${editor})`
const testOptions = { timeout: 15_000 }

test(
  "all three competencies are visible and edits carry across the scoped views",
  testOptions,
  async () => {
    await using view = await openDemo()
    await view.resize(1366, 768)
    const boxes = await view.evaluate<{ bottom: number; top: number }[]>(
      `[...document.querySelectorAll('article li:has([contenteditable=true])')].map(li => li.getBoundingClientRect().toJSON())`,
    )
    expect(boxes).toHaveLength(3)
    expect(boxes[0]?.top).toBeLessThan(260)
    expect(boxes[2]?.bottom).toBeLessThan(768)
    await expectNoElement(view, `${outline} [aria-expanded="true"]`)

    await clickInView(view, editor)
    await view.press("Home")
    await view.type("Demo: ")
    await clickInView(view, `${firstCompetency} [aria-label^="Modellieren ·"]`)
    await view.evaluate(
      `[...document.querySelectorAll('dialog label')].find(label => label.textContent.trim() === 'Probleme lösen').click()`,
    )
    await view.press("Escape")
    await clickButton(view, "Matrix", nav)
    await waitForText(view, "table", "Demo:")
    expect(await view.evaluate(`document.querySelectorAll('tbody tr').length`)).toBe(3)
    await expectElement(view, 'tr[data-active] input[aria-label^="Probleme lösen ·"]:checked')
    const argue = 'tr[data-active] input[aria-label^="Argumentieren ·"]'
    await expectElement(view, `${argue}:not(:checked)`)
    await clickInView(view, argue)
    await expectElement(view, `${argue}:checked`)
    await clickInView(view, "tr[data-active] th[scope=row] button")
    await expectElement(view, `${editor}:focus`)
    await waitForText(view, `${firstCompetency} [aria-label="Zuordnungen"]`, "Argumentieren")

    await clickButton(view, "Vorschau", nav)
    await waitForText(view, "article", "Demo:")
    await expectElement(view, "article li[data-active]")
    await expectNoElement(view, "[contenteditable=true]")
    expect(
      await view.evaluate(
        `document.querySelector('article').textContent.includes('Terme mit Variablen')`,
      ),
    ).toBe(false)
    await clickInView(view, "article label:first-child input[type=checkbox]")
    await waitForText(view, "article li[data-active]", "Argumentieren")

    await clickInView(view, overflow)
    await clickButton(view, "JSON anzeigen", ":popover-open")
    await waitForText(view, "pre", "Demo:")
    expect(
      await view.evaluate(
        `JSON.parse(document.querySelector('pre').textContent).processCompetencyIds`,
      ),
    ).toContain("argue")
    await clickInView(view, '[aria-label="Rückgängig"]')
    expect(
      await view.evaluate(
        `JSON.parse(document.querySelector('pre').textContent).processCompetencyIds`,
      ),
    ).not.toContain("argue")
  },
)

test(
  "assignment dialog fits a phone, changes apply immediately and Escape returns focus",
  testOptions,
  async () => {
    await using view = await openDemo()
    await view.resize(390, 844)
    await expectNoElement(view, outline)
    await clickInView(view, 'button[aria-label="Gliederung"]')
    await expectElement(view, outline)
    await view.press("Escape")
    await expectNoElement(view, outline)
    const pageHeight = () => view.evaluate<number>(`document.documentElement.scrollHeight`)
    const before = await pageHeight()
    await clickInView(view, `${firstCompetency} ${assignment}`)
    await clickButton(view, "Querverweise", "dialog[open]")
    const search = '[aria-label="Querverweise durchsuchen"]'
    await clickInView(view, search)
    await view.type("Geographie")
    await waitForText(view, "dialog fieldset", "Karten und Klimadiagramme")
    expect(
      await view.evaluate(`document.querySelectorAll('dialog input[type=checkbox]').length`),
    ).toBe(1)
    expect(await view.evaluate(`document.documentElement.scrollWidth <= innerWidth`)).toBe(true)
    expect(await pageHeight()).toBe(before)
    await clickInView(view, "dialog input[type=checkbox]")
    await view.press("Escape")
    await expectNoElement(view, "dialog[open]")
    await expectElement(view, `${firstCompetency} ${assignment}:focus`)

    await clickInView(view, overflow)
    await clickButton(view, "JSON anzeigen", ":popover-open")
    expect(
      await view.evaluate(
        `JSON.parse(document.querySelector('pre').textContent).crossReferenceIds`,
      ),
    ).toEqual(["geo7-data"])
  },
)

test(
  "structural edits update numbering and lesson totals and can be undone",
  testOptions,
  async () => {
    await using view = await openDemo()
    await clickInView(view, '[aria-label="Aktionen für Lernbereich M7 4"]')
    await clickButton(view, "Verschieben …", ":popover-open")
    await view.evaluate(
      `(() => { const select = document.querySelector('dialog select'); const option = [...select.options].find(option => option.textContent.includes('Terme mit Variablen')); select.value = option.value; select.dispatchEvent(new Event('change', { bubbles: true })) })()`,
    )
    await clickButton(view, "Verschieben", "dialog[open]")
    await expectElement(view, '[aria-label="Aktionen für Lernbereich M7 1.3"]')
    await waitForText(view, editor, "bestimmen Minimum")
    await clickButton(view, "Terme mit Variablen", "article")
    await waitForText(view, 'article [role="status"]', "45 Std.")
    await waitForText(view, 'article div > [role="status"]', "8 Std. über")
    await clickButton(view, "Zeitrichtwert auf 45 Std. anpassen", "article")
    expect(
      await view.evaluate(`document.querySelector('[aria-label="Unterrichtsstunden"]').value`),
    ).toBe("45")
    await clickInView(view, '[aria-label="Rückgängig"]')
    await clickInView(view, '[aria-label="Rückgängig"]')
    await waitForText(view, 'article [role="status"]', "37 Std.")
    await expectNoElement(view, 'article [role="status"] + button')
  },
)

test(
  "reset restores the original area, content and undo history without affecting another tab",
  testOptions,
  async () => {
    await using view = await openDemo()
    await view.evaluate(
      `(() => { const frame = document.createElement('iframe'); frame.src = '/'; frame.hidden = true; document.body.append(frame) })()`,
    )
    const peer = "document.querySelector('iframe').contentDocument"
    await waitFor(view, `Boolean(${peer}?.querySelector(${JSON.stringify(editor)}))`)
    await clickInView(view, editor)
    await view.press("Home")
    await view.type("Nur hier: ")
    await clickButton(view, "Matrix", nav)
    await waitForText(view, "table", "Nur hier:")
    expect(
      await view.evaluate(
        `${peer}.querySelector(${JSON.stringify(editor)}).textContent.includes('Nur hier:')`,
      ),
    ).toBe(false)
    await clickInView(view, overflow)
    await clickButton(view, "Demo zurücksetzen", ":popover-open")
    await waitForText(view, editor, "bestimmen Minimum")
    expect(
      await view.evaluate(
        `document.querySelector(${JSON.stringify(editor)}).textContent.startsWith('bestimmen Minimum')`,
      ),
    ).toBe(true)
    await expectElement(view, '[aria-label="Rückgängig"]:disabled')
    await expectElement(view, `${outline} [aria-current="location"]`)
    expect(await view.evaluate("scrollY")).toBe(0)
  },
)

test("opted-in tabs receive rich-text and structural updates", testOptions, async () => {
  await using view = await openDemo("?collab=local")
  await view.evaluate(
    `(() => { const frame = document.createElement('iframe'); frame.src = '/?collab=local'; frame.hidden = true; document.body.append(frame) })()`,
  )
  const peer = "document.querySelector('iframe').contentDocument"
  await waitFor(view, `Boolean(${peer}?.querySelector(${JSON.stringify(editor)}))`)
  await clickInView(view, editor)
  await view.press("Home")
  await view.type("Gemeinsam: ")
  await waitFor(
    view,
    `${peer}?.querySelector(${JSON.stringify(editor)})?.textContent.includes('Gemeinsam:')`,
  )
  await clickInView(view, '[aria-label="Aktionen für Lernbereich M7 4"]')
  await clickButton(view, "Unterlernbereich hinzufügen", ":popover-open")
  await view.evaluate(
    `${peer}.querySelector(${JSON.stringify(outline)}) || ${peer}.querySelector('button[aria-label="Gliederung"]').click()`,
  )
  const disclosure = `${peer}?.querySelector('[aria-label="Unterlernbereiche: Kenngrößen von Daten"]')`
  await waitFor(view, `Boolean(${disclosure})`)
  await view.evaluate(`${disclosure}.click()`)
  await waitFor(
    view,
    `${peer}.querySelector(${JSON.stringify(outline)}).textContent.includes('4.1 Neuer Lernbereich')`,
  )
})

async function openDemo(query = "") {
  const view = new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
    headless: true,
  })
  try {
    await view.navigate(`http://localhost:3000/${query}`)
    await waitFor(view, `Boolean(document.querySelector(${JSON.stringify(editor)}))`)
    return view
  } catch (error) {
    view.close()
    throw error
  }
}

async function clickButton(view: Bun.WebView, label: string, scope: string) {
  await view.evaluate(
    `[...document.querySelectorAll(${JSON.stringify(`${scope} button`)})].find(button => button.textContent.trim() === ${JSON.stringify(label)}).click()`,
  )
}
