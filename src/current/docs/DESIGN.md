# Editor design guide for coding agents

Use this guide as the **source of truth for appearance and interaction**. It covers the editor, learning content and feedback, not the surrounding application. The values and layouts below are defaults. Preserve the interaction rules and accessibility requirements when adapting them to different containers or host themes.

**Design for two different tasks.** A teacher should be able to build an exercise without knowing how the editor works. A learner should see the material, understand what to do next and recognize the result. Use labeled forms for authoring and direct interaction for learning. Keep the content recognizable across both views; do not make them pixel-identical.

## Before changing UI

1. Identify who is acting, what they can change and which states they need to see. Check the corresponding author **and** learner views, even if changing only one.
2. Start with the layout below. Apply the relevant exercise or rich-content pattern. Decide what changes on focus, selection, submission, feedback and reset before styling the resting state.
3. Reuse local components and semantic tokens. Co-locate `.module.css` files with components, use scoped classes and keep theme defaults on the editor root. Do not style the host page.
4. For an unrepresented state, extend the closest pattern in this guide. Prefer discoverability over minimalism and accessibility over visual fidelity. Explain material departures; do not redesign unrelated UI.

## Reference layout: single choice

The same exercise appears below with the teacher editing the prompt and the learner trying an answer. These sketches show order and grouping, not literal icons or fixed widths. German labels illustrate tone and action; use the interface language.

```text
AUTHORING                              ANSWERING
Single Choice  (?)                     ( Single Choice  ? )

Aufgabenstellung                       Wie viel ist 2 + 3?
┌────────────────────────────────┐
│ B  I  Link │ H1 H2 │ …         │      ┌────────────────────────┐
├────────────────────────────────┤      │ 4                    ◉ │
│ Wie viel ist 2 + 3?            │      └────────────────────────┘
└────────────────────────────────┘      ┌────────────────────────┐
                                       │ 5                    ○ │
Antworten                              └────────────────────────┘
[ 4           (trash) ]  ○ Falsch
[ 5           (trash) ]  ◉ Richtig      ──────────────────────────
+ Neue Antwort hinzufügen                    ( Überprüfen )
```

The teacher’s **Richtig** control defines the solution. The learner’s radio records a choice, not a judgment. Here, `4` stays lavender until the learner checks. Then `4` turns peach with an incorrect indicator, `5` stays neutral and the action bar offers retry. Retry restores two unselected rows and a disabled check action. Neither action changes the teacher’s solution.

## Visual defaults

Use a white reading surface, dark text, soft neutral borders and one blue-violet accent. Separate sections with space, not a card around every block. Reserve stronger fills for the next important action. Distinguish content types with labels and icons, not different color schemes.

Use semantic CSS custom properties for these roles, e.g. `--color-accent` for active controls and `--color-accent-subtle` for selected backgrounds. Map existing tokens by purpose rather than exact value. Define missing shared roles centrally instead of repeating raw values or overriding the theme in individual components.

| Role                       | Default                          | Application                                                                   |
| -------------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| Surface / subtle surface   | `#FFFFFF` / `#FAF8F7`            | Content and fields / preview workspace and chip pool                          |
| Text / muted text          | `#202020` / `#757575`            | Body and labels / hints and metadata                                          |
| Border / emphasized border | `#E5E5E5` / `#D4D4D4`            | Dividers and field outlines / focus-within reinforcement without layout shift |
| Accent / lavender          | `#5364C8` / `#F4F4FF`            | Active controls and selection border / selected surface                       |
| Primary action / hover     | `#4C60BA` / `#3E4F9E`            | White text and icon on a filled button                                        |
| Rich-content header        | `#F3F6FD`                        | Boxes, disclosures and table headers                                          |
| Correct response           | `#F1FCE9` fill, `#B7DFA0` border | Checked learner response, not mere selection                                  |
| Incorrect response         | `#FBF0E8` fill, `#ECC7AE` border | Checked learner response with a constructive next step                        |

Light borders and tints are not sufficient on their own for focus, control identification or feedback. Use a visible keyboard ring (default: 2px accent outline with 2–3px offset), a recognizable control and text or an icon for meaning. Check contrast on the actual background, especially muted text on tints.

### Type, spacing and shape

