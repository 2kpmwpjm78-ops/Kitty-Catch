# Kitty Catch

A cartoon cat-and-mouse chase game for kids, made by Stephan and family with Claude.
Steer the kitty around five rooms and catch the sneaky mouse before time runs out.

The whole game is one file, `index.html`: plain HTML, CSS and JavaScript drawn on a
`<canvas>`. There's no build step and nothing to install.

## Play it locally

Open `index.html` in a browser. To serve it the way a web host would:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Controls

| Action | Computer | Tablet / phone |
| --- | --- | --- |
| Move | Move the mouse pointer, or arrow keys | Drag a finger on the rug |
| Pounce | Click, or Space | **Pounce!** button |
| Sneak | Hold Shift | Hold the **Sneak** button |

## What's in the game

- **5 levels:** Cozy Rug, Kitchen, Garden, Attic (lights out) and Moon Base (lights out),
  each with its own furniture and a 1-minute timer. Beat all 5 and keep going for harder
  rounds with bigger points.
- **Pounce** (3x points, with i-frames) and **sneak** (the mouse naps, but freeze when it peeks).
- **Kitchen table:** pounce up onto it; catches from the table are worth double.
- **The witch** throws yarn (distracts the kitty; swat it mid-pounce to stun the mouse for
  double points) and **magic potions**: purple makes the mouse slow-motion, blue turns the kitty invisible
  (just an outline, and the mouse can't see her), rainbow gives super speed to whoever
  grabs it, pink puts the mouse to sleep, blue-gray
  blindfolds the mouse, and rare gold does all of it at once.
- **Power-ups on the floor:** cheese (the mouse wants it), fish bowls (speed for whoever grabs
  it) and stamina apples (kitty speeds up *and* the mouse slows down).
- **Dress-up closet:** fur color, pattern, outfit (dresses and suits) and accessories.
- **Top 5 leaderboard** on the title screen and at the end of each round.

## Where things are saved

| What | Where |
| --- | --- |
| Leaderboard, best score | This browser's `localStorage` |
| Kitty's look, player name | This browser's `localStorage` |

When the game runs as a Claude artifact, the leaderboard is shared through the artifact's
database instead (`window.claude.use('db')`). On any other host that isn't available, so the
game falls back to a leaderboard per device. A shared leaderboard on a regular web host would
need a small backend (for example a Cloudflare Worker with KV or D1, or Supabase).

## Project layout

```
index.html   the whole game
README.md    this file
```
