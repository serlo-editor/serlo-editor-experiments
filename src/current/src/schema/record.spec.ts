import { expect, mock, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { object, openRoot, record, string } from "./index.ts"

test("records default to no entries", () => {
  expect(record(string()).defaultValue()).toEqual({})
})

describeWithStores("record schemas", (getStore) => {
  test("get reads an existing child without creating missing entries or notifying", () => {
    const store = getStore()
    const answers = openRoot(store, record(object({ text: string() })), { task: { text: "Saved" } })
    const notify = mock(() => {})
    store.subscribe(notify)
    const before = answers.snapshot()

    expect(answers.get("task")?.text.get()).toBe("Saved")
    expect(answers.get("missing")).toBeUndefined()
    expect(answers.snapshot()).toEqual(before)
    expect(notify).not.toHaveBeenCalled()
  })

  test("getOrCreate initializes once and preserves edits to the bound child", () => {
    const answers = openRoot(getStore(), record(object({ text: string() })), {})
    const create = mock(() => ({ text: "Initial" }))

    const answer = answers.getOrCreate("task", create)
    expect(answer.text.get()).toBe("Initial")
    answer.text.set("Edited")

    expect(answers.getOrCreate("task", create).text.get()).toBe("Edited")
    expect(answers.snapshot()).toEqual({ task: { text: "Edited" } })
    expect(create).toHaveBeenCalledTimes(1)
  })

  test("set adds new entries and replaces existing ones", () => {
    const answers = openRoot(getStore(), record(string()), { first: "Original" })

    answers.set("first", "Revised")
    answers.set("second", "New")

    expect(answers.snapshot()).toEqual({ first: "Revised", second: "New" })
  })

  test("removing an entry twice leaves other entries intact", () => {
    const answers = openRoot(getStore(), record(string()), { first: "A", second: "B" })

    answers.remove("first")
    answers.remove("first")

    expect(answers.snapshot()).toEqual({ second: "B" })
  })

  test.each(["", "__proto__", "constructor"])("treats %j as an ordinary key", (key) => {
    const answers = openRoot(getStore(), record(string()), {})

    expect(answers.getOrCreate(key, () => "Initial").get()).toBe("Initial")

    answers.set(key, "Revised")
    expect(answers.snapshot()).toEqual({ [key]: "Revised" })

    answers.remove(key)
    expect(answers.snapshot()).toEqual({})
  })
})