- **Inclusive Sans**, sans-serif fallback. Use regular 400 for content, medium 500 for small identifiers and bold 700 for labels and actions. Let controls inherit the font. Use Latin Modern Math or a compatible math font for formulas.
- **Authoring:** 1rem bold field labels, 0.875rem muted hints, 1.125rem editable text. **Learning:** 1.25rem body and inputs, line height 1.4–1.5. Keep answer text on the learning scale. Rich-text headings scale with their context: 1.6em and 1.3em.
- **Rhythm:** start with 0.5, 1, 1.5 and 2rem (8, 16, 24 and 32px at the default root). Use 12px between answer rows, about 24px around prompts and 40–48px between independent blocks. Keep hints closer to their labels than to the next field.
- **Shape:** 8px radius for small elements, 12px for fields, answer cards and content boxes, 16px for larger panels. Use pills for learner badges and check actions, circles for compact icon actions.
- **Depth:** authoring fields are flat. Learner answer surfaces use a light shadow (`0 2px 4px rgb(0 0 0 / 10%)`). Reserve deeper shadows for floating menus, sheets and dialogs.
- **Icons and motion:** use Lucide outlines, typically 16px for tools and 20px beside actions. Use brief color transitions (~150ms) or disclosure movement (~200ms). Respect reduced motion.

## Authoring

Lead with a small, unboxed accent type label (0.85rem, medium) and contextual help. Follow with labeled sections such as **Aufgabenstellung** and **Antworten**. Explain unfamiliar rules in a short hint directly beneath the label. Use the interface language and familiar terms, not schema or plugin names. Placeholders and tooltips supplement labels; they do not replace them.

### Rich-text fields

- Use one rounded field with its own toolbar above the text. Reserve the toolbar’s space even while hidden. Show it on focus within the field, including keyboard focus on its controls. Focusing must not move the text or the next field.
- Start with a 42px minimum toolbar height and 12px × 16px content padding. Reserve an extra toolbar height below the text to balance the empty field. Allow tool groups to wrap.
- Group formatting, headings, lists, structured blocks and inserts with thin dividers. Use transparent buttons with 6px padding, a light neutral hover fill and accent-on-lavender pressed state. Give every icon button an accessible name. Omit unsupported tools; disable temporarily unavailable actions.
- Preserve the text selection when applying a command. Inside tables, offer a menu to insert or delete rows and columns or delete the table. For gap text, put a labeled **Lücke** toggle at the end of the toolbar. Do not add a full toolbar to single-line answers.
- Keep collaborators’ named carets near their text. Do not confuse remote presence with local focus, selection or feedback.

### Repeated answers

Use a vertical list of flat, single-line fields. Put a named trash button inside the trailing edge and a visible plus-and-text action below the list, e.g. **Neue Antwort hinzufügen**. Adding focuses the new row. Enter on a nonempty answer inserts the next row; Backspace on an empty row removes it and focuses a neighbor. Keep these shortcuts optional. Provide a recovery path for destructive changes.

For choice exercises, leave 16px between the field and a trailing slot about 6rem wide for **Falsch** (neutral) or **Richtig** (dark green `#14532D` on `#DCFCE7`). Use a round indicator for one correct option, square for several. Changing the label must not resize the field. Wrap the control below the input when space runs out.

## Learning and feedback

Use a small outlined, muted type pill (0.75rem, bold) with contextual help, then the prompt or instruction, response controls and the next action. Omit empty draft options and empty prompts, but keep prompts consisting only of a formula or image. Never expose authoring labels, solution marks or the answer key while answering.

**Keep focus, selection and evaluation independent.** For example, a chosen answer has a checked input, lavender fill and accent border. Keyboard focus adds an outer ring. Only after checking does the response take a green or peach tint. Keep the learner’s choice recognizable and pair the result with accessible feedback. Do not highlight unchosen solutions by default.

### Self-check action bar

- Place the bar at the bottom of the learner’s scroll area. Push it to the bottom for short content and keep it visible while long content scrolls. Leave enough space to scroll the last field fully above it.
- Use a neutral `#F5F5F5` surface, a 1px top divider and 20–24px vertical padding. Center a single 1rem bold pill button with 8px vertical and 20px horizontal padding. Leave 8px between icon and label. Use a muted gray fill for disabled actions.
- After checking, match the bar’s tint to the result. Place the status message above any remaining action with a 12px gap. Announce it with `role="status"`. If the focused action disappears, move focus to its replacement or the result.

| State                 | What the learner sees and can do                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Unanswered            | Neutral bar, **Überprüfen** disabled until there is an answer. Explain any additional requirement near the input.                |
| Answering             | Editable response, enabled action once eligible, no correctness cues.                                                            |
| Correct               | Lock the checked response. Replace the action with confirmation, e.g. **Genau richtig!**                                         |
| Incorrect             | Keep the attempt visible and locked. Show encouraging feedback and **Nochmal probieren**. Retry clears the attempt and feedback. |
| Submitted, not graded | For free text, use **Abschicken** and acknowledge receipt, e.g. **Danke für deine Antwort!** Do not claim correctness.           |

### When feedback comes from a reviewer

Do not impose self-checking on a worksheet or graded submission. Follow the surrounding activity’s rules for submission, retry, hints and solution visibility. Keep these permissions distinct:

