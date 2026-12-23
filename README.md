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

WASD or arrow keys move, Q interacts, F opens the map (Z/F/Q/Esc closes it), Esc leaves a minigame.

## Online play

- **Public website (GitHub Pages / any static host):** no server needed. Players see each other through a free public MQTT-over-WebSocket relay (HiveMQ / EMQX). Only position, outfit and your optional display name are sent. Note that this relay is public: anyone could read those messages, and the relay is a free third-party service, so it can be slow or go down. There is no chat.
- **Self-hosted:** `npm start` runs `server.js`, which relays players itself (used automatically on localhost; add `?relay=1` to the URL to use the public relay instead).
