const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const teamsPath = path.join(
  __dirname,
  '../retro-bowl-ultimate/game/html5game/v2/Teams_CO.txt'
);

test('D3 team rows keep GameMaker native columns aligned', () => {
  const rows = fs.readFileSync(teamsPath, 'utf8').trimEnd().split(/\r?\n/).slice(1);
  const d3Rows = rows
    .map((row) => row.split('\t'))
    .filter((fields) => Number(fields[0]) >= 459 && Number(fields[0]) <= 702);

  assert.equal(d3Rows.length, 244);
  assert.deepEqual(
    d3Rows.map((fields) => Number(fields[0])),
    Array.from({ length: 244 }, (_, index) => 459 + index)
  );
  for (const fields of d3Rows) {
    assert.equal(fields.length, 25, `team ${fields[0]} must have 25 columns`);
    assert.match(fields[6], /^\d+$/, `team ${fields[0]} starting flag must be numeric`);
    for (const color of fields.slice(7, 11)) {
      assert.match(color, /^\$[0-9a-f]{6}$/i, `team ${fields[0]} has an invalid uniform color`);
    }
    assert.equal(fields[20], '-1', `team ${fields[0]} must not have a bogus rival`);
    assert.equal(fields[21], '0', `team ${fields[0]} must have a valid academics default`);
    assert.equal(fields[24], 'y:1:0000', `team ${fields[0]} must keep its metadata column`);
  }
});

test('D3 placeholder uniforms are present in the native and preview tables', () => {
  const nativePath = path.join(__dirname, '../retro-bowl-ultimate/game/html5game/v2/uniforms_default_CO.txt');
  const previewPath = path.join(__dirname, '../retro-bowl-ultimate/game/html5game/v2/d3/uniforms_default_CO.txt');
  const parse = (file) => {
    const [header, ...rows] = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/).map((row) => row.split('\t'));
    return new Map(rows.map((row) => [Number(row[0]), Object.fromEntries(header.map((key, index) => [key, row[index]]))]));
  };
  const native = parse(nativePath);
  const preview = parse(previewPath);
  for (let uid = 459; uid <= 702; uid++) {
    assert.ok(native.has(uid) && preview.has(uid), `missing uniforms for ${uid}`);
    if (uid >= 682 && uid <= 689) continue;
    for (const prefix of ['home', 'away', 'alt1', 'alt2']) {
      for (const part of ['helmet', 'mask', 'logo', 'shirt', 'sleeve', 'pants', 'stripe', 'socks1', 'socks2']) {
        assert.match(native.get(uid)[`${prefix}_${part}`], /^\$(000000|FFFFFF)$/);
        assert.equal(preview.get(uid)[`${prefix}_${part}`], native.get(uid)[`${prefix}_${part}`]);
      }
    }
  }
});

