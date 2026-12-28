const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const game = path.join(__dirname, '../retro-bowl-ultimate/game');
const engine = fs.readFileSync(path.join(game, 'js/p797e7dd6b3258113143cb5c05b855c3a5586fbffad568d4c4b0789d99ab3fc98.js'), 'utf8');
const source = engine.slice(engine.indexOf('function rb_uni_key_index('), engine.indexOf('function rb_uni_default_source(')) +
  engine.slice(engine.indexOf('function gml_Script_s_save_uniform_file2('), engine.indexOf('function gml_GlobalScript_s_load_uniform_file2('));

function nativeUniforms() {
  const files = new Map([['default.txt', fs.readFileSync(path.join(game, 'html5game/v2/uniforms_default_CO.txt'), 'utf8')]]);
  const main = { gmlmap_options: { saveslot: 1 } };
  const context = vm.createContext({
    file_exists: (name) => files.has(name),
    file_copy: (from, to) => files.set(to, files.get(from)),
    file_delete: (name) => files.delete(name),
    file_text_open_read: (name) => ({ lines: files.get(name).split('\n'), index: 0 }),
    file_text_eof: (file) => file.index >= file.lines.length || (file.index === file.lines.length - 1 && file.lines[file.index] === ''),
    file_text_read_string: (file) => file.lines[file.index],
    file_text_readln: (file) => file.index++,
    file_text_close: () => {},
    file_text_open_write: (name) => ({ name }),
    file_text_write_string: (file, text) => files.set(file.name, (files.get(file.name) || '') + text),
    gml_Script_s_split_string: (_inst, _other, text) => text.split('\t'),
    gml_Script_s_uniforms_default_file: () => 'default.txt',
    ds_map_find_value: (map, key) => map[key],
    YYASSET_REF: (id) => id,
    yyInst: (_inst, _other, value) => value === 0x62 ? main : value,
  });
  vm.runInContext(source, context);
  return { context, files, main };
}

test('native uniform saves keep teams, combinations and save slots independent', () => {
  const { context: game, files, main } = nativeUniforms();
  const teams = [32, 163, 299, 459];
  const original = Object.fromEntries(teams.map((uid) => [uid, game.rb_uni_find_team(null, null, 'default.txt', uid).values.join('\t')]));
  const uniform = {
    gmlname: 'Custom team', gmltla: 'CUS',
    gmlhex_helmet: '$112233', gmlhex_mask: '$223344', gmlhex_logo: '$334455',
    gmlhex_shirt: '$445566', gmlhex_sleeve: '$556677', gmlhex_pants: '$667788',
    gmlhex_stripe: '$778899', gmlhex_socks1: '$8899AA', gmlhex_socks2: '$99AABB',
    gmlroof: 0, gmlrainfall: 0, gmlsnowfall: 0, gmlhex_endzone: '$000000',
  };
  for (const [kit, color] of ['$010101', '$020202', '$030303', '$040404'].entries()) {
    uniform.gmlhex_helmet = color;
    game.gml_Script_s_save_uniform_file2(null, null, 459, uniform, kit);
  }
  const edited = game.rb_uni_find_team(null, null, 'uniforms_custom_1.txt', 459);
  for (const [kit, color] of ['$010101', '$020202', '$030303', '$040404'].entries()) {
    assert.equal(game.rb_uni_get(edited.keys, edited.values, `${game.rb_uni_prefix(kit)}_helmet`), color);
  }
  for (const uid of teams.slice(0, -1)) {
    assert.equal(game.rb_uni_find_team(null, null, 'uniforms_custom_1.txt', uid).values.join('\t'), original[uid]);
  }
  assert.equal(game.rb_uni_find_team(null, null, 'default.txt', 459).values.join('\t'), original[459]);
  main.gmlmap_options.saveslot = 2;
  game.gml_Script_s_save_uniform_file2(null, null, 32, uniform, 0);
  assert.equal(game.rb_uni_find_team(null, null, 'uniforms_custom_2.txt', 459).values.join('\t'), original[459]);
  assert.ok(files.has('uniforms_custom_1.txt'));
});
