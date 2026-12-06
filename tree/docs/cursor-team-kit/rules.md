# cursor-team-kit rules

opencode has no always-applied .mdc rules. Add this file to `instructions` in `opencode.json(c)` to apply them.

## no-inline-imports

# No inline imports

Always place imports at the top of the module. Avoid inline imports in function bodies, type annotations, or interface fields unless there is a strict circular-dependency reason and it is documented.

## typescript-exhaustive-switch

typescript-exhaustive-switch: In switch statements over discriminated unions or enums, use a `never` check in the default case so newly added variants cause compile-time failures until handled.
