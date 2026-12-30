// 直接使用默认值即可。这里的内容会公开给浏览器，请勿填写密码或密钥。
export default {
  // 留空时使用 Dynmap 的网页标题、默认世界、视角与缩放。
  title: '',
  brand: '',
  start: { world: '', map: '', zoom: null },

  // 留空时沿用服务器顺序。仅列需要优先显示的世界 ID。
  worlds: [],

  // 以 Dynmap 的图层 ID 为键。可选项见 README。未指定的图层会自动分配颜色。
  groups: {},
  notes: {},

  // groups 留空时从默认可见的命名地点中抽取。zoom 可按图层设置缩放。
  tour: { groups: [], seconds: 9, zoom: {} },

  // 以下扩展默认关闭。需要时再填写世界 ID、标记 ID 或边界半径。
  flights: { world: '', title: '航线', fare: '', stations: [] },
  transit: {
    overworld: '', nether: '', lineSets: [], stationSets: [],
    portalIcon: 'portal', pairs: {}, hub: null, snap: 24, scale: 8,
  },
  limits: {},
  // 旧地图的可选相对路径，从 Dynmap 网页根目录算起。
  classic: '',
}
