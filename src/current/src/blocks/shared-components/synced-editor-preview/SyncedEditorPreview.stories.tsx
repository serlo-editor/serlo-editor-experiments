import { SyncedEditorPreview } from "./SyncedEditorPreview.tsx"

import styles from "./SyncedEditorPreview.stories.module.css"

const sections = [
  {
    id: "introduction",
    title: "Why bees matter",
    note: "Introduce pollination and ask learners where they have seen bees at work.",
    content:
      "Bees carry pollen between flowers as they collect nectar. This helps plants produce seeds and fruit. Many crops and wild plants depend on pollinators.",
  },
  {
    id: "colony",
    title: "Life in a colony",
    note: "Explain the roles of the queen, workers, and drones. Invite learners to compare their tasks.",
    content:
      "A colony has one queen, many workers, and some drones. Young workers care for larvae and maintain the hive. Older workers leave the hive to gather food.",
  },
  {
    id: "flowers",
    title: "From flower to flower",
    note: "Describe how pollen travels and why flowers benefit from a visit.",
    content:
      "Pollen sticks to a bee's body while it visits a flower. On the next flower, some of that pollen rubs off. This transfer is called pollination.",
  },
  {
    id: "honey",
    title: "Making honey",
    note: "Show the sequence from collecting nectar to storing honey in wax cells.",
    content:
      "Bees carry nectar back to the hive and pass it to other workers. They remove water from the nectar and store it in honeycomb until it becomes honey.",
  },
  {
    id: "communication",
    title: "The waggle dance",
    note: "Ask learners how a bee could tell its hive about a distant patch of flowers.",
    content:
      "Foraging bees communicate the direction and distance of food through movement. Other bees can use this dance to find the same flowers.",
  },
  {
    id: "protection",
    title: "Protecting bees",
    note: "Collect ideas for supporting pollinators at home or at school.",
    content:
      "Planting flowers, reducing pesticides, and providing nesting spaces can help bees. Even a small balcony can offer food for local pollinators.",
  },
]

export function Worksheet() {
  return (
    <div className={styles.example}>
      <h2>Bee worksheet</h2>
      <p>Scroll either pane to follow matching sections in the outline and phone preview.</p>
      <div className={styles.labels} aria-hidden="true">
        <span>Outline</span>
        <span>Phone preview</span>
      </div>
      <SyncedEditorPreview>
        <div className={styles.outline}>
          {sections.map((section) => (
            <section className={styles.card} data-sync-id={section.id} key={section.id}>
              <h3>{section.title}</h3>
              <p>{section.note}</p>
            </section>
          ))}
        </div>
        <div className={styles.worksheet}>
          {sections.map((section) => (
            <section className={styles.article} data-sync-id={section.id} key={section.id}>
              <h3>{section.title}</h3>
              <p>{section.content}</p>
            </section>
          ))}
        </div>
      </SyncedEditorPreview>
    </div>
  )
}
