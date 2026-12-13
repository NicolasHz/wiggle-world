import re
p='planning/educator.md'
s=open(p).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1, a[:60]
    s=s.replace(a,b,n)

rep("- Recommendation: 32 games become 26 (8 reused, 12 reworked, 6 new), with 16 built properly first.",
    "- Recommendation: 32 games become 35 (8 reused, 13 reworked, 14 new) so that every Bimi Boo mechanic the owner photographed has an original equivalent; 16 are built properly first.")
rep("| **MERGE** into Who Eats What (the monster can be the reward animation) |",
    "| **FIX.** Becomes What Do I Want? (game 27): the reference app uses this thought-bubble mechanic, so keep it, but with own art, drag-to-give, and levels that get harder than identical match |")
rep("Now the bubble shows the cow and the child taps the same cow | **CUT** |",
    "Now the bubble shows the cow and the child taps the same cow | **MERGE** into What Do I Want? (same mechanic) |")
rep("**Totals:** KEEP 7, FIX 13, MERGE 6, CUT 6. Twenty games survive in some form.",
    "**Totals:** KEEP 7, FIX 14, MERGE 6, CUT 5. Twenty-one games survive in some form.")
rep("## 3. The new game list (26 games)",
    "## 3. The new game list (35 games: 1 to 26 here, 27 to 35 specified in section 6)")
rep("L4 4 holes, and all pieces are the same colour, so colour gives no clue.",
    "L4 4 holes, and all pieces are the same colour, so colour gives no clue. L5 (towards 3) gem shapes: add diamond, then pentagon or hexagon, 3 pieces offered at a time from a board of 5 holes.")
rep("**17. Yummy!** REWORK (Who Eats What + Hungry Monster)","**17. Yummy!** REWORK (Who Eats What)")
rep("- Levels: L1 2 pieces (left, right). L2 3 vertical strips. L3 4 pieces (2 by 2). L4 4 pieces, the faint picture is gone (frame only). L5 6 pieces (3 by 2) with the faint picture back.",
    "- Levels: L1 2 pieces (left, right). L2 3 horizontal strips of one standing Critter (head, body, legs) onto a faint copy. L3 4 pieces (2 by 2). L4 4 pieces scattered around a dark silhouette of a single object (no faint picture). L5 two Critters side by side, 6 strips in one tray (head, body, legs of each). L6 (wait until 3) the 4 tiles are already in place but one, then two, are turned; tap a tile to turn it upright.")
rep("**Summary of the 26:** REUSE 8 (1, 2, 3, 4, 6, 8, 11, 24). REWORK 12 (5, 7, 9, 12, 14, 15, 17, 18, 20, 22, 23, 26). NEW 6 (10, 13, 16, 19, 21, 25).",
    "**Summary of the 35:** REUSE 8 (1, 2, 3, 4, 6, 8, 11, 24). REWORK 13 (5, 7, 9, 12, 14, 15, 17, 18, 20, 22, 23, 26, 27). NEW 14 (10, 13, 16, 19, 21, 25, 28 to 35). Games 27 to 35 were added after the owner's second batch of screenshots and are specified in section 6.")
rep("**Deliberately left out for this age:** memory flip-cards, mazes, path tracing, patterns (ABAB), letters, numerals, emotions naming, counting past 3. All are 3+ and can come in a later \"for 3 to 4\" pack.",
    "**Deliberately left out for this age:** memory flip-cards, branching mazes, patterns (ABAB), letters, numerals as the only cue, emotions naming, counting past 3. All are 3+. A single-path \"maze\" and a numeral shown beside dots are included in simplified form (games 34 and 28) because the reference app has them and the child already plays them.")
rep("- No text and no numerals anywhere a child can see: no game titles, no labels, no counters. Dots or filled spots instead of digits. Text is allowed only inside the parent gear panel.",
    "- No text anywhere a child can see: no game titles, no labels, no counters. Quantities are shown as dots or empty spots. One exception: at the top level of the counting games (Snack Time, Egg Nests) a numeral 1, 2 or 3 may sit beside its dots as exposure. A numeral never appears alone and is never needed to solve a round. Text is allowed only inside the parent gear panel.\n- No chrome in a game except the home button: no title, no level stars, no progress dots. The current `DropGame` shows three level stars top-right; remove them. (The reference screens have exactly one button.)")
rep("- Text, numerals, spoken voice.","- Text, numerals as the only cue, spoken voice.")
rep("- Home map: one island per game, picture only, easiest games at the left. No locks.",
    "- Home map: one island per game, picture only, easiest games at the left. No locks. Each island picture is a miniature of the game's own scene (its character and props), not an abstract icon, so the child recognises the game from the island.")

# map order
i=s.index("### Map order"); j=s.index("### First release")
order=["Pop!","Peekaboo","Farm Hello","What Do I Want?","Shape Box","Color Train","Music Bars","Yummy!","Big and Little","Sticker Garden","Bath Time","Shape Shelf","Shadow Match","Door Keys","Finger Paint","Snack Time","Tidy Up","Picture Puzzle","Build It","Dress Up","Paint It","Bear Family","Rainbow Laundry","Egg Nests","Sock Pairs","Grow a Flower","Picnic for Two","Find It","Funny Face","Find My Twin","Birthday Cake","Pack the Bag","Bedtime","Home Path","Fix the Bridge"]
assert len(order)==35 and len(set(order))==35
s=s[:i]+"### Map order (left to right; easiest and most rewarding first)\n\nToys, sorting games and story games are interleaved so that a child scrolling right meets gradually harder ideas. The last two are the \"towards 3\" games.\n\n"+"\n".join(f"{k+1}. {n}" for k,n in enumerate(order))+"\n\n"+s[j:]

rep("Four existing toys that need almost no work, plus twelve games built to the full standard (own art, 4 to 5 levels, saved mastery, demo hand, no text). Between them they cover every skill group and seven of the eight reference mechanics.",
    "Three existing toys that need almost no work, plus thirteen games built to the full standard (own art, 4 to 5 levels, saved mastery, demo hand, no text). Between them they cover every skill group and 14 of the 26 catalogued reference mechanics (section 6). Peekaboo still works and stays on the map; it is simply not part of the rebuild.")
rep("| Cause and effect | Peekaboo | REUSE | Works today |",
    "| Matching | What Do I Want? | REWORK | Thought-bubble match from the reference; cheapest to build because the tap-to-choose template exists |")
rep("**Second release (10):** Farm Hello, Bath Time, Bear Family, Rainbow Laundry, Sock Pairs, Grow a Flower, Funny Face, Birthday Cake, Pack the Bag, Bedtime.",
    "**Second release (11):** Egg Nests, Door Keys, Paint It, Sticker Garden, Pack the Bag, Rainbow Laundry, Sock Pairs, Bear Family, Bath Time, Farm Hello, plus Peekaboo's small fix. The first five are reference mechanics and go first.\n\n**Third release (8):** Find It, Find My Twin, Funny Face, Birthday Cake, Grow a Flower's fix, Bedtime, and the two \"towards 3\" games, Home Path and Fix the Bridge.")

sec6 = open('planning/tools/sec6.md').read()
k=s.index("## Sources")
s=s[:k]+sec6+"\n---\n\n"+s[k:]
open(p,'w').write(s)
