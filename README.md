# Idle Explorers: Open World

An idle explorer game for the browser: earn AFK points (even with the tab closed), explore a plaza hub with paths to an arcade, stadium, forest and beach, play minigames, and customize your blob. Other players appear while they're online.

## Run it

```
npm install
npm start
```

Then open http://localhost:3000. The server (`server.js`) serves the game and relays player positions over WebSocket; nothing is stored server-side. Progress is saved in each player's browser.

Opening `index.html` directly works too, in single-player mode.

## Controls

WASD or arrow keys move, Q interacts, M opens the map (Z/M/Q/Esc closes it), Esc leaves a minigame.
