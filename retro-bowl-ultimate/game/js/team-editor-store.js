(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RBTeamEditorStore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'rbu-team-editor-v1';
  const COLOR_FIELD = /^(home|away|alt1|alt2)_(helmet|mask|logo|shirt|sleeve|pants|stripe|socks1|socks2)$/;

  function teamId(uid) {
    const id = String(uid);
    if (!/^(0|[1-9]\d*)$/.test(id) || !Number.isSafeInteger(Number(id))) {
      throw new TypeError('Invalid team UID');
    }
    return id;
  }

  function validate(fields) {
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
      throw new TypeError('Team edits must be an object');
    }
    const result = {};
    for (const [key, value] of Object.entries(fields)) {
      if (key === 'name' || key === 'tla') {
        if (typeof value !== 'string' || !value.trim() || /[\t\r\n]/.test(value)) {
          throw new TypeError(`Invalid ${key}`);
        }
        result[key] = value.trim();
      } else if (COLOR_FIELD.test(key)) {
        if (typeof value !== 'string' || !/^[$#][0-9a-f]{6}$/i.test(value)) {
          throw new TypeError(`Invalid color for ${key}`);
        }
        result[key] = '#' + value.slice(1).toUpperCase();
      } else {
        throw new TypeError(`Unsupported team edit: ${key}`);
      }
    }
    return result;
  }

  function create(storage) {
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
      throw new TypeError('A storage implementation is required');
    }

    function read() {
      const text = storage.getItem(STORAGE_KEY);
      if (text === null) return { version: 1, teams: {} };
      const data = JSON.parse(text);
      if (!data || data.version !== 1 || !data.teams ||
          typeof data.teams !== 'object' || Array.isArray(data.teams)) {
        throw new Error('Unsupported or invalid team editor data');
      }
      for (const [uid, fields] of Object.entries(data.teams)) {
        teamId(uid);
        validate(fields);
      }
      return data;
    }

    function get(uid) {
      return validate(read().teams[teamId(uid)] || {});
    }

    function save(uid, fields) {
      const id = teamId(uid);
      const update = validate(fields);
      const data = read();
      data.teams[id] = { ...data.teams[id], ...update };
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function reset(uid) {
      const id = teamId(uid);
      const data = read();
      delete data.teams[id];
      storage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function apply(uid, row) {
      if (!row || !Array.isArray(row.keys) || !Array.isArray(row.values)) {
        throw new TypeError('A native uniform row is required');
      }
      const uidIndex = row.keys.indexOf('uid');
      if (uidIndex < 0 || teamId(row.values[uidIndex]) !== teamId(uid)) {
        throw new Error('Uniform row does not match team UID');
      }
      const result = { keys: row.keys.slice(), values: row.values.slice() };
      for (const [key, value] of Object.entries(get(uid))) {
        let index = result.keys.indexOf(key);
        if (index < 0 && key.startsWith('alt1_')) index = result.keys.indexOf('alt_' + key.slice(5));
        if (index < 0 && key.startsWith('alt2_')) index = result.keys.indexOf('rush_' + key.slice(5));
        if (index < 0) {
          index = result.keys.length;
          result.keys.push(key);
        }
        while (result.values.length <= index) result.values.push('');
        // The editor stores RGB colors. GameMaker reads colors as 0xBBGGRR.
        result.values[index] = COLOR_FIELD.test(key)
          ? '$' + value.slice(5, 7) + value.slice(3, 5) + value.slice(1, 3)
          : value;
      }
      return result;
    }

    return { get, save, reset, apply };
  }

  return { create, STORAGE_KEY };
});
