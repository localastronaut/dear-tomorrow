# Dear Tomorrow, — The House Manager Game

An unofficial fan game set at a community art house in Oceanside, CA. You play Ryder: keep eight artists supplied, collect studio money, prep the evening event, and gently remove seagulls.

**[Play it in your browser](https://localastronaut.github.io/dear-tomorrow/)**

<img src="docs/demo.gif" width="700" alt="Dear Tomorrow being played: walking around the house and yard on day one">

Not affiliated with Dear Tomorrow or Un Mar de Colores. A few friends of the house appear as themselves (Ryder, Mario, Guigo, Brandon, Charlie and Truffles); everything they say is made up, and the other artists and visitors are fictional.

The neighborhood layout follows OpenStreetMap data for the blocks around the house (S Tremont St, the Transit Center, Coast Hwy, the tracks, the beach), with distances compressed. Map data © OpenStreetMap contributors. Some shops are real; the sillier ones are invented.

## Run it

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## What's in it

- A clock that runs 9 AM to 6 AM with sunsets, night and weather. The house closes at 9 PM; sleep in the garden hammock to end the day.
- Sarah in the garden (what you forgot, and an arrow to it) and Will in the corner (art market gossip).
- Brandon's beat maker: record sounds around town, build a loop, and it becomes the soundtrack and the chart for your live set.
- Five friend storylines (look for ❗), a house wish list to spend the fund on, and Guigo's film, cut from snapshots of your own game.
- The Big Party every fourth day, with several endings. Prep sets how good it can get.
- Share cards and `?beat=SCORE` challenge links for surfing. Everything is saved in the browser only.

## Controls

- **WASD / arrows**: move and drive (phones get a joystick and buttons)
- **E**: interact
- **F**: get in or out of a car; **Space**: drift; **H**: honk; **X**: bail on a job
- **Surfing**: **W/S** climb and drop, **A/D** speed up or stall for the barrel, **Space** for tricks (at the lip) and spins (in the air). "Just surf" on the start screen skips straight to the ocean.
- **D F J K** (or arrow keys, or tap the lanes): play a live set
- **M**: mute
- **Q**: drink a coffee you're carrying
- **1–3**: pick a dialogue choice

## Hosting

Fully static (`index.html` + `game.js`, Three.js from a CDN), so it runs on GitHub Pages as-is: Settings → Pages → deploy from the `main` branch root.

## License

[MIT](LICENSE). © 2026 Brandon Nelson. Download it, change it, ship your own version.

That covers the code. The real people and places in the game are not mine to license.
