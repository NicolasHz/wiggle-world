# Findings: the owner's running notes

This file lives on the **`findings`** branch.

- **How it's written:** the owner plays the game and gives feedback by voice. It's discussed and written here as notes, newest first.
- **How the other session uses it:** it picks up the open notes, fixes them on its own branch or fork, and opens a PR into `main`. Then it marks each note done here, with the PR number.
- **Earlier rounds:** `planning/findings-dec14.md` (Dec 14, all fixed by PR #2), `planning/backlog.md`, and the review triage `planning/qa-r2.md`.

Status labels: **open** (not started), **in progress**, **done (PR #n)**, **dropped** (decided against, with the reason).

## Open

### Carried over (Dec 15)
1. **Sounds: the owner's pick** (open). The animal sound samples page (`planning/findings-dec14/animal-sound-samples.html`) offers Now, Softer and Toy-like versions. The owner hasn't chosen yet. Reaction sounds (tap, pop, right, wrong) could also be friendlier; see `planning/findings-dec14.md` item 3 for CC0 sources.
2. **Real iPad test** (open). Play every game on the owner's iPad from the home-screen app, now that `main` is live (build 7ad641e1).
3. **Delete the replaced legacy games' code** (open). The old games that the 16 new ones replaced are still in `src/app.js`. They're off the map but still shipped.
4. **The open lists in `planning/qa-r2.md`** (open). These are the minor items from the second review round.

## Done
- Dec 14 findings: the drag-layer bug, the Build It car parts, softer sounds, and the toddler, UX, education and child-development reviews. Fixed in PR #2 and live on `main` since Dec 15.
