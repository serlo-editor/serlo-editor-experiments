# November demo element tasks

One task per top-level element in the demo’s [root schema](../../2026-11-02-demo-version/src/editor/content/index.tsx). Toolbar features such as tables and formulas are rich-text features, not separate elements in this backlog.

| Task                                            | Starting point                                            |
| ----------------------------------------------- | --------------------------------------------------------- |
| [Text](text.md)                                 | Verify the existing `RichTextBlock`                       |
| [Multiple Choice](multiple-choice.md)           | Verify the existing `MultipleChoice`                      |
| [Single Choice](single-choice.md)               | Add a block patterned after `MultipleChoice`              |
| [Text Input](text-input.md)                     | Add an automatically checked exercise                     |
| [Fill in the Blank](fill-in-the-blank.md)       | Add an exercise and gap authoring                         |
| [Drag-and-Drop Blanks](drag-and-drop-blanks.md) | Reuse gap authoring from Fill in the Blank                |
| [Image Drag and Drop](image-drag-and-drop.md)   | Add an exercise with image zones                          |
| [Free Text](free-text.md)                       | Add an exercise with ungraded submission                  |
| [Interactive Video](interactive-video.md)       | Compose the other exercises at timestamps; implement last |

## Shared acceptance criteria

- Use the current block and exercise APIs, with [MultipleChoice](../src/blocks/multiple-choice/MultipleChoice.tsx) as the reference for authored content, answers, and feedback. Keep those data and permissions separate. [Design](../docs/DESIGN.md), [component styling](../docs/COMPONENT_STYLING.md), and existing local interactions take precedence over demo internals.
- Demonstrate the same block as the sole child of [SingleElement](../src/blocks/single-element/SingleElement.tsx) and as an insertable child of [Worksheet](../src/blocks/worksheet/Worksheet.tsx). For a new type, wire it into the [arrangement element union](../src/blocks/arrangement/element.ts) and worksheet picker and duplication flow. A duplicate copies authored content with independent identities where needed, never learner answers, feedback, or attempts.
- Register each new exercise’s answer and feedback types in the arrangement preview and relevant story schemas. A mixed worksheet must accept each exercise’s responses under its own ID. Use the existing arrangement check and retry policy for automatically graded exercises; keep preview attempts isolated from authored content and real learner data.
- Add or extend [gallery stories and browser tests](../docs/E2E_TESTS.md) for standalone authoring and learner use and for the worksheet integration. Cover answer or submission behavior and read-only review where applicable. Add focused specs for evaluation and edge cases that aren’t covered by those stories.
