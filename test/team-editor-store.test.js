const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { create, STORAGE_KEY } = require('../retro-bowl-ultimate/game/js/team-editor-store.js');

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
  };
}

function nativeRow(uid) {
  const file = path.join(__dirname, '../retro-bowl-ultimate/game/html5game/v2/uniforms_default_CO.txt');
  const lines = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);
  return {
    keys: lines[0].split('\t'),
    values: lines.find((line) => line.startsWith(`${uid}\t`)).split('\t'),
  };
}

test('customizations persist per team and kit without modifying original uniform rows', () => {
  const storage = memoryStorage();
  const editor = create(storage);
  const original = nativeRow(459);
  const before = original.values.slice();
  editor.save(459, { name: 'Test Team', tla: 'TT', home_helmet: '#123456', away_shirt: '$AABBCC' });
  editor.save(459, { alt1_pants: '#456789', alt2_helmet: '#FEDCBA' });
  editor.save(32, { home_helmet: '#010203' });
  const reloaded = create(storage);
  const edited = reloaded.apply(459, original);
  for (const [key, value] of Object.entries({
    name: 'Test Team', tla: 'TT', home_helmet: '$563412', away_shirt: '$CCBBAA',
    alt1_pants: '$896745', alt2_helmet: '$BADCFE',
  })) assert.equal(edited.values[edited.keys.indexOf(key)], value);
  assert.deepEqual(original.values, before);
  assert.equal(reloaded.get(32).home_helmet, '#010203');
  assert.deepEqual(reloaded.get(163), {});
  assert.throws(() => reloaded.apply(32, original), /does not match/);
  reloaded.reset(459);
  assert.deepEqual(reloaded.get(459), {});
  assert.equal(reloaded.get(32).home_helmet, '#010203');
});

test('invalid edits and damaged stored data are rejected without overwriting existing data', () => {
  const storage = memoryStorage();
  const editor = create(storage);
  editor.save(299, { home_shirt: '#123456' });
  const before = storage.getItem(STORAGE_KEY);
  assert.throws(() => editor.save(299, { away_shirt: 'not a color' }));
  assert.throws(() => editor.save(299, { name: 'Bad\tName' }));
  assert.throws(() => editor.save('299.0', { name: 'Invalid UID' }));
  assert.throws(() => editor.save(299, { unsupported: 'value' }));
  assert.equal(storage.getItem(STORAGE_KEY), before);
  storage.setItem(STORAGE_KEY, '{bad');
  assert.throws(() => editor.save(299, { name: 'No overwrite' }));
  assert.equal(storage.getItem(STORAGE_KEY), '{bad');
});

test('legacy alternate column names and missing columns are supported', () => {
  const editor = create(memoryStorage());
  editor.save(163, { alt1_helmet: '#123456', alt2_helmet: '#ABCDEF' });
  const row = { keys: ['uid', 'alt_helmet', 'rush_helmet'], values: ['163', '$000000', '$FFFFFF'] };
  assert.deepEqual(editor.apply(163, row).values, ['163', '$563412', '$EFCDAB']);
  const missing = editor.apply(163, { keys: ['uid'], values: ['163'] });
  assert.equal(missing.values[missing.keys.indexOf('alt1_helmet')], '$563412');
  assert.equal(missing.values[missing.keys.indexOf('alt2_helmet')], '$EFCDAB');
});

test('four independent RGB uniforms are converted to GameMaker color order', () => {
  const editor = create(memoryStorage());
  const colors = {
    home_helmet: '#FF0000', away_shirt: '#00FF00',
    alt1_pants: '#0000FF', alt2_stripe: '#123456',
  };
  editor.save(32, colors);
  const original = nativeRow(32);
  const originalKeys = original.keys.slice();
  const originalValues = original.values.slice();
  const applied = editor.apply(32, original);
  for (const [field, rgb] of Object.entries(colors)) {
    const nativeHex = applied.values[applied.keys.indexOf(field)];
    const nativeColor = parseInt(nativeHex.slice(1), 16);
    const displayed = '#' + [
      nativeColor & 0xff, (nativeColor >> 8) & 0xff, (nativeColor >> 16) & 0xff,
    ].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    assert.equal(displayed, rgb);
  }
  assert.deepEqual(original.keys, originalKeys);
  assert.deepEqual(original.values, originalValues);
});
