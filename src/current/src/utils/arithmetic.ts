/** Whether both texts are arithmetic expressions with the same value, such as "0,5" and "1 : 2". */
export function isSameValue(a: string, b: string, evaluate = evaluateArithmetic): boolean {
  const [x, y] = [evaluate(a), evaluate(b)]
  if (x === undefined || y === undefined) return false
  // Tolerates floating point errors, e.g. in 0,1 + 0,2.
  return Math.abs(x - y) <= 1e-12 * Math.max(Math.abs(x), Math.abs(y))
}

/**
 * The value of numbers combined with + - * / ^ and parentheses. Commas are decimal separators.
 * shortcut: no functions, constants or implicit multiplication, see math-expression.ts for them
 */
export function evaluateArithmetic(text: string): number | undefined {
  const tokens = normalizeOperators(text).match(/\d+(?:[.,]\d+)?|\S/g) ?? []
  let position = 0

  try {
    const value = sum()
    return position === tokens.length && Number.isFinite(value) ? value : undefined
  } catch {
    return undefined
  }

  function sum(): number {
    let value = product()
    while (true) {
      if (take("+")) value += product()
      else if (take("-")) value -= product()
      else return value
    }
  }

  function product(): number {
    let value = signed()
    while (true) {
      if (take("*")) value *= signed()
      else if (take("/")) value /= signed()
      else return value
    }
  }

  function signed(): number {
    if (take("-")) return -signed()
    if (take("+")) return signed()
    const base = atom()
    return take("^") ? base ** signed() : base
  }

  function atom(): number {
    if (take("(")) {
      const value = sum()
      if (!take(")")) throw new SyntaxError("Expected a closing parenthesis.")
      return value
    }
    const token = tokens[position++]
    if (!token || !/^\d/.test(token)) throw new SyntaxError("Expected a number.")
    return Number(token.replace(",", "."))
  }

  function take(token: string): boolean {
    if (tokens[position] !== token) return false
    position++
    return true
  }
}

/** Replaces typographic and school notation, such as "·" and ":". */
export function normalizeOperators(text: string): string {
  return text
    .replace(/[−–]/g, "-")
    .replace(/[·⋅×]/g, "*")
    .replace(/[:÷]/g, "/")
}