- **Editing content:** change the prompt, options and solution, never a learner’s attempt.
- **Answering:** interact with response controls, never the authored solution or grading tools.
- **Giving feedback:** keep the submitted response visible and read-only. Place reviewer controls and comments beside the response they address.
- **Viewing feedback:** show the submitted response and released feedback without reviewer controls. Offer another attempt only when permitted.

## Exercise patterns

| Exercise                 | Authoring                                                                                                                          | Learning                                                                                                                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Single / multiple choice | Marking a single correct answer clears the previous one. Multiple choice allows independent toggles.                               | Stack white, lightly raised rows. Text left, native radio or checkbox right. The entire row is the label and hit target.                                                                    |
| Text input               | List accepted variants under **Richtige Antworten**. Explain matching rules.                                                       | One full-width single-line field. Enter can check an eligible answer.                                                                                                                       |
| Free text                | Set minimum length in characters and explain what zero means.                                                                      | Resizable multiline field with a right-aligned live count of missing or entered characters. Require nonempty text meeting the minimum.                                                      |
| Fill in the blanks       | Mark words in context. Show each solution as a lavender inline mark.                                                               | Replace marks with empty, individually labeled inputs or dashed drop slots, roughly 6rem wide. Keep them in the sentence.                                                                   |
| Image drag and drop      | Draw and move translucent zones. Edit the selected zone’s title and answers in a lavender panel below. Offer a visibility setting. | Scale zones with the picture. Keep image detail visible through feedback. Select a chip, then a target, as an alternative to dragging.                                                      |
| Interactive video        | Select a timestamp on the timeline or list. Edit the nested exercise and its opening and completion rules.                         | Pause for the exercise in a bottom sheet over the video. Reuse ordinary exercise controls. Show progress and distinguish **Weiter** from **Nochmal ansehen** for unfinished required tasks. |

For both drag-and-drop variants, author extra wrong answers as removable tags in a separate panel. Mix them with correct answers in one wrapping pool without revealing which are which. Keep order stable during an attempt. For text gaps, activating a chip fills the first empty slot. Activating a placed chip returns it to the pool. Provide keyboard and non-drag paths for placement, removal and zone editing.

## Rich content across modes

Preserve reading order, hierarchy and mathematical meaning. Replace editing affordances with the content itself, not disabled editor widgets.

- **Boxes and spoilers:** use a thin rounded outline, pale header and white body. Replace the author’s type picker with a right-aligned icon and label. Use a disclosure triangle and meaningful summary for spoilers; expose expanded state.
- **Tables and code:** use a fine grid, bold tinted headers and top-aligned cells with proper table semantics. Set code in monospace on a quiet neutral surface. Scroll genuinely wide content locally instead of widening the page.
- **Math:** edit inline or centered display formulas with compact actions floating above the selection. Typeset the result without editing chrome. Align equation chains at relation signs and separate operations with a vertical rule.
- **Media:** use compact thumbnail and source controls while editing. Join consecutive image cards under **Galerie**; show a horizontal, scrollable strip on a light tint for learners. Keep essential diagram details visible. Render responsive embeds at their natural proportions (video 16:9, GeoGebra 4:3).

## Preview, embedding and review

Preview uses the learner presentation with an isolated attempt. Author edits update the preview; answering, retrying or resetting the preview must not modify authored content or real submissions. Put a named reset button beside the preview heading, outside the learner content.

When showing both views, use equal columns with white authoring on the left and a warm off-white preview workspace on the right. Center a white learner surface in the preview. For a compact preview, start at a maximum width of 27rem with 24px side padding, reducing to 16px in narrow spaces. Do not impose that width on published content. Stack the panes when they no longer fit side by side (around 800px of available width). Respond to the container, not the browser window.

Before finishing a UI change, exercise the affected views in a browser:

- [ ] A teacher can discover common actions without hover, shortcuts or technical instructions. Empty, loading and error states give a useful next step where applicable.
- [ ] Keyboard and touch users can complete the same task. Controls have accessible names, visible focus and logical focus order. Dialogs contain focus and return it on close.
- [ ] Selection, disabled state, correctness and submission are distinguishable without color alone. Feedback is available to assistive technology.
- [ ] WCAG 2.2 AA contrast and target sizes hold: normally 4.5:1 for text, 3:1 for large text and necessary control indicators, 24 × 24 CSS px minimum targets subject to exceptions. Aim for 44px for frequent touch actions.
- [ ] Long labels, zoom, narrow panes and wrapped toolbars do not clip content or hide actions. Check focus changes for layout jumps.
- [ ] Authoring, answering and feedback show only their own controls. Try an incorrect attempt, retry, success and preview reset where applicable.
