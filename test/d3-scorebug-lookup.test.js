const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const game = path.join(__dirname, '../retro-bowl-ultimate/game');
const source = fs.readFileSync(path.join(game, 'js/p04302ef5d95a888b621d74b3e7b4ca7bb11a07923de24ea434700fcf38e5310a.js'), 'utf8');
const parser = source.slice(source.indexOf('  function splitDelimited('), source.indexOf('  function mapGet('));
const loader = source.slice(source.indexOf('  const lookupLoaded ='), source.indexOf('  // School networks'));
const base = fs.readFileSync(path.join(game, 'html5game/v2/lookup.csv'), 'utf8');
const d3 = fs.readFileSync(path.join(game, 'html5game/v2/d3/lookup.csv'), 'utf8');

function harness(get) {
  const state = {rows: new Map(), matchup: 'old'};
  const warnings = [];
  const context = {
    state, ROOT: 'html5game/', fetch: get,
    str: value => String(value == null ? '' : value).trim(),
    log() {}, warn: (...args) => warnings.push(args), tick() {},
  };
  vm.createContext(context);
  vm.runInContext(`${parser}\n${loader}\nglobalThis.run = loadLookup;`, context);
  return {state, warnings, run: context.run};
}

test('scorebug loads D3 branding alongside existing division data', async () => {
  const h = harness(async url => ({ok: true, text: async () => url.includes('/d3/') ? d3 : base}));
  await h.run();
  assert.equal(h.state.rows.get('482').color, '000000');
  assert.equal(h.state.rows.get('482').logo, 'd3/placeholder.png');
  assert.ok(h.state.rows.has('32'));
  assert.ok(h.state.rows.has('299'));
  assert.equal(h.warnings.length, 0);
});

test('failed D3 loads preserve existing teams and retry without duplicates', async () => {
  let d3Attempts = 0;
  const h = harness(async url => {
    if (url.includes('/d3/') && ++d3Attempts === 1) return {ok: false, status: 503};
    return {ok: true, text: async () => url.includes('/d3/') ? d3 : base};
  });
  await h.run();
  assert.ok(h.state.rows.has('32'));
  assert.equal(h.state.rows.has('482'), false);
  assert.equal(h.warnings.length, 1);
  await h.run();
  assert.equal(h.state.rows.get('482').color, '000000');
  assert.equal(h.warnings.length, 1);
});

test('duplicate D3 identifiers cannot overwrite existing school branding', async () => {
  const invalid = 'uid\tname\tcolor\n482\tAugustana\t002F6C\n32\tCollision\tFFFFFF\n';
  const h = harness(async url => ({ok: true, text: async () => url.includes('/d3/') ? invalid : base}));
  await h.run();
  assert.equal(h.state.rows.has('482'), false);
  assert.notEqual(h.state.rows.get('32').name, 'Collision');
  assert.equal(h.warnings.length, 1);
});

test('scorebug accepts D3 logo paths without allowing traversal', () => {
  const code = source.slice(source.indexOf('  function logoCandidates('), source.indexOf('  const matchLogoCache'));
  const context = {str: value => String(value == null ? '' : value).trim()};
  vm.createContext(context);
  vm.runInContext(`${code}\nglobalThis.candidates = logoCandidates;`, context);
  for (const logo of ['D3-470.png', 'd3/belhaven.png', 'd2/school.png']) {
    assert.deepEqual(Array.from(context.candidates({logo})), [logo]);
  }
  for (const logo of ['d3/../other.png', '../other.png', 'd3/nested/other.png']) {
    assert.deepEqual(Array.from(context.candidates({logo})), []);
  }
});
