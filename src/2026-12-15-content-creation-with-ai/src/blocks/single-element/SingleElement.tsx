import { block, BlockView } from "@editor/schema"
import type { ReactNode } from "react"

import { Arrangement } from "../arrangement/Arrangement.tsx"
import { arrangementElement } from "../arrangement/element.ts"
import { arrangementPolicy } from "../arrangement/policy.ts"

export const SingleElement = block({
  type: "single-element",
  fields: { policy: arrangementPolicy, element: arrangementElement },
  render: function SingleElementView({ value }): ReactNode {
    const { element } = value
    return (
      <Arrangement
        schema={SingleElement}
        snapshot={value.snapshot}
        items={[element]}
        policy={value.policy}
        authoring={
          <div data-id={element.id}>
            <BlockView value={element} />
          </div>
        }
      />
    )
  },
})
