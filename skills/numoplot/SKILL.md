---
name: numoplot
description: Turn a numerical statement or problem into a focused, accessible visual explanation with editable inputs and deterministic calculations. Use for comparisons, proportions, bar models, funnels, counts, growth, motion, measurements, distributions, transformations, timelines and formulas.
---

# Numoplot

Identify the relationship, relevant quantities and units. Ask one focused question when an essential value is missing. Disclose assumptions, rounding and uncertainty. Start with one diagram and the inputs that help explain the relationship.

- Use comparison columns for like units, a proportion strip for parts of a whole, a bar model for equal units, and a funnel for an ordered cohort.
- Use a quantity grid for repeated marks, a growth curve for modelled change, a motion path for progress, a measurement scale for a bounded reading, and a distribution for equal-width bins.
- Use a transformation flow for input-to-output relationships, a timeline for events on a numeric time axis, and Formula Display for auditable arithmetic.
- Use contextual SVG when a conventional primitive cannot explain the relationship. In Numoplot JSON use bounded rectangles, circles and lines in `experience.scene`. Keep SVG markup, scripts, URLs and HTML outside the specification.

Use the version 1 widget schema in `src/core/schema.ts` when creating a `.numoplot.json` file. Declare bounded inputs and stable IDs, use the expression AST for calculations, and bind diagrams to fields. Use `comparison.display` values `columns`, `proportion`, `model`, `funnel`, `line`, `measurement`, `distribution`, `process` and `timeline`. For `measurement`, bind minimum, reading and maximum in order. For `distribution`, supply ordered frequencies for equal-width bins. For `timeline`, supply events in chronological order. For a formula result, set `showFormula: true` and bind it to a computed output. Custom grid and route scenes use the experience playback contract and an input whose minimum is zero.

Check the initial calculation and one changed input. Use common units for shared scales, exact value labels, text equivalents, accessible focus and keyboard-operable controls. Use meaningful motion with manual scrubbing, a stop control and reduced-motion support. Start playback only on request.

Use [Numoplot Design System v1.0](design-reference.md) for the default theme, typography, SVG construction, and motion. Read the reference before rendering or exporting. Pair colour with labels, shapes, or line patterns. Match the host's rendering capabilities and provide JSON or an accessible text explanation when direct rendering is unavailable.

Render the focused interactive visual directly when the host supports it. When the host supports only static visuals, include a readable labelled diagram and the portable spec on request. If visual rendering is unavailable, give a concise calculation and return a `.numoplot.json` file or raw JSON. The user can open it in Numoplot Web under Playground → Drafts & sharing → Import JSON. In the repository, the schema is defined in `src/core/schema.ts`.
