import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { mapSnapshot } from "./transformations.ts"

const namesSchema = mapSnapshot(array(string()), {
  fromStored: (names) => ({ names }),
  toStored: (snapshot: { names: readonly string[] }) => snapshot.names,
})

test("mapSnapshot converts defaults to the public format", () => {
  expect(namesSchema.defaultValue()).toEqual({ names: [""] })
})

describeWithStores("mapSnapshot", (getStore) => {
  test("round-trips the public snapshot and keeps handler methods", () => {
    const root = openRoot(getStore(), namesSchema, { names: ["Ada", "Grace"] })

    root.insert(1, "Lin")

    expect(root.snapshot()).toEqual({ names: ["Ada", "Lin", "Grace"] })
  })
})
