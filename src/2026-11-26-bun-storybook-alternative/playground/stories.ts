import type { ComponentType } from "react"

import { modules } from "./stories.generated"

export interface Story {
  id: string
  group: string
  name: string
  Component: ComponentType
}

// Story files contain named React function components; other exports are ignored.
function isStoryComponent(value: unknown): value is ComponentType {
  return typeof value === "function"
}

export const stories: Story[] = Object.entries(modules)
  .flatMap(([path, exports]) => {
    const group = path.replace(/^\.\.\/src\//, "").replace(/\.stories\.tsx$/, "")
    return Object.entries(exports)
      .filter(([name, value]) => name !== "default" && isStoryComponent(value))
      .map(([name, Component]) => ({ id: `${group}/${name}`, group, name, Component }))
  })
  .sort((a, b) => a.id.localeCompare(b.id))
