---
name: sina-style-code
description: Apply Sina's coding style when implementing, refactoring, or reviewing TypeScript in Mud Flow. Use when Sina asks to record a new style preference or provides a code example to learn from.
---

# Sina's coding style

## Follow the repository's examples

- Read adjacent files before editing. Prefer Sina's examples and explicit corrections when styles differ. Keep code, identifiers, comments, and commit messages in English.
- Use focused feature modules and the existing suffixes such as `.schema.ts`, `.routes.ts`, and `.service.ts` where those roles already exist. Use named exports and expose shared schemas and types through the relevant `index.ts`.
- Keep control flow explicit and local helpers private. In `apps/api/src/config/env.ts`, the Zod schema, inferred type, and small parser each have a clear role. Comments explain why when the reason is not obvious from the code.
- Follow neighboring Drizzle definitions for TypeScript property names and keep SQL names in `snake_case`. Reuse the existing column groups in `apps/api/src/db/schema/_shared/columns.ts` and export tables from the schema `index.ts`.
- Keep shared validation in `packages/validation` and infer TypeScript types from Zod. Share allowed values when validation and the database represent the same rule.
- Keep the database connection and cleanup in `apps/api/src/db/index.ts`. Follow `apps/api/src/db/migrate.ts` for scripts that close the pool in `finally`.

## Write tests only on request

Write or edit automated tests only when Sina explicitly asks for tests. This applies to features, fixes, and refactors and takes precedence over general testing guidance in other project skills. Use relevant verification such as lint, typecheck, builds, or running existing tests when appropriate.

## Learn from updates

When Sina asks to record a convention, update this skill using the code or correction he identifies. Keep an inference from a single example scoped to its feature unless Sina confirms it as a general rule.
