---
inclusion: fileMatch
fileMatchPattern: "src/ui/**"
---
# UI and engine boundary
- The UI uses only the public API exported from `src/engine/index.ts`:
  - `createSession`
  - `applyEvent`
  - `getResult`
  - `getSnapshot`
- Event and snapshot timestamps both come from `performance.now()`.
- The UI never mutates engine state. It replaces the state with the value `applyEvent` returns.
- On touch-only devices, show "Best on a physical keyboard".
