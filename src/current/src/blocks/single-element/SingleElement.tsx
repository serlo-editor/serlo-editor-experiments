import { blockFromModel, BlockModel, BlockView } from "@editor/schema"

import { Arrangement } from "../arrangement/Arrangement.tsx"
import { arrangementElement } from "../arrangement/element.ts"
import { arrangementPolicy } from "../arrangement/policy.ts"

const SingleElementModel = BlockModel("single-element", {
  policy: arrangementPolicy,
  element: arrangementElement,
})

export const SingleElement = blockFromModel(
  SingleElementModel,
  function SingleElementView({ value }) {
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
)
