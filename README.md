# Numoplot

Numoplot validates numerical widget specifications and evaluates bounded inputs and formula outputs. The calculation engine can run from source in Node.js 24.

```sh
npm ci
npm test
```

Use [`loadWidget` or `parseWidgetJson`](src/core/calculation.ts) to validate a specification before evaluating it. See the [arithmetic tests](tests/calculation.test.mjs) for examples of evaluating default inputs and setting overrides.

The [developer reference](docs/design-system.md) describes how specifications work. For assistant workflows, see the [Numoplot Skill](skills/numoplot/SKILL.md).
