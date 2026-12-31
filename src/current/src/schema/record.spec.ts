import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot, record, string } from "./index.ts"
import { testSchemaInstance } from "./test-utils.ts"

test("record().defaultValue() returns no entries", () => {
  expect(record(string()).defaultValue()).toEqual({})
})

testSchemaInstance({ name: "record", schema: record(string()), snapshot: {} })

describeWithStores("record()", (getStore) => {
  test("looking up a missing entry does not create one", () => {
    const answers = openRoot(getStore(), record(string()), { task: "Saved" })

    expect(answers.get("missing")).toBeUndefined()
    expect(answers.snapshot()).toEqual({ task: "Saved" })
  })

  test("set adds a new entry", () => {
    const answers = openRoot(getStore(), record(string()), { first: "Original" })

    answers.set("second", "New")

    expect(answers.snapshot()).toEqual({ first: "Original", second: "New" })
  })

  test("set replaces an existing entry", () => {
    const answers = openRoot(getStore(), record(string()), { first: "Original" })

    answers.set("first", "Revised")

    expect(answers.snapshot()).toEqual({ first: "Revised" })
  })

  test("removing an entry twice leaves other entries intact", () => {
    const answers = openRoot(getStore(), record(string()), { first: "A", second: "B" })

    answers.remove("first")
    answers.remove("first")

    expect(answers.snapshot()).toEqual({ second: "B" })
  })

  test.each(["", "__proto__", "constructor"])("set and get accept %j as a key", (key) => {
    const answers = openRoot(getStore(), record(string()), {})

    answers.set(key, "Revised")

    expect(answers.get(key)?.get()).toBe("Revised")
    expect(answers.snapshot()).toEqual({ [key]: "Revised" })
  })

  test.each(["", "__proto__", "constructor"])("remove accepts %j as a key", (key) => {
    const answers = openRoot(getStore(), record(string()), {})
    answers.set(key, "Revised")

    answers.remove(key)

    expect(answers.snapshot()).toEqual({})
  })
})
