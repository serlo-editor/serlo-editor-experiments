import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot, record, string } from "./index.ts"

test("records default to no entries", () => {
  expect(record(string()).defaultValue()).toEqual({})
})

describeWithStores("record schemas", (getStore) => {
  test("looking up a missing entry does not create one", () => {
    const answers = openRoot(getStore(), record(string()), { task: "Saved" })

    expect(answers.get("missing")).toBeUndefined()
    expect(answers.snapshot()).toEqual({ task: "Saved" })
  })

  test("set adds new entries and replaces existing ones", () => {
    const answers = openRoot(getStore(), record(string()), { first: "Original" })

    answers.set("first", "Revised")
    answers.set("second", "New")

    expect(answers.get("second")?.get()).toBe("New")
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

    answers.set(key, "Revised")
    expect(answers.keys()).toEqual([key])
    expect(answers.get(key)?.get()).toBe("Revised")
    expect(answers.snapshot()).toEqual({ [key]: "Revised" })

    answers.remove(key)
    expect(answers.keys()).toEqual([])
    expect(answers.snapshot()).toEqual({})
  })
})
