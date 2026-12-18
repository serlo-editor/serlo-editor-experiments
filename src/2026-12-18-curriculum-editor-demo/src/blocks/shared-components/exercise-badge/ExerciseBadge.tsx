import styles from "./ExerciseBadge.module.css"

export function ExerciseBadge({
  id,
  label,
  help,
  authoring = false,
}: {
  id?: string
  label: string
  help: string
  authoring?: boolean
}) {
  return (
    <span id={id} className={authoring ? styles.authoring : styles.badge}>
      {label}
      <span className={styles.help} role="img" aria-label={help} title={help}>
        ?
      </span>
    </span>
  )
}
