const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const game = path.join(__dirname, '../retro-bowl-ultimate/game');
const rows = (name) => fs.readFileSync(path.join(game, 'html5game/v2', name), 'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map((line) => line.split('\t'));

test('D3 playoff seeding and round winners use the D2 bracket hooks', () => {
  const teams = rows('Teams_CO.txt')
    .filter((row) => Number(row[0]) >= 459 && Number(row[0]) <= 702)
    .map((row) => ({ gmluid: Number(row[0]), gmlcnf_id: Number(row[3]) }));
  const competitions = rows('Competitions_CO.txt');
  const byConference = new Map(teams.map((team) => [team.gmlcnf_id, team]));
  const pools = new Map();
  const master = { gmlweek: 16, gmlyear: 1, gmlschedule: [], gmlsubdiv_data: [] };
  master.gmlsubdiv_data[4] = { gmlrankings: teams };
  const root = {
    global: { gmlg_m: -100 },
    yyInst: (_inst, _other, ref) => ref === -100 ? master : ref,
    ds_map_find_value: (map, key) => map[key],
    ds_list_size: (list) => list.length,
    ds_list_find_value: (list, index) => list[index],
    gml_Script_s_subdivision_update_rankings: () => {},
    gml_Script_s_get_competition_winner: (_inst, _other, id) => byConference.get(id - 200),
    gml_Script_s_get_competition: (_inst, _other, id) => {
      if (!pools.has(id)) pools.set(id, {});
      return pools.get(id);
    },
    gml_Script_s_get_competition_pool: () => 'native pool',
    gml_Script_s_get_pool_position: () => 'native seed',
    gml_Script_s_get_team_from_tag: () => 'native winner',
  };
  const context = vm.createContext({ window: root, console });
  vm.runInContext(fs.readFileSync(path.join(game, 'js/p4c5e7675ec91db5460ff122d3f949ee082728f96ba3dbb334125a8e361d731bb.js'), 'utf8'), context);

  const winners = [];
  for (const region of root.RBC27D2PlayoffDiagnostics.d3Regions) {
    const config = competitions.find((row) => Number(row[0]) === region.id)[16];
    const pool = root.gml_Script_s_get_competition_pool(null, null, config);
    assert.equal(pool.length, 8, `region ${region.id} must seed eight teams`);
    assert.equal(new Set(pool.map((team) => team.gmluid)).size, 8);
    for (const cid of region.aq) {
      assert.ok(pool.some((team) => team.gmluid === byConference.get(cid).gmluid));
    }
    if (region.id === 4204) {
      assert.ok(!pool.some((team) => team.gmlcnf_id === 86), 'independents do not receive an automatic berth');
      const independent = teams.find((team) => team.gmlcnf_id === 86);
      const rankedFirst = [independent, ...teams.filter((team) => team !== independent)];
      const selected = root.RBC27D2PlayoffDiagnostics.selectRegion(rankedFirst, region, null, null, [], 4);
      assert.ok(selected.some((team) => team.gmluid === independent.gmluid), 'independents can qualify at large');
    }
    assert.equal(root.gml_Script_s_get_pool_position(null, null, 1, { cid: region.id }), pool[0].gmluid);
    winners.push(pool[0]);
    master.gmlschedule.push({ cid: region.id, mid: '1.01', away_team: pool[1].gmluid,
      home_team: pool[0].gmluid, away_score: 7, home_score: 14 });
  }
  assert.ok(!root.RBC27D2PlayoffDiagnostics.d3Regions[3].aq.includes(86));
  master.gmlweek = 20;
  const finalConfig = competitions.find((row) => row[0] === '4200')[16];
  const finalists = root.gml_Script_s_get_competition_pool(null, null, finalConfig);
  assert.deepEqual(Array.from(finalists, (team) => team.gmluid), winners.map((team) => team.gmluid));

  master.gmlschedule.push({ cid: 4201, mid: '3.01', away_team: 459, home_team: 460, away_score: 7, home_score: 14 });
  master.gmlschedule.push({ cid: 4202, mid: '3.01', away_team: 461, home_team: 462, away_score: 21, home_score: 14 });
  assert.equal(root.gml_Script_s_get_team_from_tag(null, null, 'tm:m_win:3.01', null, 1, { cid: 4201 }), 460);
  assert.equal(root.gml_Script_s_get_team_from_tag(null, null, 'tm:m_win:3.01', null, 1, { cid: 4202 }), 461);
  assert.equal(root.gml_Script_s_get_team_from_tag(null, null, 'tm:m_win:3.01', null, 1, { cid: 4000 }), 'native winner');
});
