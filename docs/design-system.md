# Numoplot developer reference

A version 1 widget specification defines bounded inputs, ordered components, and formula outputs. Inputs and outputs have unique IDs. Expressions reference fields by ID and are evaluated in dependency order. The engine rejects unknown references, circular dependencies, and invalid values.

- [Widget schema](../src/core/schema.ts) defines the accepted JSON format.
- [Experience schema](../src/core/experience-schema.ts) defines optional scenes and playback.
- [Calculation engine](../src/core/calculation.ts) validates and evaluates specifications independently of a renderer.
- [Skill design reference](../skills/numoplot/design-reference.md) describes how to render the validated specification.
