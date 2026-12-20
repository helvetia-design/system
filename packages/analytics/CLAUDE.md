# CLAUDE.md — packages/analytics

`@helvetia-design/analytics`: turns `ds*` events into one tracking record for adapters (Adobe, GA4, custom). No runtime dependencies, no code in core. Plan and decisions: `docs/plans/analytics-plan.md`.

- The event allowlist is `src/event-map.ts`. A spec checks every name against `packages/core/src/components.d.ts`.
- `detail` is never copied into a record. Values only through a consumer's `pick`.
- Adapters are plain functions `(record) => void`. Reserved keys (`component`, `trackingId`, `path`) win over context and data.
- User docs: `apps/storybook/src/development/00-guides/09-analytics.mdx`.
