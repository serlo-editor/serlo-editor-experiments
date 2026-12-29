# Unit tests

## Naming and grouping

- Test one observable behavior per case. Split independent checks, but use other APIs to set up or observe the behavior under test as needed.
- In a standalone test title, name the unit under test and the expected behavior: `parsePath() rejects empty segments`, `.children() returns children in order`, or `Toolbar disables Undo when history is empty`.
- Use a `describe` when its name adds useful context for reading the spec. Group several tests for the same unit when that makes their scenarios and expected behaviors clearer; don’t repeat the unit name in each test title.
- Don’t wrap an entire spec in a `describe` that only repeats its filename: for example, `array.spec.ts` doesn’t need an outer `describe('array()')`.
- Keep all tests for a unit together, including tests for its methods. Use nested groups where useful; for example, group `string().defaultValue()` tests alongside the other `string()` tests.
- Don’t wrap a single `test` or `test.each` declaration in a `describe` just to name the unit.
