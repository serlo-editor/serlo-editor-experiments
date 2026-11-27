import type { ReactNode } from "react"

import "./examples.css"

type ContentBoxProps = { title: string; children: ReactNode; tone?: "note" | "tip" }

export function ContentBox({ title, children, tone = "note" }: ContentBoxProps) {
  return (
    <aside className={`example-content-box example-content-box--${tone}`} aria-label={title}>
      <header>
        <strong>{title}</strong>
        <span>★ Beispiel</span>
      </header>
      <div className="example-content-body">{children}</div>
    </aside>
  )
}

export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="example-disclosure">
      <summary>{title}</summary>
      <div className="example-disclosure-body">{children}</div>
    </details>
  )
}

type DataTableProps = {
  caption: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}

export function DataTable({ caption, columns, rows }: DataTableProps) {
  return (
    <div className="example-table-scroll">
      <table className="example-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) =>
                index === 0 ? (
                  <th scope="row" key={columns[index]}>
                    {cell}
                  </th>
                ) : (
                  <td key={columns[index]}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type ShortAnswerProps = {
  id: string
  prompt: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function ShortAnswer({ id, prompt, value, onChange, placeholder }: ShortAnswerProps) {
  return (
    <div className="example-short-answer">
      <label htmlFor={id}>{prompt}</label>
      <textarea
        id={id}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <span className="example-hint">{value.trim().length} characters written</span>
    </div>
  )
}
