import { useState } from "react"

export function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount((value) => value + 1)}>Count: {count}</button>
}

export function RenderingError(): React.JSX.Element {
  throw new Error("Example rendering error")
}
