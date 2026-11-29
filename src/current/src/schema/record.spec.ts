import { expect, test } from "bun:test"

import { ReadonlyNodeStore } from "@editor/store"
import { describeWithStores } from "@editor/test-utils"

import { array, boolean, object, record, string } from "./index.ts"
import { openRoot } from "./open-root.ts"

describeWithStores("record schemas", (getStore) => {
  test("defaults to an empty record", () => {
    expect(record(string()).defaultValue()).toEqual({})
  })

  test("reads an existing entry without calling its initializer", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    expect(
      root
        .getOrCreate("answer", () => {
          throw new Error("Initializer called")
        })
        .get(),
    ).toBe("Initial")
    expect(root.snapshot()).toEqual({ answer: "Initial" })
  })

  test("sets a new entry", () => {
    const root = openRoot(getStore(), record(string()), {})

    root.set("answer", "New")

    expect(root.snapshot()).toEqual({ answer: "New" })
  })

  test("reflects edits to a bound child", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.getOrCreate("answer", () => "Fallback").set("Edited")

    expect(root.snapshot()).toEqual({ answer: "Edited" })
  })

  test("replaces an existing entry", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.set("answer", "Replacement")

    expect(root.snapshot()).toEqual({ answer: "Replacement" })
  })

  test("removes an entry and permits re-adding it", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.remove("answer")
    expect(root.snapshot()).toEqual({})

    root.set("answer", "Again")
    expect(root.snapshot()).toEqual({ answer: "Again" })
  })

  test("removing a missing entry has no effect", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.remove("missing")

    expect(root.snapshot()).toEqual({ answer: "Initial" })
  })

  test("getOrCreate initializes a missing entry once and retains later edits", () => {
    const root = openRoot(getStore(), record(string()), {})
    let calls = 0
    const create = () => {
      calls++
      return "Initial"
    }

    expect(root.getOrCreate("answer", create).get()).toBe("Initial")
    root.getOrCreate("answer", create).set("Edited")
    expect(root.getOrCreate("answer", create).get()).toBe("Edited")
    expect(root.snapshot()).toEqual({ answer: "Edited" })
    expect(calls).toBe(1)
  })

  test("binds object children for editing", () => {
    const root = openRoot(getStore(), record(object({ text: string() })), {
      answer: { text: "Question" },
    })

    root.getOrCreate("answer", () => ({ text: "" })).text.set("Edited")

    expect(root.snapshot()).toEqual({ answer: { text: "Edited" } })
  })

  test("sets an object child with the inferred snapshot type", () => {
    const root = openRoot(
      getStore(),
      record(object({ text: string(), selected: array(string()), active: boolean() })),
      {},
    )

    root.set("answer", { text: "Other", selected: ["option-a"], active: true })

    expect(root.snapshot()).toEqual({
      answer: { text: "Other", selected: ["option-a"], active: true },
    })
  })

  test.each(["", "__proto__", "constructor", "toString", "hasOwnProperty"])(
    "treats %j as a record key rather than an inherited entry",
    (key) => {
      const root = openRoot(getStore(), record(string()), {})

      expect(root.getOrCreate(key, () => "Initial").get()).toBe("Initial")
      root.set(key, "Stored")
      expect(root.snapshot()).toEqual(Object.fromEntries([[key, "Stored"]]))

      root.remove(key)
      expect(root.snapshot()).toEqual({})
    },
  )
})

test("read-only records expose existing entries and return defaults without storing them", () => {
  const root = openRoot(new ReadonlyNodeStore(), record(array(string())), { tags: ["tag"] })

  expect(root.getOrCreate("tags", () => ["Fallback"]).snapshot()).toEqual(["tag"])
  expect(root.getOrCreate("missing", () => ["Fallback"]).snapshot()).toEqual(["Fallback"])
  expect(root.snapshot()).toEqual({ tags: ["tag"] })
})
