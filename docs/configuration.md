# Configuring Noblecraft Atlas

[Simplified Chinese](configuration.zh-CN.md) / [Back to the README](../README.md) / [Configuration file](../atlas/config.js)

Edit [atlas/config.js](../atlas/config.js) and refresh the map. Each example shows a section of the file. Replace only the corresponding settings. Visitors can read the full file, so keep passwords and keys out of it.

## Interface language

Atlas defaults to English. To switch to Simplified Chinese, change `language: 'en'` to `language: 'zh-CN'` and refresh the map. If your configuration predates this setting, add the following line just below `export default {`.

```js
language: 'zh-CN',
```

This setting applies to all visitors. An empty, missing or unsupported value falls back to English. World, map, marker set and place names come directly from Dynmap. Atlas also keeps your place descriptions, route titles and fares as written.

## Finding world, marker set and marker IDs

Open the following paths relative to your Dynmap base URL.

| Path | Where to look |
|---|---|
| `up/configuration` | In `worlds`, each world’s `name` is its ID. Within that world’s `maps` array, each map’s `name` is the view ID. |
| `tiles/_markers_/marker_isles.json` | Replace `isles` with your world ID. The keys under `sets` are marker set IDs. The keys under each set’s `markers` are marker IDs. |

For example, a pier listed under `sets.harbor.markers.pier` has the set ID `harbor` and the marker ID `pier`. Use `harbor/pier` in the list of flight stops. You can rename the pier in Dynmap without updating that list as long as both IDs stay the same.

## Page title and default map

```js
title: 'Isles Map',
brand: 'Isles',
start: { world: 'isles', map: 'east', zoom: 3 },
worlds: ['isles', 'caves'],
classic: 'classic/index.html',
```

| Setting | What it controls |
|---|---|
| `title` | The browser tab title. Leave it blank to use Dynmap’s page title. If both are blank, the tab reads Atlas. |
| `brand` | The name above the place list and on tour posters. Defaults to the page title. |
| `start` | The world, view and zoom level when the map opens. A shared place link takes you to the position and view saved in the link. |
| `worlds` | The order of the world tabs. Any other public worlds appear after the ones you list. |
| `classic` | The path to your previous map relative to Dynmap’s web directory. Leave this blank to hide the link. |

## Place icons and colors

```js
groups: {
  harbor: { model: 'portal', color: '#478ec7', card: '#a9d9ff', order: 1 },
  trails: { model: 'sight', order: 2, rank: 1, word: 'TRAILS' },
},
```

Use marker set IDs as keys in `groups`. Sets with the same ID share these settings across worlds.

| `model` | List icon | Illustration on place cards and tour posters |
|---|---|---|
| `pin` | Map pin | Map pin (default) |
| `town` | House | City skyline |
| `sight` | Photo | Camera |
| `works` | Lightning bolt | Gear |
| `shop` | Shopping cart | Gift box |
| `castle` | Flag | Castle |
| `portal` | Train | Train emerging from a tunnel |
| `spawn` | Crystal | Floating crystal |

Use six-digit hex colors for `color` (the cube on the map) and `card` (the place card background). `word` sets the lettering behind the place name on tour posters.

Lower `order` values put a set closer to the top of the list. When labels overlap on the map, lower `rank` values give a set’s labels higher priority. The default rank is 2.

## Tours and place descriptions

```js
tour: { groups: ['harbor', 'trails'], seconds: 10, zoom: { harbor: 5 } },
notes: {
  'isles/Pier': { desc: 'Follow the boardwalk east to the lookout.', link: '/guide/pier', tourZoom: 4 },
},
```

Leave `tour.groups` empty to include every named place in a set that's visible by default. This example limits the tour to the `harbor` and `trails` sets and gives visitors ten seconds at each stop.

Use `world ID/place name` as the key in `notes`. Places with the same name in the same world share a description. Set `desc` to supply your own text or leave it blank to keep Dynmap’s description. `link` adds a link to a page with more information.

`tour.zoom` sets the zoom level for a whole marker set. A place’s `tourZoom` overrides that setting. Here, the tour shows the Pier at zoom level 4 and other places in `harbor` at level 5. Atlas may zoom out one level on smaller screens, including phones in portrait orientation.

## Flight routes

```js
flights: {
  world: 'isles', title: 'Air Shuttle', fare: '',
  stations: ['harbor/pier', 'trails/beacon'],
},
```

Set `world` to the world ID and list each stop in `stations` as `set ID/marker ID`. The first stop is the default departure point. Every stop has a direct route to every other stop. Atlas gets stop names and coordinates from Dynmap. See the [sample network](../examples/stations.js) for a longer list.

Stops need a name and must belong to a set that's visible by default. Atlas skips duplicates and invalid entries. It hides the flight menu if the first stop is invalid or fewer than two valid stops remain.

Open the layers menu in that world, choose **Air Shuttle**, select a departure point and hover over a destination to preview the route. The number beside each destination is the straight-line horizontal distance in blocks. Leave `fare` blank to hide the one-way fare. Atlas displays routes and fares only. Your server handles travel and payments in the game.

## Transit lines and linked stops

```js
transit: {
  overworld: 'isles', nether: 'caves',
  lineSets: ['routes'], stationSets: ['stops'],
  portalIcon: 'portal', pairs: { 'North Dock Station': 'Pier' },
  hub: { x: 0, z: 0 }, snap: 24, scale: 8,
},
```

In this example, the lines and stops are both in `caves`. Add the IDs of the Dynmap sets containing your route lines to `lineSets` and those containing your station markers to `stationSets`. Atlas assigns each stop to the nearest line within a horizontal distance of `snap` blocks (24 by default). Set `hub` to the X and Z coordinates of the interchange or leave it as `null` if there isn't one.

For stops that use the `portalIcon` icon, Atlas looks for a place with the same name in the world specified by `overworld`. If the names differ or the stop uses another icon, enter both names in `pairs`.

For example, North Dock Station is at X 10, Z 20 in `caves`. With `scale` set to 8, Atlas looks for a place called Pier near X 80, Z 160 in `isles`. If several places share the name, Atlas picks the closest one. The two places link to each other only if the match is less than 400 blocks from the projected position.

## World borders

```js
limits: { isles: 5000 },
```

Use `limits` for square maps centered on X 0, Z 0. Enter the distance from the center to one edge. Here, both X and Z run from −5,000 to 5,000. The map fades at the edges, with animated wind trails beyond them. This has no effect on the in-game world border. Omit a world to leave its edges unchanged.
