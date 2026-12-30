# Noblecraft Atlas

[Simplified Chinese](README.zh-CN.md) / [Download ZIP](https://github.com/Noblecraft-R-D/Noblecraft-Atlas/releases/latest/download/Noblecraft-Atlas.zip) / [Installation](#installation) / [Download source](https://github.com/Noblecraft-R-D/Noblecraft-Atlas/archive/refs/heads/main.zip) / [Configuration](docs/configuration.md) / [Build the ZIP](#build-the-zip)

Noblecraft Atlas is the Dynmap front end we built for our Minecraft server. It uses your existing worlds, map views, tiles and marker sets. You can try it without rendering the map again.

**[Open the live Noblecraft map ↗](http://sallos.cn:8123/)**

![Port Iris with its place card open and markers for the market, jetty and lighthouse](docs/images/places-en.jpg)

*The screenshots use a fictional world and player names, with avatars from [MCHeads](https://mc-heads.net/). The live map and current release use Simplified Chinese. The English labels are for this preview only.*

## Places

Click a cube on the map to read about a place, copy its coordinates, share a link or save it as a favorite. Your browser stores your favorites and recently viewed places.

The places list starts with the places closest to the center of the map. Once you open a place, **Nearby** measures distance from that place instead. It lists up to six other places within 3,000 blocks in the same world, nearest first. Only named markers in sets visible by default appear here.

Zoom out to see the nearby places together or switch back to the close-up view.

## Players

Open **Players** below the search box to see who’s online and which world each player is in. Click a name to follow that player as they move. Hover over their avatar on the map or click it to see their X, Y and Z coordinates. Drag the map or click **Stop** to stop following.

![Seven players are online. Atlas is following MiraTide at the jetty, with coordinates shown above the player’s avatar.](docs/images/players-85c91dde-en.jpg)

MiraTide is less than 40 blocks from the jetty, so the list shows just the world and place name. Farther away, Atlas adds a direction and distance. Fern_07, for example, is 195 blocks south of Highkeep. When there’s no named place within 1,500 blocks, Atlas shows X and Z coordinates, as it does for NovaKite.

Players in worlds without a public map may still appear in the list, but Atlas can’t show their location.

## Take a tour

Start a tour on the right side of the map. Atlas visits places in random order, spending nine seconds at each by default. You can pause, skip to the next stop or end the tour to open the current place’s details.

![A tour stop at Highkeep with a blue landmark poster beside the island castle](docs/images/tour-en.jpg)

You can [choose which marker sets to visit and adjust the zoom](docs/configuration.md#tours-and-place-descriptions) for individual stops. For example, show a whole town from above, then zoom in for a shop on one of its streets.

## Flight routes

Choose a departure point to see every destination you can reach from it. In this example, nine routes leave Port Iris. The number beside each destination is the straight-line horizontal distance in blocks.

![Flight routes from Port Iris in dark mode, with green routes to towns and orange routes to sights](docs/images/flights-en.jpg)

[Flight routes](docs/configuration.md#flight-routes) are off by default. Atlas displays routes and fares. Your server handles travel and payments in the game.

## Other controls

| Feature | How it works |
|---|---|
| Search | Press `/` or click the search box. Enter a place name, a player name or coordinates in X Z or X Y Z order, such as `100 -200` or `100 64 -200`. |
| Layers | Open the layers menu on the right to show or hide individual marker sets, place names and online players. |
| Chat | If the server has web chat enabled, you can read in-game messages in the lower left. You can also send messages if the server allows guests to post without signing in. |

Right-click anywhere on the map to copy the coordinates or a link to that spot. Press `1` through `9` to switch worlds in the order they appear. Press `V` to cycle through the current world’s map views or `H` to hide and restore the controls.

## Installation

You need a running Dynmap server with at least one public HD map (`HDMapType`). Atlas doesn't support web login or display protected worlds and maps. Hosting the map tiles alone won't work.

1. Extract `Noblecraft-Atlas.zip` and copy the `atlas` folder into Dynmap’s web directory, usually `plugins/dynmap/web/`.
2. Append `atlas/index.html` to your map’s base URL. For example, if Dynmap is at `/maps/`, open `/maps/atlas/index.html`. Your existing map stays at its usual address.
3. To make Atlas the default, back up the original `index.html` outside the web directory. Replace it with the `index.html` from the **top level of the ZIP**. To switch back, restore the original file.

If you use a reverse proxy, serve `up/configuration`, `up/world/` and `tiles/` under the same base URL as the map. Opening the extracted HTML file directly from your computer won't load the map.

## Configuration

Atlas uses your existing Dynmap marker sets without any changes to [atlas/config.js](atlas/config.js). By default, each set uses a pin icon and gets its color from its ID.

Port Iris in the first screenshot belongs to the `towns` marker set. To give that set a house icon in the list and a skyline on the place card, replace `groups: {},` with the following entry. Setting `order` to `1` puts towns first.

```js
groups: {
  towns: { model: 'town', color: '#56c980', card: '#9ee39a', order: 1 },
},
```

`color` sets the color of the cube on the map. `card` sets the background color for the list icon and the heading on the place card. Change the set’s display name in Dynmap.

Cross-world transit and world border effects are off by default. The [configuration guide](docs/configuration.md) covers these options and explains where to find marker set IDs. Visitors can read the entire configuration file. Keep passwords and keys out of it.

To upgrade, back up `atlas/config.js`, replace the `atlas` folder and copy your settings into the new configuration file. If Atlas is your default map, also replace the `index.html` in the web directory.

## Build the ZIP

You only need Git and Node.js 22 or later if you want to build the package yourself.

Clone the repository and stage any local changes with `git add`. The packaging script reads files from the Git index. Move any existing `dist` directory out of the way, then run these commands from the repository root.

```sh
npm test
npm run package
```

Zip the `atlas` folder and `index.html` inside `dist` together so both appear at the top level of the archive.

Noblecraft R&D maintains Noblecraft Atlas under the [MIT license](LICENSE). See [Third-party notices](THIRD_PARTY.md) for the licenses of the bundled fonts, icons and libraries.
