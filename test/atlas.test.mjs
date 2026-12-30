import test from 'node:test'
import assert from 'node:assert/strict'
import cfg from '../atlas/config.js'
import { group, orderOf, inTour } from '../atlas/js/layers.js'
import * as air from '../atlas/js/airports.js'
import { portalExits, pickTransit } from '../atlas/js/transit.js'

// Marker parsing does not require a DOM. Stub Leaflet's class declaration only.
globalThis.window = { L: { TileLayer: { extend: () => class {} } } }
const { readMarkers } = await import('../atlas/js/core.js')
delete globalThis.window

const point = (label, x) => ({ label, x, y: 70, z: 4, icon: 'default' })
const data = readMarkers('demo', { sets: {
  'builders.team': { label: '营造社', markers: { studio: point('工作室', 32), unnamed: point('', 42) } },
  piers: { label: '水运', markers: { pier: point('码头', 120) } },
  extra: { hide: true, markers: { e: point('未开放', 12) } },
}})
const [studio, unnamed, pier, hidden] = data.places

test('default settings need no world or layer IDs', () => {
  assert.deepEqual(cfg.worlds, [])
  assert.deepEqual(cfg.groups, {})
  assert.deepEqual(cfg.limits, {})
  assert.equal(cfg.transit.overworld, '')
  air.loadStations(data)
  assert.equal(air.origin, null)
  assert.deepEqual(air.stations, [])
  assert.equal(studio.id, 'demo/builders.team/studio')
  assert.equal(studio.group, '营造社')
  assert.equal(hidden.group, 'extra')
  assert.deepEqual(data.places.filter(inTour), [studio, pier])
  assert.equal(inTour(unnamed), false)
  assert.equal(group('unknown').model, 'pin')
  assert.equal(group('toString').model, 'pin')
})

test('style and tour overrides only affect the specified layers', t => {
  t.after(() => { cfg.groups = {}; cfg.tour.groups = [] })
  const before = group('piers')
  cfg.groups[studio.set] = { model: 'castle', color: '#123456', order: 1 }
  cfg.tour.groups = [studio.set, hidden.set]
  assert.deepEqual(data.places.filter(inTour), [studio])
  assert.equal(group(studio.set).color, '#123456')
  assert.equal(group(studio.set).model, 'castle')
  assert.ok(orderOf(studio.set) < orderOf('piers'))
  assert.deepEqual(group('piers'), before)
})

test('station names and categories come from markers and two stops work both ways', t => {
  const defaults = cfg.flights
  t.after(() => { cfg.flights = defaults; air.loadStations(data) })
  cfg.flights = { world: 'demo', stations: ['builders.team/studio', 'missing/x', 'piers/pier', 'piers/pier', 'extra/e'] }
  air.loadStations(data)
  assert.equal(air.stations.length, 2)
  assert.equal(air.origin.name, studio.label)
  const [outbound] = air.destinations(air.origin, pier.set)
  assert.equal(outbound.type, pier.group)
  assert.equal(outbound.dist, 88)
  assert.equal(air.destinations(outbound)[0].key, studio.id)
  assert.equal(air.stationOf(hidden), undefined)
  cfg.flights.stations.unshift('missing/start')
  air.loadStations(data)
  assert.equal(air.origin, null)
})

test('transit uses configured marker sets and coordinate scale', () => {
  const rail = { set: 'lines' }
  const picked = pickTransit({ ...data, lines: [rail, { set: 'other' }] }, { lineSets: ['lines'], stationSets: ['piers'] })
  assert.deepEqual(picked, { lines: [rail], stations: [pier] })
  const exits = portalExits([pier], [], { portalIcon: 'default', pairs: {}, scale: 3 })
  assert.deepEqual(exits.get(pier.id), { x: 360, y: 64, z: 12 })
})
