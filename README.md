# Mirelight — a mushroom swamp survival game

Survive the bog. Gather glowshrooms, reeds and wood by day; craft a lantern
to hold the night wisps back and a stilt hut the Mire Croc will not enter.
Eat glowshrooms to stay fed, keep your health up, and see how many days
you can last in the mire.

## How to play

- **WASD / arrow keys** — move
- **Click or E** — gather the nearest glowshroom, reed or hollow tree
- **F** — eat a glowshroom (+30 hunger, +6 health)
- **L** — craft a Mire Lantern (2 Reed + 1 Glowshroom): its light repels wisps
- **H** — build a Stilt Hut (4 Wood + 2 Reed): safe ground the croc will not enter
- **Space / click the croc** — shove the croc back
- **1–5** — select an inventory slot
- **R** — restart after the bog claims you

Daylight is for gathering. At night the wisps drift in and the croc hunts
faster; water slows you down, hunger drains quicker, and the shrooms glow.
Survive each night to score +100 and start a new day.

## Run it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No network requests, no build step.

Deterministic screenshot scenes: `index.html?shot=start`,
`?shot=play`, `?shot=night`, `?shot=build` — each stages one real frame of
the game played forward from a fixed seed.

Entry for the make.fun bounty "Make the best survival game":
https://make.fun/bounty/best-survival-game-20261130-2200
