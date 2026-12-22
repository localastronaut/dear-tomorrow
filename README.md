# Dear Tomorrow, — The House Manager Game

An unofficial fan game set at a community art house in Oceanside, CA. You play Ryder: keep eight artists supplied, collect studio money, prep the evening event, and gently remove seagulls.

Not affiliated with Dear Tomorrow or Un Mar de Colores. A few friends of the house appear as themselves (Ryder, Mario, Guigo, Brandon, Charlie and Truffles); everything they say is made up, and the other artists and visitors are fictional.

The neighborhood layout follows OpenStreetMap data for the blocks around the house (S Tremont St, the Transit Center, Coast Hwy, the tracks, the beach), with distances compressed. Map data © OpenStreetMap contributors. Some shops are real; the sillier ones are invented.

## Play locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Controls

- **WASD / arrows**: move and drive (phones get a joystick and buttons)
- **E**: interact
- **F**: get in or out of a car; **Space**: drift; **H**: honk; **X**: bail on a job
- **Q**: drink a coffee you're carrying
- **1–3**: pick a dialogue choice

## Hosting

Fully static (`index.html` + `game.js`, Three.js from a CDN), so it runs on GitHub Pages as-is: Settings → Pages → deploy from the `main` branch root.
