import { expect, test } from "bun:test"

import { createE2EView, navigateToStory, waitForContent } from "@editor/test-utils/gallery-e2e"

test("non-ProseMirror editors keep independent toolbars", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/IndependentEditors")
  await waitForContent(view, "main", "Select non-ProseMirror")

  await view.evaluate(`document.querySelectorAll('[data-story-content] > div > button')[0].focus()`)
  await Bun.sleep(100)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[role=toolbar]')[0].querySelector('[aria-label=Settings]')`,
    ),
  ).toBe(true)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[role=toolbar]')[1].querySelector('[aria-label=Settings]')`,
    ),
  ).toBe(false)
  await view.evaluate(`document.querySelectorAll('[aria-label=Settings]')[0].click()`)
  expect(await waitForContent(view, "main", "Select non-ProseMirror block: 1")).toContain(
    "block: 1",
  )
  await view.evaluate(`document.querySelectorAll('[data-story-content] > div > button')[1].focus()`)
  await Bun.sleep(100)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[role=toolbar]')[0].querySelector('[aria-label=Settings]')`,
    ),
  ).toBe(false)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[role=toolbar]')[1].querySelector('[aria-label=Settings]')`,
    ),
  ).toBe(true)
})

test("unmounting inactive contributor preserves active toolbar; active unmount clears it", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/UnmountContributors")
  await view.evaluate(
    `document.querySelector('[data-story-content] > div > div > button:nth-of-type(3)').focus()`,
  )
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelector('[role=toolbar] [aria-label=Settings]')`,
    ),
  ).toBe(true)
  await view.evaluate(
    `document.querySelector('[data-story-content] > div > div > button:nth-of-type(2)').click()`,
  )
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelector('[role=toolbar] [aria-label=Settings]')`,
    ),
  ).toBe(true)
  await view.evaluate(
    `document.querySelector('[data-story-content] > div > div > button:nth-of-type(1)').click()`,
  )
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelector('[role=toolbar] [aria-label=Settings]')`,
    ),
  ).toBe(false)
})

test("non-ProseMirror controls are available while answering; null tools leave no placeholders", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/NonProseMirror")
  await view.evaluate(`document.querySelector('[data-story-content] > div > button').focus()`)
  expect(
    await view.evaluate<number>(
      `document.querySelector('[role=toolbar]').querySelectorAll('button, select').length`,
    ),
  ).toBe(2)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[role=toolbar] [disabled]')`),
  ).toBe(false)
})

test("select retains contribution across focus changes", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/ModeChanges")
  await view.evaluate(`document.querySelector('[data-story-content] > div > button').focus()`)
  await Bun.sleep(100)
  await view.evaluate(
    `(() => { const select = document.querySelector('[aria-label=Choice]'); select.focus(); select.value = 'two'; select.dispatchEvent(new Event('change', { bubbles: true })) })()`,
  )
  expect(
    await view.evaluate<string>(`document.querySelector('[role=toolbar]').textContent`),
  ).toContain("Two")
  await view.evaluate(`document.querySelector('[data-story-content] > button').focus()`)
  await Bun.sleep(100)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelector('[role=toolbar] [aria-label=Settings]')`,
    ),
  ).toBe(false)
})

test("custom controls stay usable inside overflow", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/NonProseMirror")
  await view.evaluate(`document.querySelector('[data-story-content] > div > button').focus()`)
  await view.evaluate(`document.querySelector('[data-story-content] > div').style.width = '90px'`)
  await Bun.sleep(150)
  await view.evaluate(`document.querySelector('[aria-label="Weitere Werkzeuge"]').click()`)
  await view.evaluate(
    `(() => { const select = document.querySelector('[aria-label=Choice]'); select.focus(); select.value = 'two'; select.dispatchEvent(new Event('change', { bubbles: true })) })()`,
  )
  expect(await waitForContent(view, "main", "block: 0 (two)")).toContain("block: 0 (two)")
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[aria-label="Weitere Werkzeuge"]')`),
  ).toBe(true)
})

test("overflow measures different widths", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/TwoRichTextBlocks")
  await waitForContent(view, "main", "Second editor")
  await view.evaluate(`document.querySelector('[contenteditable=true]').focus()`)
  await view.evaluate(`document.querySelector('[data-story-content] > div').style.width = '230px'`)
  await Bun.sleep(150)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[aria-label="Weitere Werkzeuge"]')`),
  ).toBe(true)
  await view.evaluate(`document.querySelector('[aria-label="Weitere Werkzeuge"]').click()`)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[role=toolbar] [aria-label=Fett]')`),
  ).toBe(true)
  await view.evaluate(`document.querySelector('[data-story-content] > div').style.width = '900px'`)
  await Bun.sleep(150)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[aria-label="Weitere Werkzeuge"]')`),
  ).toBe(false)
})

test("text-style select applies heading to focused rich text", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/TwoRichTextBlocks")
  await waitForContent(view, "main", "Second editor")
  await view.evaluate(`document.querySelectorAll('[contenteditable=true]')[1].focus()`)
  await view.evaluate(
    `(() => { const select = document.querySelector('[aria-label=Textstil]'); select.focus(); select.value = 'heading'; select.dispatchEvent(new Event('change', { bubbles: true })) })()`,
  )
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[contenteditable=true]')[1].querySelector('h1')`,
    ),
  ).toBe(true)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[contenteditable=true]')[0].querySelector('h1')`,
    ),
  ).toBe(false)
})

test("mode change clears rich-text contribution", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/RichTextModeChanges")
  await view.evaluate(`document.querySelector('[contenteditable=true]').focus()`)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[role=toolbar] [aria-label=Fett]')`),
  ).toBe(true)
  await view.evaluate(`document.querySelector('[data-story-content] > button').click()`)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[role=toolbar] [aria-label=Fett]')`),
  ).toBe(false)
})

test("switching rich-text editors updates formatting actions", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/Toolbar/TwoRichTextBlocks")
  await waitForContent(view, "main", "Second editor")

  await view.evaluate(`document.querySelectorAll('[contenteditable=true]')[0].focus()`)
  expect(
    await view.evaluate<boolean>(`!!document.querySelector('[role=toolbar] [aria-label=Fett]')`),
  ).toBe(true)
  await view.evaluate(`(() => {
    const second = document.querySelectorAll('[contenteditable=true]')[1];
    second.focus();
    const range = document.createRange();
    range.selectNodeContents(second.querySelector('p'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  })()`)
  await Bun.sleep(100)
  await view.click("[role=toolbar] [aria-label=Fett]")
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[contenteditable=true]')[1].querySelector('strong')`,
    ),
  ).toBe(true)
  expect(
    await view.evaluate<boolean>(
      `!!document.querySelectorAll('[contenteditable=true]')[0].querySelector('strong')`,
    ),
  ).toBe(false)
  expect(
    await view.evaluate<boolean>(
      `document.querySelector('[role=toolbar] [aria-label=Fett]').getAttribute('aria-pressed') === 'true'`,
    ),
  ).toBe(true)
})
