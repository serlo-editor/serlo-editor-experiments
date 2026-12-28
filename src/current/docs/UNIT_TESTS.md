# Unit tests

## Naming and grouping

- Test one observable behavior per case. Split independent checks, but use other APIs to set up or observe the behavior under test as needed.
- In a standalone test title, name the unit under test and the expected behavior: `parsePath() rejects empty segments`, `.children() returns children in order`, or `Toolbar disables Undo when history is empty`.
- When several test declarations cover the same unit, group them under a `describe` named for that unit. Use the individual titles for the scenario and expected behavior without repeating the unit name.
- Keep all tests for a unit together, including tests for its methods. Use nested groups where useful; for example, put `string().defaultValue()` tests inside the `string()` group alongside its other tests.
- Don’t wrap a single `test` or `test.each` declaration in a `describe` just to name the unit.
