import { RichTextField } from "../components/RichText"
import { richText, unit } from "../schema"
import { taskDefinition } from "./shared"

export const TextContent = unit({
  type: "text",
  fields: { content: richText({ definition: taskDefinition }) },
  render: ({ handle }) => <RichTextField handle={handle.field("content")} />,
})
