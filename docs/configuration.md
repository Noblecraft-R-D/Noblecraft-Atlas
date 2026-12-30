# 配置指南

所有选项都在 [atlas/config.js](../atlas/config.js)。下方的名称和 ID 均为虚构示例。请在现有对象中替换对应字段，保留其余字段，再刷新网页。

## 在哪里找 ID

以 Dynmap 的网页根目录为起点，在浏览器中打开以下路径。

| 路径 | 需要的值 |
| --- | --- |
| `up/configuration` | `worlds[].name` 是世界 ID，`maps[].name` 是视角 ID |
| `tiles/_markers_/marker_isles.json` | 把 `isles` 换成自己的世界 ID。`sets` 下的键是图层 ID，每层 `markers` 下的键是标记 ID |

例如，`sets.harbor.markers.pier` 对应的航线站点写作 `harbor/pier`。界面上显示的名称来自 `label`。更改标记的显示名称无需重新填写航线。

## 首页与图层

```js
title: '群岛地图',
brand: 'Isles',
start: { world: 'isles', map: 'east', zoom: 3 },
worlds: ['isles', 'caves'],
groups: {
  harbor: { model: 'portal', order: 1, rank: 1, word: 'PORT' },
  trails: { model: 'sight', order: 2, color: '#35885c', card: '#a8e6bf' },
},
```

- `title` 控制浏览器标签页标题，`brand` 控制面板和游览海报的署名。两者留空时沿用 Dynmap 的网页标题，缺少标题时显示 Atlas。
- `start` 设置默认视野。带位置的分享链接优先。`worlds` 只调整世界顺序，未列出的公开世界仍可访问。
- `groups` 的键使用图层 ID。`color` 是地图色，`card` 是卡片色，均使用六位十六进制颜色。`order` 小的排在前面，`rank` 小的优先显示地图标签，建议取 1 至 3。`word` 可改游览海报的背景字。
- `model` 控制列表图标与大幅插画。可选 `pin`、`town`、`sight`、`works`、`shop`、`castle`、`portal`、`spawn`。一个样式可供多个图层共用。
- `classic` 可填写旧版入口相对网页根目录的路径，例如 `classic/index.html`，留空时隐藏入口。

## 自动游览与地点说明

```js
tour: { groups: ['harbor', 'trails'], seconds: 10, zoom: { harbor: 5 } },
notes: {
  'isles/浮桥': { desc: '沿木栈道向东可到观景台。', link: '/guide/pier', tourZoom: 4 },
},
```

`tour.groups` 留空时使用所有默认可见的命名地点。`seconds` 为每站停留秒数。`zoom` 按图层调整缩放。地点说明使用「世界 ID/地点显示名称」作为键，同一世界的同名地点会共用说明。`tourZoom` 优先于图层缩放。

## 航线

将 [示例站点](../examples/stations.js) 中的对象作为 `flights` 的值。最简配置需要两个站点。

```js
flights: {
  world: 'isles', title: '空中巴士', fare: '',
  stations: ['harbor/pier', 'trails/beacon'],
},
```

第一个站点作为默认出发站。其他站也能作为出发站，站点之间可以往返。当前版本把同一世界里列出的站点视为互通，只展示路线和距离，不执行游戏内传送或扣费。票价文本留空时隐藏整行。站点应为有名称且默认可见的标记，重复和缺失的标记会跳过。第一站缺失或有效站点不足两个时，入口自动隐藏。

## 交通网与边界

```js
transit: {
  overworld: 'isles', nether: 'caves',
  lineSets: ['routes'], stationSets: ['stops'],
  portalIcon: 'portal', pairs: { '北码头站': '浮桥' },
  hub: { x: 0, z: 0 }, snap: 24, scale: 8,
},
limits: { isles: 5000 },
```

交通网读取 `nether` 指定世界中已有的命名折线和站点。线路与站点图层分别填入 `lineSets`、`stationSets`。`snap` 是站点到线路的最大吸附距离，单位为格。可选的 `hub` 指定换乘中心坐标，留空用 `null`。

带 `portalIcon` 图标或在 `pairs` 中指定的站点可关联另一个世界。出口坐标按 `scale` 换算，优先使用换算位置附近的同名或配对地点。`pairs` 两侧均填写显示名称。

`limits` 为每个世界独立设置正方形边界的半边长。示例表示 X、Z 范围均为 −5000 至 5000。它只控制网页边缘的渐隐和风纹，适用于以原点为中心的地图。省略世界 ID 即关闭该世界的效果。
