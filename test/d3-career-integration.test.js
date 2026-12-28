const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const awards = require('../retro-bowl-ultimate/game/js/p9214522e840647d7f87539c21d3e41134b5e75095a31305d46b8883a7eda7952.js');
const champions = require('../retro-bowl-ultimate/game/js/pb2cc4e274f9e776ffcb8be2fd1e409bd614cd81b8aab280b273b1916262e5008.js');
const senior = require('../retro-bowl-ultimate/game/js/p287d49c27d95468176c59e5f7cbfa19a00363b3b555ba6a046e6cd9e632d4eb4.js');

test('D3 coach receives a separate Coach of the Year award slot', () => {
  const result = awards.coachOfYear({
    teams: {
      459: { n: 'Buena Vista', tier: 4 },
      299: { n: 'D2 School', tier: 3 },
    },
    records: {
      459: { w: 9, l: 1, t: 0 },
      299: { w: 8, l: 2, t: 0 },
    },
    exp: { 459: 0.5, 299: 0.5 },
    ranks: { 459: 1, 299: 1 },
    minGames: 8,
  });

  assert.equal(result[4][0].uid, 459);
  assert.equal(result[4][0].tier, 4);
  assert.equal(result[3][0].uid, 299);
  assert.equal(result[3][0].tier, 3);
});

test('D3 national champion and history tier are recognized', () => {
  const decision = champions.decide([], [{
    cid: 4200,
    mid: '1.01',
    away: 459,
    home: 460,
    as: 17,
    hs: 14,
  }], [], true);

  assert.equal(decision[-4].w, 459);
  assert.equal(champions.historyTier('D3', 'win'), 4);
});

test('career division logic recognizes D3 as its own subdivision', () => {
  const modulePath = require.resolve('../retro-bowl-ultimate/game/js/p2237e5119b2afe26dd344ec8fa24a744014cf51acb6d894fdea15e86935169d6.js');
  const previousWindow = global.window;
  const previous = global.gml_Script_s_get_subdivision;
  const previousDefense = global.RBDefense;
  const cachedModule = require.cache[modulePath];
  global.window = global;
  global.RBDefense = {};
  global.gml_Script_s_get_subdivision = (_instance, _other, team) => team.tier;
  try {
    delete require.cache[modulePath];
    require(modulePath);
    assert.equal(global.RBC27Realism.division({}, { tier: 4 }), 4);
    assert.equal(global.RBC27Realism.division({}, { tier: 3 }), 3);
    assert.equal(global.RBC27Realism.division({}, { tier: 5 }), 0);
  } finally {
    if (cachedModule) require.cache[modulePath] = cachedModule;
    else delete require.cache[modulePath];
    delete global.RBC27Realism;
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
    if (previousDefense === undefined) delete global.RBDefense;
    else global.RBDefense = previousDefense;
    if (previous === undefined) delete global.gml_Script_s_get_subdivision;
    else global.gml_Script_s_get_subdivision = previous;
  }
});

test('career scholarship offers include all D3 schools below the D2 band', () => {
  const offersPath = require.resolve('../retro-bowl-ultimate/game/js/p1258a36d98942105fb6e96e08380269733a8bcb3ac74c51338a9788e6af792dc.js');
  const conferences = require('../retro-bowl-ultimate/game/js/pd9093cb6ff7752432e9d670a54b0e50b61d6c4382276b336b4e72f7a0f2d8f11.js');
  const globals = ['RBC27', 'RBC27Career', 'RBC27CareerOffers', 'RBC27Conferences',
    'ds_list_size', 'ds_list_find_value', 'gml_Script_s_get_team_offense_with_reputation_boost',
    'gml_Script_s_get_team_defense_with_reputation_boost'];
  const previous = Object.fromEntries(globals.map((key) => [key, global[key]]));
  const teamRows = fs.readFileSync(path.join(__dirname, '../retro-bowl-ultimate/game/html5game/v2/Teams_CO.txt'), 'utf8')
    .trimEnd().split(/\r?\n/).slice(1)
    .map((row) => row.split('\t'))
    .filter((fields) => Number(fields[0]) >= 459 && Number(fields[0]) <= 702);
  const teams = [
    { uid: 299, conference: 40 },
    ...teamRows.map((fields) => ({ uid: Number(fields[0]), conference: Number(fields[3]) })),
  ];

  global.RBC27 = { hook() {} };
  global.RBC27Career = { get: (team, key) => team[key], warn() {} };
  global.RBC27Conferences = conferences;
  global.ds_list_size = (list) => list.length;
  global.ds_list_find_value = (list, index) => list[index];
  global.gml_Script_s_get_team_offense_with_reputation_boost = () => 10;
  global.gml_Script_s_get_team_defense_with_reputation_boost = () => 10;

  try {
    delete require.cache[offersPath];
    require(offersPath);
    const stars = global.RBC27CareerOffers.programStars({
      gmlteamlist: teams,
      gmlmin_team_id: 0,
      gmlmax_team_id: 702,
    });
    const d3Stars = teamRows.map((fields) => stars[Number(fields[0])]);

    assert.equal(d3Stars.length, 244);
    assert.ok(d3Stars.every((value) => value >= 0.1 && value <= 0.49));
    assert.ok(stars[299] >= 0.5 && stars[299] <= 1.6);
  } finally {
    delete require.cache[offersPath];
    for (const key of globals) {
      if (previous[key] === undefined) delete global[key];
      else global[key] = previous[key];
    }
  }
});

