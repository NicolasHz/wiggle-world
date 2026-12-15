# Backlog: owner ideas for later

Ideas from the owner to pick up after Release 1. Each entry says what he saw, how the code works today, and a suggested change.

## Build It: more parts to build the car (owner, Dec 14) - DONE (r2-buildit)

**What he saw:** in the car game, the only parts to add were the two wheels.

**What changed** (`src/games/buildit.js`, `CAR_SETS` and `PLAN`; parts in `planning/art-tools/parts/60-vehicles.js`, `VEH.car`):
- **The car now has 10 parts:** `exhaust`, `cab`, `body`, `bumper1`, `bumper2` (front and back, drawn the same), `door` (with a round window), `wheel1`, `wheel2`, `light` (front, yellow) and `lightB` (back, orange). Each has a `box`, a view and a dashed ghost. The two wheels and the two bumpers are interchangeable (`PAIR`).
- **Six levels, one new idea each** (education review BI1):

| Level | Builds | Given | Tray parts | New idea |
|---|---|---|---|---|
| L1 | car | body and the rest except 2 | 2 | rotating pair; the same pair never twice in a row |
| L2 | car | all except 3 | 3 | one more missing part |
| L3 | truck | body | 4 | another vehicle (two wheels, cab, load) |
| L4 | train, boat, house, car | the body (house: the wall) | 4 (car: 9) | a build in a random order, more parts |
| L5 | the same | the body (house: the wall) | 5 (car: 10) | one odd part from another build goes in Bear's toolbox |
| L6 | truck, train, boat, house, car | nothing | 5 (car: 10) plus the odd part | the body is missing too: the whole build from nothing |

  The anchor (body or wall) is given at L1 to L5 and removed only at L6. The odd part is not there before L5 and arrives alone. L6 changes one thing: the anchor goes. The car has 9 parts to add at L4 and L5 with only the body given. That is a big step from L3, but a part always goes on a spot it fits, so nothing can go wrong, and with a 6-level ladder it is the only way to keep one idea per level. The owner may prefer a smaller car at L4 (give the cab and a light).
- **Toolbox and empty spots** (UI review V4): the toolbox shows its dashed target panel only at L5 and L6, which are the levels that use it. Empty spots now have a darker dashed outline (4 px in screen pixels, about 4:1 on the pale panel) and a soft flat tint, in all five builds.
- **Not added:** a spoiler or roof rack. Ten parts already meets "8 to 10"; a rack on the cab roof would need a taller cab box. It can be added later as one more entry in the spec.
- The toy car (`toyCar`, used by Shadow Match and Tidy Up) draws the car without the door, bumpers and exhaust, so it stays simple at 100 px.
- Possible follow-up: the bumper outlines are small, so their dashes are few. If a child struggles to see them, thicken only the ghost stroke of small parts.
