const assert = require('node:assert/strict');
const test = require('node:test');
const scorebug = require('../retro-bowl-ultimate/game/js/d3-scorebug');

test('D3 scorebug applies only to two D3 school IDs', () => {
  assert.equal(scorebug.isMatch(459, 702), true);
  assert.equal(scorebug.isMatch('482', '689'), true);
  for (const pair of [[458, 459], [459, 703], [459, null], ['459x', 482]]) {
    assert.equal(scorebug.isMatch(...pair), false);
  }
});

test('D3 scorebug renders live names, scores, clock and down without inventing a play clock', () => {
  const texts = [], logos = [];
  const ctx = {
    setTransform() {}, clearRect() {}, fillRect() {},
    fillText(value) { texts.push(value); }
  };
  const state = {
    ctx, logos: [{id: 1}, {id: 2}],
    current: {away: {name: 'Away'}, home: {name: 'Home'}, awayScore: 10,
      homeScore: 7, clock: '1:54', quarterText: '2nd', down: '3rd & 19'}
  };
  scorebug.draw(state, {colors: ['#00512F', '#9F1C34'], drawLogo: image => logos.push(image.id)});
  assert.deepEqual(texts, ['Away', 'Home', '10', '7', '1:54', '2nd', '3rd & 19']);
  assert.deepEqual(logos, [1, 2]);
});