test('high-school recruiting discovers D3 schools in a separate division tier', () => {
  assert.equal(senior.division({ uid: 459, level: 0 }), 0);
  assert.equal(senior.division({ uid: 300, level: 0 }), 1);
  assert.equal(senior.division({ uid: 40, level: 1 }), 2);
  assert.equal(senior.division({ uid: 32, level: 3 }), 3);

  const state = {
    pool: [
      { uid: 459, name: 'D3 school', stars: 0.3, level: 0, state: '' },
      { uid: 300, name: 'D2 school', stars: 1, level: 0, state: '' },
      { uid: 40, name: 'FCS school', stars: 2, level: 1, state: '' },
      { uid: 32, name: 'FBS school', stars: 3, level: 3, state: '' },
    ],
    rows: [],
    stars: 3,
    homeState: '',
  };
  let calls = 0;
  senior.discover(state, () => {
    calls += 1;
    if (calls === 1 || calls === 2 || calls === 4 || calls === 6 || calls === 8) return 0;
    return 1;
  });

  assert.ok(state.rows.some((row) => row.uid === 459));
});

test('high-school recruiting continues to discover FBS schools', () => {
  const state = {
    pool: [
      { uid: 459, name: 'D3 school', stars: 0.3, level: 0 },
      { uid: 300, name: 'D2 school', stars: 1, level: 0 },
      { uid: 40, name: 'FCS school', stars: 2, level: 1 },
      { uid: 32, name: 'FBS school', stars: 3, level: 3 },
    ],
    rows: [],
    stars: 5,
    homeState: '',
  };
  let calls = 0;
  senior.discover(state, () => ++calls === 1 ? 0 : 0.99);
  assert.ok(state.rows.some((row) => row.uid === 32));
});

test('transfer portal retains a D3 destination when higher-rated schools fill the list', () => {
  const offseasonPath = require.resolve('../retro-bowl-ultimate/game/js/pb572446f7c5bb19f6971f23c7c973f6dea11c9b1b3b21e056a77ad9fe69e7d61.js');
  const globals = ['RBC27', 'RBC27Career', 'RBC27CareerLife', 'RBC27CareerWeek',
    'RBC27CareerOffers', 'RBC27CareerOffseason'];
  const previous = Object.fromEntries(globals.map((key) => [key, global[key]]));
  const previousRandom = Math.random;
  global.RBC27 = {
    hook() {},
    modifiers: () => ({ add() {} }),
  };
  global.RBC27Career = { get: (obj, key) => obj[key], state: () => ({ seasons: [] }), warn() {} };
  global.RBC27CareerLife = {};
  global.RBC27CareerWeek = {};
  global.RBC27CareerOffers = {
    programStars: () => Object.fromEntries([
      [300, 1.5],
      ...Array.from({ length: 10 }, (_, index) => [100 + index, 3.2 + index / 100]),
      [459, 0.1],
      [460, 0.49],
    ]),
  };
  Math.random = () => 0;

  try {
    delete require.cache[offseasonPath];
    require(offseasonPath);
    const offers = global.RBC27CareerOffseason.portalOffers({
      gmlmyteam_id: 300,
    }, { skill: 5, speed: 5, strength: 5, stamina: 5 });

    assert.equal(offers.length, 8);
    assert.ok(offers.some((uid) => uid >= 459 && uid <= 702));

    Math.random = () => 0.999;
    const fallback = global.RBC27CareerOffseason.portalOffers({
      gmlmyteam_id: 300,
    }, { skill: 5, speed: 5, strength: 5, stamina: 5 });
    assert.deepEqual(fallback, [460]);
  } finally {
    Math.random = previousRandom;
    delete require.cache[offseasonPath];
    for (const key of globals) {
      if (previous[key] === undefined) delete global[key];
      else global[key] = previous[key];
    }
  }
});
