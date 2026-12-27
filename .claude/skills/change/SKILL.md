---
name: change
description: Turn a request into a four-line brief before building it.
argument-hint: what you want changed
disable-model-invocation: true
---

The owner wants this changed: $ARGUMENTS

Fill in this brief from the words above, the code and `PLAN.md`:

1. **What and where:** the change, and the screen or tool it is on
2. **Why:** the problem he sees, or the goal
3. **Done means:** what he will see or hear when it works
4. **Not included:** the nearby things that stay as they are

If a line cannot be filled in, ask about that one thing, one question at a time, and wait. If nothing was given above, ask what he wants to change.

Then follow "When the owner asks for a change" in `CLAUDE.md` to decide whether to start or wait for his OK.
