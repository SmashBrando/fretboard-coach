---
paths:
  - "src/core/store.js"
  - "src/tools/index.js"
---

# Saved data

Everything the owner has saved lives only in his browsers. There is no server copy.

- Do not rename the `fretcoach2` settings key, the `fretcoach` database or its `log`, `notes` and `songs` stores, and do not add code that clears them.
- A tool's settings are saved under its `id`, and shared ones under `shared.id`. Changing an id loses them.
- If the saved shape has to change, read the old shape and carry it over, with a test that starts from old data.
- `tests/saved-data.test.js` guards this. If it fails, fix the code, not the test, unless the owner agreed to the removal.
