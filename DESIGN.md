# Aurora Sheet — design notes (skills applied)

Classification (game-studio): 2D desktop browser game, static offline files, keyboard+mouse.
Track chosen: plain Canvas 2D + DOM HUD, no engine. Reason: the whole game is one
top-down sheet with custom stone physics; Canvas gives exact control of ice texture,
brush trails and shadows with zero vendored weight and no network. PixiJS/Phaser would
add a minified library the dossier lists as vendored and buy nothing here; their
pitfall lists (await init, eventMode, BitmapText) therefore do not apply, but the
router discipline does: input, physics, AI, render, audio each own one file.

Measured metrics first (level-design), world 1280x720, sheet x 70..1210, y 110..610,
house centre (1015,360), rings 120/80/40/14, stone radius 17, hack x 170, far hog x 830,
back line x 1160:
- Ice friction deceleration 62 px/s^2 (aurora end 50). Draw weight to the button:
  v = sqrt(2*62*845) = 324 px/s. Power charge maps 190..540 px/s, so a draw sits at
  ~38% charge, a firm take-out at ~80%, peel at 100%.
- Curl lateral acceleration = spin * (2.6 + 8.8*(1 - v/540)) px/s^2, so the stone
  bends late as it slows, about 45-70 px over a draw. Sweeping multiplies friction
  by 0.86 and curl by 0.5: sweeping visibly straightens and lengthens the shot.
- Stone collision: equal mass, restitution 0.94 along the normal, positional split.
- AI error: angle sigma 0.35 deg, power sigma 1.8% (medium: beatable, not a pushover).

Pacing beats (level-design teach/develop/twist/test), 4 ends, 6 stones each per end:
1. Teach: hint chip walks aim -> charge -> sweep; standard ice.
2. Develop: standard ice, AI starts taking out shot stones.
3. Twist: aurora ice, friction 50 and curl x1.35, announced on the scoreboard.
4. Test: standard ice, final end, hammer decides.

Soft-lock checks: a stone that stops short of the far hog line is removed (hogged);
stones past the back line or off the sheet are removed; an end always ends after
12 stones; blank end keeps the hammer with the same team; scoring counts stones
inside the house closer than the opponent's best. Free-guard-zone is simplified:
guards may be taken out at any time (stated in the help drawer).

HUD budget (game-ui-frontend): one persistent glass cluster top-left (end, score,
hammer, stones left), one context chip top-centre, power/curl meter bottom-left only
while aiming, small buttons bottom-right. Centre and lower-centre stay clean;
long rules live in the help drawer. Liquid-glass panel: backdrop blur+saturate with
an SVG displacement edge, degrading to frosted glass where unsupported.

Visual seed (sprite-pipeline discipline): one approved style frame — deep teal boards,
pale pebbled ice, coral vs glacier stones, aurora sheen — every element drawn from
the same palette constants in config.js so nothing drifts.

## Original mechanic — Ice Memory (round 6, user: "原创想法不够")
Sweeping no longer just helps the sliding stone: it polishes a glowing lane
into the ice that PERSISTS for the rest of the end. Riding your own lane cuts
friction to 0.62x and gently steers the stone along the remembered direction;
crossing the opponent's lane roughs the ice (friction 1.3x). So early stones
lay roads, later stones ride or sabotage them — a setup/payoff layer no
standard curling game has, readable at a glance in screenshots (aurora ribbon
+ white chevrons, team-coloured). The AI lays its own lane when sweeping and
plans "memory-lane draws" along it at reduced weight. Tutorial chip and help
drawer teach it; lanes fade slowly (alpha -0.012/s) and clear each end.

## Art direction upgrade (round 6, user: "美术不够美")
Deep blue layered ice gradient, branching sub-surface cracks, diagonal aurora
reflection ribbons frozen into the sheet, house rings in deep navy / ivory /
burgundy with top-light arcs, warm arena light pools over hack and house,
cool vignette, tiered muted crowd stands, ad boards clear of the HUD, and
stronger liquid-glass HUD (14px blur, saturate 1.7, gradient tint).
