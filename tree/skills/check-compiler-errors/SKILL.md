---
name: check-compiler-errors
description: Run compile and type-check commands and report failures
---

# Check compiler errors

In opencode, read the opencode adapter at `.opencode/docs/harness/opencode.md` (from the project root) once per session before you follow this skill. It maps Cursor names to opencode.

## Trigger

Compile or type-check failures are blocking local validation or CI.

## Workflow

1. Run the repo's compile and type-check commands.
2. Summarize errors by file and type.
3. Fix the highest-confidence issues first.
4. Re-run checks until clean or blocked.

## Output

- Current compile and type-check status
- Error summary grouped by file and category
- Fixes applied and remaining blockers
