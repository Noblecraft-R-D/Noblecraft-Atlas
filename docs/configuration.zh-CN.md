# 卫星图配置

[English](configuration.md) / [返回首页](../README.zh-CN.md) / [配置文件](../atlas/config.js)

卫星图的配置文件为 `atlas/config.js`。以下各段均为该文件中的部分设置，修改相应的项目后刷新网页即可。配置文件的内容对访客公开，请勿在其中填写密码或密钥。

## 界面语言

将 `language: 'en'` 改为 `language: 'zh-CN'`，刷新网页后即可使用简体中文。旧版配置中若没有这一项，在 `export default {` 的下一行加上

```js
language: 'zh-CN',
```

这项设置对所有访客生效。留空、漏填或填入其他未支持的语言时，卫星图使用英文。世界、视角、图层及地点的名称仍以 Dynmap 中的设置为准。自行填写的地点介绍、航线名称及票价也会原样显示。

## 世界、图层和标记的 ID

在卫星图原网址后分别加上以下路径，即可查看 Dynmap 提供的世界和标记资料。

| 路径 | 内容 |
|---|---|
| `up/configuration` | `worlds` 中各世界的 `name` 为世界 ID，世界下 `maps` 中各地图的 `name` 为视角 ID。 |
| `tiles/_markers_/marker_isles.json` | 将 `isles` 换成世界 ID。`sets` 下各项的名称为图层 ID，各图层下 `markers` 中的键名为标记 ID。 |

譬如“浮桥”在文件中的位置为 `sets.harbor.markers.pier`，则图层 ID 为 `harbor`，标记 ID 为 `pier`。配置航线时填写 `harbor/pier`。在 Dynmap 中将“浮桥”改名后，只要这两个 ID 没有变动，航线的设置便无需更改。

## 标题及默认地图

```js
title: '群岛卫星图',
brand: 'Isles',
start: { world: 'isles', map: 'east', zoom: 3 },
worlds: ['isles', 'caves'],
classic: 'classic/index.html',
```

| 配置项 | 用途 |
|---|---|
| `title` | 浏览器标签页的标题。留空时使用 Dynmap 的网页标题，Dynmap 也未设置标题时显示 Atlas。 |
| `brand` | 地点列表上方和“随便逛逛”中显示的名称。留空时与网页标题相同。 |
| `start` | 打开卫星图时所在的世界、视角及缩放等级。通过地点链接打开卫星图时，以链接中的位置和视角为准。 |
| `worlds` | 各世界的排列次序。未列出的公开世界仍会显示在后面。 |
| `classic` | 旧版地图相对于 Dynmap 网页目录的路径。留空时不显示旧版地图的入口。 |

## 地点图标及颜色

```js
groups: {
  harbor: { model: 'portal', color: '#478ec7', card: '#a9d9ff', order: 1 },
  trails: { model: 'sight', order: 2, rank: 1, word: 'TRAILS' },
},
```

在 `groups` 下填写图层 ID。不同世界中 ID 相同的图层共用一套设置。

| `model` | 地点列表 | 地点介绍及“随便逛逛” |
|---|---|---|
| `pin` | 图钉 | 图钉（默认） |
| `town` | 房屋 | 楼群 |
| `sight` | 照片 | 照相机 |
| `works` | 闪电 | 齿轮 |
| `shop` | 购物车 | 礼盒 |
| `castle` | 旗帜 | 城堡 |
| `portal` | 列车 | 驶出隧道的列车 |
| `spawn` | 水晶 | 悬浮的水晶 |

`color` 和 `card` 分别为地图上的方块颜色和地点卡片的背景色，均填写六位十六进制色值。`word` 为“随便逛逛”中地点名称背后的文字。

`order` 决定图层在列表中的次序，数值小的排在前面。地图上多个地点的名称重叠时，优先显示 `rank` 较小的图层中的地点名称。`rank` 默认为 2。

## 随便逛逛及地点介绍

```js
tour: { groups: ['harbor', 'trails'], seconds: 10, zoom: { harbor: 5 } },
notes: {
  'isles/浮桥': { desc: '沿木栈道向东可到观景台。', link: '/guide/pier', tourZoom: 4 },
},
```

`tour.groups` 留空时，凡是默认显示的图层中有名称的地点，均可在“随便逛逛”中看到。上例只游览 `harbor` 和 `trails` 两个图层中的地点，每处停留 10 秒。

`notes` 下填写“世界 ID/地点名称”，同一世界中的同名地点共用这段介绍。`desc` 为介绍正文，`link` 为“查看介绍”所指向的网页。未填写 `desc` 时沿用 Dynmap 中的地点介绍。

`tour.zoom` 按图层设置缩放等级，`tourZoom` 则只对指定地点生效。上例中“浮桥”的缩放等级为 4，`harbor` 图层中其余地点为 5。手机竖屏等画面较小时，卫星图会适当缩小一级。

## 航线

```js
flights: {
  world: 'isles', title: '空中巴士', fare: '',
  stations: ['harbor/pier', 'trails/beacon'],
},
```

在 `world` 中填写世界 ID，在 `stations` 中按“图层 ID/标记 ID”填写该世界中的站点。第一站为默认出发站。各站之间均可往返，站名和坐标取自 Dynmap。多站的配置可参考[航线示例](../examples/stations.js)。

站点须有名称且所在图层默认显示。重复及无效的站点会被略过。第一站无效或有效站点不足两个时，卫星图不显示航线入口。

在该世界的“图层”中单击“空中巴士”，选择出发站，将鼠标移至目的地名称上即可查看相应的航线。目的地右侧的数字为两站间的水平直线距离，单位为格。`fare` 为单程票价的说明文字，留空时隐藏。卫星图只显示航线和票价，游戏内的传送及收费由服务器另行设置。

## 交通线路及对应站点

```js
transit: {
  overworld: 'isles', nether: 'caves',
  lineSets: ['routes'], stationSets: ['stops'],
  portalIcon: 'portal', pairs: { '北码头站': '浮桥' },
  hub: { x: 0, z: 0 }, snap: 24, scale: 8,
},
```

上例中，线路和站点均设在 `caves` 世界。将 Dynmap 中绘有线路的图层 ID 填入 `lineSets`，标有站点的图层 ID 填入 `stationSets`。每个站点归入距离最近的线路。与线路的水平距离超过 `snap` 的站点不计入该线路，默认距离为 24 格。`hub` 为换乘中心的 X、Z 坐标，无换乘中心时填 `null`。

使用 `portalIcon` 所指定图标的站点，默认按站名在 `overworld` 指定的世界中查找同名地点。两地名称不同或站点使用其他图标时，可在 `pairs` 中填写两地的名称。

譬如“北码头站”位于 `caves` 的 X 10、Z 20，`scale` 为 8，则在 `isles` 的 X 80、Z 160 附近查找“浮桥”。若有多个同名地点，取距换算位置最近的一处。只有距离小于 400 格时，两地的介绍页才会显示对应地点的链接。

## 世界边界

```js
limits: { isles: 5000 },
```

`limits` 适用于以 X 0、Z 0 为中心的正方形地图，填写中心至任意一边的距离。上例中 X、Z 的范围均为 −5,000 至 5,000 格。卫星图在边缘处逐渐淡出，并在边界外显示风纹。此项设置不改变游戏内的世界边界。未填写的世界不显示上述效果。
