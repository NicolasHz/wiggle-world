# Backlog: owner ideas for later

Ideas from the owner to pick up after Release 1. Each entry says what he saw, how the code works today, and a suggested change.

## Build It: more parts to build the car (owner, Dec 14)

**What he saw:** in the car game, the only parts to add were the two wheels.

**How it works today** (`src/games/buildit.js`, `PLAN`; parts in `src/art.js`, `VEH.car`):
- **L1:** the car's body, cabin and light are already there; the child adds the 2 wheels.
- **L2:** the child adds 2 wheels and the cabin.
- **L3:** a truck: 2 wheels, the cab and the load box.
- **L4 and L5:** train, boat and house with all 5 parts, and at L5 an odd part that goes to the toolbox.
- The car has only 5 parts in total: `cab`, `body`, `wheel1`, `wheel2`, `light`.

A child still on L1 (it moves up after two clean runs) only ever adds wheels, so the car feels like "a wheels game".

**Suggested change:**
1. **Vary the missing parts at L1.** Keep 2 parts per round, but rotate which ones are missing: wheels one round, then the cabin and the light, then a wheel and the light. Still one idea per level and still errorless, but the child sees that a car has many parts.
2. **Add more car parts to the art set**, each with a shape a 2-year-old can tell apart: door (with a round window), front bumper, back bumper, exhaust pipe, roof rack or spoiler, and a back light. That gives the car 8 to 10 parts. Use 2 parts at L1, 3 at L2, 4 or 5 at L3, and the whole car at the top levels. Add them in `planning/art-tools/parts/` (the `VEH.car` spec), rebuild `src/art.js` with `planning/art-tools/build.sh`, and give each part a `box` so it has a target outline.
3. **Keep the toddler rules:**
   - Every part's tray tile stays at least 96 px.
   - Parts that look the same fit either spot (as the two wheels do now).
   - Each level adds one idea.
   - Update `tests/games/buildit_test.py` for the new part counts.
