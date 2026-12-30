// This file is public. Never put passwords or API keys here.
export default {
  // Interface language: 'en' (English) or 'zh-CN' (Simplified Chinese).
  language: 'en',

  // Leave blank to use Dynmap's title, default world, map and zoom.
  title: '',
  brand: '',
  start: { world: '', map: '', zoom: null },

  // List only the world IDs you want first. Others keep their Dynmap order.
  worlds: [],

  // Use Dynmap marker set IDs as keys. Unlisted sets get automatic colors.
  groups: {},
  notes: {},

  // By default the tour visits named places in all initially visible sets.
  tour: { groups: [], seconds: 9, zoom: {} },

  // Optional features. An empty flight title uses the interface language.
  flights: { world: '', title: '', fare: '', stations: [] },
  transit: {
    overworld: '', nether: '', lineSets: [], stationSets: [],
    portalIcon: 'portal', pairs: {}, hub: null, snap: 24, scale: 8,
  },
  limits: {},
  // Optional path to the previous map, relative to the Dynmap web root.
  classic: '',
}
