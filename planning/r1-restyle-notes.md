# Release 1 restyle: nine older games to the art set

Branch r1-restyle. Rules, levels and behaviour are unchanged. Each game gets: art-set island picture (`MINI`), art-set backdrop (`ART_SCENE_OF`), art-set objects/critters/Wiggles instead of emoji or old drawings, no visible text.

New art (planning/art-tools/parts/51-restyle.js, documented in art-manifest.md): `bush`, `mud`, `bathtub` (foam), `bud`, `bloom`, `kidFace` (+ `ART.kidFace(part)`).

## Status

| game | status | notes |
|---|---|---|
| peek | done | Wiggles (`wig()` helper), `bush`, scene `meadow` (its sun replaces the CSS sun) |
| animals | done | `art(name)` cards from `Board` (`it.art`), scene `farm`, Mini cow + pig; recordings and tap/boop unchanged |
| bears | done | `critter('bear')`, `art('bowl')`, `art('chair')`, scene `kidsroom`, Mini of two bears and a bowl, mat restyled with ink outline |
| bath | done | art pet (`dog/pig/cow/horse/sheep/cat`), `bathtub` (foam heap when clean), `mud` spots, `sponge`, scene `bathroom`, Mini of dog in tub; soap bubbles outlined; mud spots limited to upper 58% so the tub never hides them |
| flower | done | Scene garden. Plant is art `pot`, `seed`, `leaf`, `bud`, `bloom` (stem is an inked bar). Water and sun buttons use `wateringCan` and `sun`; butterfly is `butterfly`; raindrops have an ink outline. Island: flower plus pot. Nothing left. |
| cake | done | Scene playroom. Art `cake{candles:false}` (new prop, documented) with up to five `candle`s placed per tap; blow button is a Wiggle with an O mouth; guest is an orange bunny-ear Wiggle that cheers during the song. Smoke is a grey puff line. Island: cake plus guest. Nothing left. |
| face | done | Scene nursery. Face drawn by art `kidFace` (parts ears, hair, cheeks, eyes, nose, mouth, each still a tappable `.part`). Voice button is a Wiggle with an open mouth. Island: Mini of kidFace. |
| sort | done | Scene picnic. Baskets are art `basket` with a big disc of the basket colour (`shapePiece` circle) on the front; pieces are `shapePiece`. Island: basket plus two pieces. |
| daynight | done | Scene meadow under a night-blue overlay. `sun` / `moon` / `star`, house from `ART.vehicles.house.whole()` with a lit-window overlay holding a sleepy Wiggle, `tree` with `bird` (day) or `critter(owl)` (night), orange Wiggle on the grass by day. Island: sun, moon, house. |

## Check results

All run from tests/engine with the venv python, against the built docs.

- noemoji_test.py (new): 25 islands, map plus every game, no emoji or text at 1180x820, 390x844 and 844x390. The scan was verified to catch an injected emoji, letter and SVG text node.
- smoke.py 1180x820, 390x844, 844x390: no errors.
- engine_tests.py: 30 passed, 0 failed. registry_tests.py: 27 passed, 0 failed. hooks_test.py: 14/14 passed. choose_test.py: no page errors, 3/3.
- play.py 1180x820: 15 DropGame games played, no errors.
- audit.py and audit.py --max: ALL CLEAN (the known Shape Box phone-landscape item did not appear).
- ../lint_games.py: no problems.

Left over: none for the nine games. Old-style minis for games outside the nine remain in the `mini` object by design.