test('each D3 conference has a native standings competition', () => {
  const base = path.dirname(teamsPath);
  const readRows = (file) => fs.readFileSync(path.join(base, file), 'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map((row) => row.split('\t'));
  const competitions = readRows('Competitions_CO.txt');
  const conferences = readRows('Conferences_CO.txt')
    .filter((row) => Number(row[0]) >= 57 && Number(row[0]) <= 86);
  assert.equal(conferences.length, 30);
  for (const conference of conferences) {
    const standings = competitions.filter((row) =>
      row[2] === conference[0] && row[3] === '0' && row[4] === '1' && row[5] === 'tb');
    assert.equal(standings.length, 1, `conference ${conference[0]} needs one standings table`);
    assert.equal(conference[11], 'end_season');
  }
});

test('the 244 D3 teams generate a complete intra-division season', () => {
  const game = path.join(__dirname, '../retro-bowl-ultimate/game');
  const context = vm.createContext({ console });
  const script = (name) => fs.readFileSync(path.join(game, 'js', name), 'utf8');
  vm.runInContext(script('pd9093cb6ff7752432e9d670a54b0e50b61d6c4382276b336b4e72f7a0f2d8f11.js'), context);
  const schedule = script('p9732f2b6299cc88aa0e777f706e4c8594c8ce147569f83a1f69d249e432bba39.js');
  vm.runInContext(schedule.split("if (typeof module !== 'undefined'")[0], context);
  const teams = fs.readFileSync(teamsPath, 'utf8').trimEnd().split(/\r?\n/).slice(1)
    .map((row) => row.split('\t'))
    .filter((row) => Number(row[0]) >= 459 && Number(row[0]) <= 702)
    .map((row) => ({ id: Number(row[0]), name: row[1], conference: Number(row[3]),
      state: row[23], tier: 4, active: 1 }));
  const result = context.RBC27Schedule.generate(teams, 1, 123, {});
  assert.equal(result.teamCount, 244);
  assert.equal(result.games.length, 1220);
  assert.equal(result.report.errors.length, 0, result.report.errors.join(', '));
  assert.equal(result.report.shortTeams.length, 0);
});

test('a mixed-division season includes D3 without dropping existing teams', () => {
  const game = path.join(__dirname, '../retro-bowl-ultimate/game');
  const context = vm.createContext({ console });
  const script = (name) => fs.readFileSync(path.join(game, 'js', name), 'utf8');
  vm.runInContext(script('pd9093cb6ff7752432e9d670a54b0e50b61d6c4382276b336b4e72f7a0f2d8f11.js'), context);
  const schedule = script('p9732f2b6299cc88aa0e777f706e4c8594c8ce147569f83a1f69d249e432bba39.js');
  vm.runInContext(schedule.split("if (typeof module !== 'undefined'")[0], context);
  vm.runInContext(script('p1e863af2a1c6b9e7f6d5997dd8a9d907946d1762eb053186272558f531211867.js'), context);
  const conferences = fs.readFileSync(path.join(path.dirname(teamsPath), 'Conferences_CO.txt'), 'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map((row) => row.split('\t'));
  const tiers = new Map(conferences.map((row) => [Number(row[0]), Number(row[5])]));
  const teams = fs.readFileSync(teamsPath, 'utf8').trimEnd().split(/\r?\n/).slice(1)
    .map((row) => row.split('\t'))
    .filter((row) => row[5] === '1' && tiers.has(Number(row[3])))
    .map((row) => ({ id: Number(row[0]), name: row[1], conference: Number(row[3]),
      state: row[23], tier: tiers.get(Number(row[3])), active: 1 }));
  const result = context.RBC27Schedule.generate(teams, 1, 123, {});
  const played = new Set(result.games.flatMap((game) => [game.home, game.away]));
  assert.equal(result.report.errors.length, 0);
  assert.ok(teams.every((team) => played.has(team.id)));
  assert.equal(result.games.filter((game) => game.home >= 459 && game.home <= 702).length, 1220);
});

test('D3 playoffs copy the D2 32-team bracket structure', () => {
  const base = path.join(__dirname, '../retro-bowl-ultimate/game/html5game/v2');
  const competitions = fs.readFileSync(path.join(base, 'Competitions_CO.txt'), 'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map((row) => row.split('\t'));
  const rounds = fs.readFileSync(path.join(base, 'Rounds_CO.txt'), 'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map((row) => row.split('\t'));
  for (const uid of [4200, 4201, 4202, 4203, 4204]) {
    assert.equal(competitions.filter((row) => row[0] === String(uid)).length, 1,
      `missing D3 competition ${uid}`);
  }
  const championship = competitions.find((row) => row[0] === '4200');
  assert.equal(championship[5], 'ch');
  assert.match(championship[16], /tier:4; num:4;/);
  assert.match(championship[16], /tm:c_win:4201,4202,4203,4204/);
  for (const scheme of ['d3_sr1', 'd3_sr2', 'd3_sr3', 'd3_sr4', 'd3_final']) {
    assert.ok(rounds.some((row) => row[0] === scheme), `missing round scheme ${scheme}`);
  }
  for (const suffix of ['sr1', 'sr2', 'sr3', 'sr4', 'final']) {
    const fixtures = (division) => rounds
      .filter((row) => row[0] === `${division}_${suffix}`)
      .map((row) => row.slice(1));
    assert.deepEqual(fixtures('d3'), fixtures('d2'), `${suffix} must match the D2 fixtures`);
  }
  for (const uid of [4201, 4202, 4203, 4204]) {
    const regional = competitions.find((row) => row[0] === String(uid));
    assert.match(regional[16], /tier:4; num:8;/);
  }
});
