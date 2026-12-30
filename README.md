# Noblecraft Atlas

[简体中文](README.zh-CN.md) / [Download ZIP](https://github.com/Noblecraft-R-D/Noblecraft-Atlas/releases/latest/download/Noblecraft-Atlas.zip) / [Download source](https://github.com/Noblecraft-R-D/Noblecraft-Atlas/archive/refs/heads/main.zip) / [Configuration](docs/configuration.md) / [Build the ZIP](#build-the-zip)

Noblecraft Atlas is the Dynmap front end we built for our Minecraft server. Noblecraft R&D maintains the project. The map interface is currently in Simplified Chinese.

Atlas reads world names, map views and marker sets directly from Dynmap. You can keep your existing markers and map tiles without rendering the worlds again.

## Installation

You need a running Dynmap server with at least one public HD map (`HDMapType`). Atlas doesn't support web login or display protected worlds and maps. Hosting the map tiles alone won't work.

1. Extract `Noblecraft-Atlas.zip` and copy the `atlas` folder into Dynmap’s web directory, usually `plugins/dynmap/web/`.
2. Append `atlas/index.html` to your map’s base URL. For example, if Dynmap is at `/maps/`, open `/maps/atlas/index.html`. Your existing map stays at its usual address.
3. To make Atlas the default, back up the original `index.html` outside the web directory. Replace it with the `index.html` from the **top level of the ZIP**. To switch back, restore the original file.

If you use a reverse proxy, serve `up/configuration`, `up/world/` and `tiles/` under the same base URL as the map. Opening the extracted HTML file directly from your computer won't load the map.

## Using the map

| Feature | How it works |
|---|---|
| Search | Press `/` or click the search box. Enter a place name, a player name or coordinates in X Z or X Y Z order, such as `100 -200` or `100 64 -200`. |
| Players (玩家) | Click a name in the player list to follow that player as they move. Drag the map or click **停止** to stop following. Atlas can't locate players in worlds without a public map. |
| Places (地点) | The places closest to the center of the map appear first. Click a place to read its description, copy its coordinates, share a link or add it to your favorites. Your browser stores your favorites and recently viewed places. |
| Nearby (附近) | A place’s details show up to six other places within 3,000 blocks in the same world, nearest first. Only named markers in sets visible by default qualify. Click **周边** to see them together or **近景** to zoom back in. |
| Layers (图层) | Open the layers menu on the right to toggle individual marker sets, place names and online players. |
| Take a tour (随便逛逛) | Atlas visits places in random order and stays at each for nine seconds by default. Click **停一下** to pause or **就看这里** to end the tour and open the current place’s details. |
| Chat (聊天) | If the server has web chat enabled, you can read in-game messages in the lower left. You can also send messages if the server allows guests to post without signing in. |

Right-click anywhere on the map to copy the coordinates or a link to that spot. Press `1` through `9` to switch worlds in the order they appear. Press `V` to cycle through the current world’s map views or `H` to hide and restore the controls.

## Configuration

Atlas uses your existing Dynmap marker sets without any changes to [atlas/config.js](atlas/config.js). By default, each set uses a pin icon and gets its color from its ID.

To put the `harbor` set first and give its places a train icon in the list, replace `groups: {},` with the following entry.

```js
groups: {
  harbor: { model: 'portal', color: '#478ec7', card: '#a9d9ff', order: 1 },
},
```

`color` sets the color of the cube on the map. `card` sets the background behind the list icon and the heading on the details panel. Change the set’s display name in Dynmap.

Flight routes, cross-world transit and world border effects are off by default. The [configuration guide](docs/configuration.md) covers these options and explains where to find marker set IDs. Visitors can read the entire configuration file. Keep passwords and keys out of it.

To upgrade, back up `atlas/config.js`, replace the `atlas` folder and copy your settings into the new configuration file. If Atlas is your default map, also replace the `index.html` in the web directory.

## Build the ZIP

You only need Git and Node.js 22 or later if you want to build the package yourself.

Clone the repository and stage any local changes with `git add`. The packaging script reads files from the Git index. Move any existing `dist` directory out of the way, then run these commands from the repository root.

```sh
npm test
npm run package
```

Zip the `atlas` folder and `index.html` inside `dist` together so both appear at the top level of the archive.

Noblecraft Atlas is available under the [MIT license](LICENSE). See [Third-party notices](THIRD_PARTY.md) for the licenses of the bundled fonts, icons and libraries.
