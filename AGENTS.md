# Optical Budget Calculator development

## Scope and safety

- Preserve original PDF/DOCX/PNG/JPG files in docs; verify docs/originals.sha256.
- Git is initialised (repo `MAlexVR/optical-power-budget`). Commit, push, publish or deploy only when the user asks. Conventional Commits; never add AI attribution or `Co-Authored-By` lines.
- Code identifiers and comments stay in English; the app UI, README and docs are Spanish-only (no language selector).
- Never alter sandbox, filesystem permissions or tool consent settings to work around failures.

## Domain invariants

- Keep mathematics pure and independent of React/SVG. Validate all boundary input with the domain Zod schema.
- Four mechanisms only: fibre, mated connector pairs, fusion splices, traversed splitter stages.
- Derive mechanism/location views from the same records. No generic CTO, rosette or ONT loss.
- Reserve is separate from physical attenuation. Check minimum and maximum, not just nonnegative margin.
- Model one GPON direction/wavelength per scenario. No1550nm video overlay certification.
- Document source and assumption for every numerical default. Do not infer product qualification from B+/C+ labels.
- Scene topology supports first splitter at closure and optional second at NAP; imports must preserve it.

## Checks

Use pnpm. After network-enabled installation run lint,format:check,typecheck,test,build,test:e2e,audit. Keep real lockfile. Current delivery has no reproducible install or browser proof; consult docs/implementation-status.md before claiming completion. A temporary cached older Next harness is not the production dependency graph.

Observe a failing deterministic regression test before a behavior fix where runnable; record unavailable proof honestly. Run browser tests with screenshots on desktop/tablet/mobile. Inspect SVG continuity, output counts, labels, focus and reduced motion. Never fabricate screenshots, passing badges or review receipts.

## Structure

App Router composes feature UI. Atomic Design is limited to reusable visuals. Avoid extra global state/dependencies when RHF ownership suffices. Imported JSON is data only; never evaluate it or inject raw SVG/HTML. Read odd/tasks/optical-budget.md and current verification report before resuming.
