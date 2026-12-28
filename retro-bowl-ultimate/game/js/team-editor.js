/* In-game college team editor. Uniform changes layer over native data and saves. */
(() => {
  "use strict";
  if (!window.RBC27UI || !window.RBTeamEditorStore) return;

  const UI = window.RBC27UI;
  const storage = {
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value)
  };
  const store = window.RBTeamEditorStore.create(storage);
  const kitNames = ["Home", "Away", "Alternate 1", "Alternate 2"];
  const parts = [
    ["helmet", "Helmet"], ["mask", "Face mask"], ["logo", "Chest logo tint"],
    ["shirt", "Jersey"], ["sleeve", "Sleeves"], ["pants", "Pants"],
    ["stripe", "Stripe"], ["socks1", "Socks"], ["socks2", "Trim"]
  ];
  let dataPromise;
  let teams = {};
  let confs = {};
  let nativeUniforms = {};
  let selected = null;
  let kit = 0;
  let draft = {};
  let screen;
  let statusTimer;
  let lastMobile = null;

  function parseTable(text) {
    const rows = text.replace(/\r/g, "").trim().split("\n");
    const headers = rows.shift().split("\t");
    return rows.map(line => {
      const values = line.split("\t");
      return Object.fromEntries(headers.map((key, i) => [key, values[i] || ""]));
    });
  }

  async function loadData() {
    if (dataPromise) return dataPromise;
    dataPromise = Promise.all([
      fetch("html5game/v2/Teams_CO.txt").then(r => {
        if (!r.ok) throw new Error("Could not load college team data");
        return r.text();
      }),
      fetch("html5game/v2/Conferences_CO.txt").then(r => {
        if (!r.ok) throw new Error("Could not load college conference data");
        return r.text();
      }),
      fetch("html5game/v2/uniforms_default_CO.txt").then(r => {
        if (!r.ok) throw new Error("Could not load original college uniforms");
        return r.text();
      })
    ]).then(([teamText, confText, uniformText]) => {
      const conferenceRows = parseTable(confText);
      confs = Object.fromEntries(conferenceRows.map(row => [Number(row.uid), {
        name: row.name, tla: row.tla, tier: Number(row.tier)
      }]));
      teams = Object.fromEntries(parseTable(teamText)
        .filter(row => row.active === "1" && Number(row.uid) >= 32)
        .map(row => [Number(row.uid), {
          name: row.name, conference: Number(row.conference), division: Number(row.division)
        }]));
      nativeUniforms = Object.fromEntries(parseTable(uniformText)
        .map(row => [Number(row.uid), row]));
      if (!Object.keys(teams).length) throw new Error("No active college teams were found");
      applyIdentityToRuntime();
      return true;
    }).catch(error => {
      dataPromise = null;
      throw error;
    });
    return dataPromise;
  }

  function fieldKey(part) {
    return ["home", "away", "alt1", "alt2"][kit] + "_" + part;
  }
  function currentColor(part) {
    const key = fieldKey(part);
    const raw = nativeUniforms[selected] && nativeUniforms[selected][key] ||
      (kit >= 2 && nativeUniforms[selected] && nativeUniforms[selected]["home_" + part]) || "";
    const original = raw.replace(/^[$#]/, "");
    const originalRgb = /^[0-9a-f]{1,6}$/i.test(original)
      ? "#" + original.padStart(6, "0").match(/../g).reverse().join("").toUpperCase()
      : "#000000";
    return draft[key] || originalRgb;
  }
  function message(text, bad) {
    const node = screen && screen.querySelector("[data-status]");
    if (!node) return;
    node.textContent = text;
    node.classList.toggle("bad", !!bad);
    clearTimeout(statusTimer);
    if (text) statusTimer = setTimeout(() => { if (node.isConnected) node.textContent = ""; }, 3500);
  }

  function ensureScreen() {
    if (screen) return;
    screen = document.createElement("div");
    screen.id = "rbc-team-editor";
    screen.className = "rbc-ui-screen rbc-ui-fields";
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-label", "Team Editor");
    screen.addEventListener("click", onClick);
    screen.addEventListener("input", onInput);
    document.body.appendChild(screen);
    const css = document.createElement("style");
    css.textContent =
      "#rbc-team-editor{z-index:100001;--rbc-ui-fill:#11102d;--rbc-gp:min(100vw / 480,100dvh / 270);color:#fff;background:rgba(8,7,24,.96);font-family:RBCOperator8,monospace}" +
      "#rbc-team-editor .rbc-ui-stage{--rbc-ui-fill:#11102d;width:calc(var(--rbc-gp)*480);height:calc(var(--rbc-gp)*270)}" +
      "#rbc-team-editor .editor-frame{position:absolute;border:calc(var(--rbc-gp)*1) solid #8d4bff;background:#15132e;padding:calc(var(--rbc-gp)*7)}" +
      "#rbc-team-editor .editor-label{font-size:calc(var(--rbc-gp)*6);color:#c7c0e5;letter-spacing:calc(var(--rbc-gp)*.4)}" +
      "#rbc-team-editor input[type=text]{height:calc(var(--rbc-gp)*20);padding:0 calc(var(--rbc-gp)*4);font-size:calc(var(--rbc-gp)*7)}" +
      "#rbc-team-editor input[type=color]{width:calc(var(--rbc-gp)*29);height:calc(var(--rbc-gp)*19);padding:0;border:0;background:none}" +
      "#rbc-team-editor .color-row{height:calc(var(--rbc-gp)*19);display:flex;align-items:center;justify-content:space-between;font-size:calc(var(--rbc-gp)*6)}" +
      "#rbc-team-editor .player-preview{position:absolute;left:calc(var(--rbc-gp)*30);top:calc(var(--rbc-gp)*62);width:calc(var(--rbc-gp)*110);height:calc(var(--rbc-gp)*110);image-rendering:pixelated;visibility:hidden}" +
      "#rbc-team-editor .kit-tabs{display:flex;gap:calc(var(--rbc-gp)*3)}" +
      "#rbc-team-editor .kit-tabs button{flex:1;height:calc(var(--rbc-gp)*22);font-size:calc(var(--rbc-gp)*5.5)}" +
      "#rbc-team-editor .editor-label{font-size:max(calc(var(--rbc-gp)*6),8px)}" +
      "#rbc-team-editor .color-row{font-size:max(calc(var(--rbc-gp)*6),8px)}" +
      "#rbc-team-editor .note{font-size:max(calc(var(--rbc-gp)*5),7px)}" +
      "#rbc-team-editor .rbc-ui-stage .rbc-ui-btn{font-size:max(calc(var(--rbc-gp)*8),8px);line-height:1.1}" +
      "#rbc-team-editor .rbc-ui-head h1{color:#ffd84a;text-shadow:0 0 calc(var(--rbc-gp)*5) #8d4bff}" +
      "#rbc-team-editor .note{font-size:max(calc(var(--rbc-gp)*5),7px);line-height:1.4;color:#bfb9d8}" +
      "#rbc-team-editor [data-status]{font-size:calc(var(--rbc-gp)*6);color:#ffd84a}" +
      "#rbc-team-editor [data-status].bad{color:#ff7777}" +
      "@media(max-width:600px){#rbc-team-editor{overflow:auto;align-items:flex-start;--rbc-gp:min(100vw / 480,100dvh / 270)}" +
      "#rbc-team-editor .mobile-editor{width:min(100%,520px);margin:auto 0;padding:12px;display:flex;flex-direction:column;gap:10px}" +
      "#rbc-team-editor .mobile-editor h1{margin:0;color:#ffd84a;text-align:center;font-size:18px;letter-spacing:2px}" +
      "#rbc-team-editor .mobile-panel{padding:10px;border:2px solid #8d4bff;background:#15132e}" +
      "#rbc-team-editor .mobile-label{display:block;margin:0 0 5px;color:#c7c0e5;font-size:10px}" +
      "#rbc-team-editor .mobile-editor input[type=text]{position:static!important;width:100%!important;height:38px!important;margin:0 0 8px;padding:6px;font-size:16px}" +
      "#rbc-team-editor .mobile-editor button{min-height:38px;padding:4px 6px;font-size:10px;line-height:1.2}" +
      "#rbc-team-editor .mobile-editor .school-button{width:100%;margin:0 0 9px}" +
      "#rbc-team-editor .mobile-row{display:grid;grid-template-columns:84px 1fr;gap:10px;align-items:center}" +
      "#rbc-team-editor .mobile-preview{position:static;width:84px;height:112px;image-rendering:pixelated}" +
      "#rbc-team-editor .mobile-editor .kit-tabs{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}" +
      "#rbc-team-editor .mobile-editor .kit-tabs button{height:auto;min-height:36px}" +
      "#rbc-team-editor .mobile-colors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}" +
      "#rbc-team-editor .mobile-color{display:flex;flex-direction:column;align-items:flex-start;gap:4px;color:#fff;font-size:9px}" +
      "#rbc-team-editor .mobile-color input{width:100%;height:34px;padding:0;border:1px solid #8d4bff;background:transparent}" +
      "#rbc-team-editor .mobile-actions{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}" +
      "#rbc-team-editor .mobile-actions button{min-height:40px}" +
      "#rbc-team-editor .mobile-note{color:#bfb9d8;font-size:9px;line-height:1.4}" +
      "#rbc-team-editor [data-status]{min-height:12px;font-size:10px}}";
    document.head.appendChild(css);
  }

  function render() {
    if (!screen || selected == null || !teams[selected]) return;
    lastMobile = window.matchMedia("(max-width: 600px)").matches;
    const team = teams[selected];
    const conf = confs[team.conference];
    if (window.matchMedia("(max-width: 600px)").matches) {
      screen.innerHTML =
        '<div class="mobile-editor"><h1>TEAM EDITOR</h1>' +
        '<section class="mobile-panel"><span class="mobile-label">SELECTED SCHOOL</span>' +
        '<button type="button" class="rbc-ui-btn school-button" data-action="choose">' + UI.esc((draft.name || team.name).toUpperCase()) + '</button>' +
        '<label class="mobile-label" for="rbu-team-name">TEAM NAME</label>' +
        '<input id="rbu-team-name" type="text" maxlength="40" data-field="name" value="' + UI.esc(draft.name || team.name) + '">' +
        '<label class="mobile-label" for="rbu-team-tla">ABBREVIATION · ORIGINAL ' + UI.esc(selectedInfoTla()) + '</label>' +
        '<input id="rbu-team-tla" type="text" maxlength="12" data-field="tla" value="' + UI.esc(draft.tla || "") + '">' +
        '<div class="mobile-note">' + UI.esc(conf ? conf.name + " · " + ["", "FBS", "FCS", "D2", "D3"][conf.tier] : "Unknown conference") +
        '</div><p class="mobile-note">Logo uploads, conference/division moves, and stadium renames are not safely supported by the existing game data.</p></section>' +
        '<section class="mobile-panel mobile-row"><canvas class="player-preview mobile-preview" width="1" height="1" aria-label="Live uniform preview"></canvas>' +
        '<div><span class="mobile-label">UNIFORM COMBINATION</span><div class="kit-tabs">' +
        ["HOME", "AWAY", "ALT 1", "ALT 2"].map((name, index) => '<button type="button" class="rbc-ui-btn' + (index === kit ? ' rbc-ui-pick' : '') +
          '" data-kit="' + index + '">' + name + '</button>').join("") +
        '</div></div></section>' +
        '<section class="mobile-panel"><span class="mobile-label">UNIFORM COLORS</span><div class="mobile-colors">' +
        parts.map(([part, label]) => '<label class="mobile-color">' + UI.esc(label) + '<input type="color" data-color="' + part +
          '" aria-label="' + UI.esc(label) + '" value="' + UI.esc(currentColor(part)) + '"></label>').join("") +
        '</div><p class="mobile-note">Jersey numbers use the game’s built-in palette.</p></section>' +
        '<div class="mobile-actions">' +
        UI.button("<b>TEAMS</b>", {attrs:{type:"button","data-action":"choose"}}) +
        UI.button("<b>RESET</b>", {attrs:{type:"button","data-action":"reset"}}) +
        UI.button("<b>SAVE</b>", {attrs:{type:"button","data-action":"save"}}) +
        UI.button("<b>BACK</b>", {attrs:{type:"button","data-action":"close"}}) +
        '</div><div data-status role="status"></div></div>';
      drawPreview();
      return;
    }
    const rowLabel = (part, label) =>
      '<label class="color-row"><span>' + label + '</span><input type="color" data-color="' +
      part + '" aria-label="' + label + '" value="' + UI.esc(currentColor(part)) + '"></label>';
    screen.innerHTML =
      '<div class="rbc-ui-stage"><div class="rbc-ui-head"><h1>TEAM EDITOR</h1></div>' +
      '<div class="editor-frame" style="' + UI.at(9, 36, 173, 216) + '">' +
      '<div class="editor-label">SELECTED SCHOOL</div>' +
      '<button type="button" class="rbc-ui-btn" data-action="choose" style="' + UI.at(7, 16, 151, 26) + '">' +
      UI.esc((draft.name || team.name).toUpperCase()) + '</button>' +
      '<div class="editor-label" style="' + UI.at(7, 51, 151, 10) + '">TEAM NAME</div>' +
      '<input type="text" maxlength="40" data-field="name" value="' + UI.esc(draft.name || team.name) + '" style="' + UI.at(7, 62, 151, 21) + '">' +
      '<div class="editor-label" style="' + UI.at(7, 88, 151, 10) + '">ABBREVIATION</div>' +
      '<input type="text" maxlength="12" data-field="tla" value="' + UI.esc(draft.tla || "") + '" placeholder="Original: ' + UI.esc(selectedInfoTla()) + '" style="' + UI.at(7, 99, 151, 21) + '">' +
      '<div class="editor-label" style="' + UI.at(7, 128, 151, 10) + '">CONFERENCE / DIVISION</div>' +
      '<div class="note" style="' + UI.at(7, 141, 151, 17) + '">' +
      UI.esc(conf ? conf.name + " · " + ["", "FBS", "FCS", "D2", "D3"][conf.tier] : "Unknown conference") +
      '</div><div class="note" style="' + UI.at(7, 165, 151, 33) + '">Logo uploads, conference/division moves, and stadium renames are not safely supported by the existing game data.</div></div>' +
      '<div class="editor-frame" style="' + UI.at(190, 36, 146, 216) + '">' +
      '<div class="editor-label">LIVE PIXEL PREVIEW</div>' +
      '<canvas class="player-preview" width="1" height="1" aria-label="Live uniform preview"></canvas>' +
      '<div class="kit-tabs" style="' + UI.at(5, 137, 134, 22) + '">' +
      ["HOME", "AWAY", "ALT 1", "ALT 2"].map((name, index) => '<button type="button" class="rbc-ui-btn' + (index === kit ? ' rbc-ui-pick' : '') +
        '" data-kit="' + index + '">' + name + '</button>').join("") +
      '</div><div class="note" style="' + UI.at(6, 164, 133, 25) + '">Native player preview. Jersey numbers use the game’s built-in palette.</div></div>' +
      '<div class="editor-frame" style="' + UI.at(343, 36, 128, 216) + '">' +
      '<div class="editor-label">UNIFORM COLORS</div>' +
      '<div style="' + UI.at(5, 16, 112, 171) + '">' + parts.map(item => rowLabel(item[0], item[1])).join("") + '</div></div>' +
      UI.button("<b>TEAM LIST</b>", {cls:"", attrs:{type:"button","data-action":"choose",style:UI.at(10, 229, 77, 27)}}) +
      UI.button("<b>RESET</b>", {cls:"", attrs:{type:"button","data-action":"reset",style:UI.at(96, 229, 77, 27)}}) +
      UI.button("<b>SAVE</b>", {cls:"", attrs:{type:"button","data-action":"save",style:UI.at(359, 229, 51, 27)}}) +
      UI.button("<b>BACK</b>", {cls:"", attrs:{type:"button","data-action":"close",style:UI.at(416, 229, 55, 27)}}) +
      '<div data-status role="status" style="' + UI.at(183, 236, 167, 12) + '"></div></div>';
    drawPreview();
  }

  function selectedInfoTla() {
    return nativeUniforms[selected] ? nativeUniforms[selected].tla : "";
  }

  async function drawPreview() {
    const canvas = screen && screen.querySelector("canvas");
    if (!canvas || !window.RBC27H2HKit) return;
    const fields = {};
    for (const [part] of parts) fields[part] = currentColor(part);
    try {
      const names = ["HOME", "AWAY", "ALT 1", "ALT 2"];
      const ok = await window.RBC27H2HKit.draw(canvas, selected, names[kit], fields);
      if (!ok) message("Native preview sprite could not be loaded.", true);
    } catch (error) {
      console.error("[Team Editor] Preview failed", error);
      message("Preview failed to load. Changes are still editable.", true);
    }
  }

  function collectDraft() {
    const fields = {...draft};
    screen.querySelectorAll("[data-field]").forEach(input => {
      const value = input.value.trim();
      if (value) fields[input.dataset.field] = value;
      else delete fields[input.dataset.field];
    });
    screen.querySelectorAll("[data-color]").forEach(input => {
      fields[fieldKey(input.dataset.color)] = input.value.toUpperCase();
    });
    draft = fields;
    return fields;
  }

  function applyIdentityToList(list) {
    if (!list || typeof window.ds_list_size !== "function" ||
        typeof window.ds_list_find_value !== "function" ||
        typeof window.ds_exists !== "function") return;
    for (let i = 0; i < window.ds_list_size(list); i++) {
      const team = window.ds_list_find_value(list, i);
      if (!team || !window.ds_exists(team, 1)) continue;
      const uid = Number(window.ds_map_find_value(team, "uid"));
      if (!teams[uid]) continue;
      const custom = store.get(uid);
      window.ds_map_set(team, "name", custom.name || teams[uid].name);
      window.ds_map_set(team, "tla", custom.tla || nativeUniforms[uid]?.tla || "");
    }
  }

  function applyIdentityToRuntime() {
    if (typeof window.GetWithArray !== "function" || typeof window.YYASSET_REF !== "function") return;
    for (const master of window.GetWithArray(window.YYASSET_REF(0x62))) {
      if (master && master.gmlteamlist) applyIdentityToList(master.gmlteamlist);
    }
  }

  function selectTeam(uid) {
    const currentFields = collectDraft();
    const fieldsFilled = Object.keys(currentFields).length > 0;
    if (fieldsFilled) {
      try { store.save(selected, currentFields); applyIdentityToRuntime(); }
      catch (error) { message("Could not save this team: " + error.message, true); return; }
    }
    selected = uid;
    kit = 0;
    try { draft = store.get(uid); }
    catch (error) { draft = {}; message("Saved editor data is invalid: " + error.message, true); }
    render();
  }

  function openPicker() {
    const pickerTeams = Object.fromEntries(Object.entries(teams).map(([uid, team]) => {
      let name = team.name;
      try { name = store.get(uid).name || name; } catch (error) { console.error("[Team Editor] Saved team data is invalid", error); }
      return [uid, {...team, name}];
    }));
    window.RBC27TeamPicker.open({
      title: "TEAM EDITOR",
      teams: pickerTeams, confs, selected,
      onPick: selectTeam,
      onClose: () => render(),
      zIndex: 100002
    });
  }

  function onInput(event) {
    if (event.target.matches("[data-color]")) drawPreview();
    if (event.target.matches("[data-field]")) draft[event.target.dataset.field] = event.target.value;
  }

  function onClick(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.kit !== undefined) {
      collectDraft();
      kit = Number(button.dataset.kit);
      render();
      return;
    }
    switch (button.dataset.action) {
      case "choose": openPicker(); break;
      case "save":
        try {
          store.save(selected, collectDraft());
          applyIdentityToRuntime();
          message("SAVED — game uniforms updated.", false);
        } catch (error) { message("Save failed: " + error.message, true); }
        break;
      case "reset":
        try {
          store.reset(selected);
          applyIdentityToRuntime();
          draft = {};
          render();
          message("Original uniforms restored for this team.", false);
        } catch (error) { message("Reset failed: " + error.message, true); }
        break;
      case "close":
        screen.style.display = "none";
        window.RBC27Home?.open();
        break;
    }
  }

  async function open() {
    try {
      await loadData();
      const initial = Number(Object.keys(teams)[0]);
      selected = teams[initial] ? initial : null;
      if (selected == null) throw new Error("No selectable college teams were found");
      draft = store.get(selected);
      ensureScreen();
      render();
      screen.style.display = "flex";
      window.RBC27Home?.close();
    } catch (error) {
      console.error("[Team Editor] Could not open", error);
      window.RBC27Home?.toast?.("TEAM EDITOR COULD NOT LOAD");
    }
  }

  window.RBTeamEditor = { open };
  window.addEventListener("resize", () => {
    const mobile = window.matchMedia("(max-width: 600px)").matches;
    if (screen?.style.display === "flex" && mobile !== lastMobile) render();
  });
  loadData().catch(error => console.error("[Team Editor] Data preload failed", error));

  if (window.RBC27 && typeof window.rb_uni_find_team === "function") {
    const native = window.rb_uni_find_team;
    window.rb_uni_find_team = function (inst, other, file, uid) {
      const row = native.apply(this, arguments);
      if (!row || !teams[Number(uid)] || !/uniforms_(?:default_CO|custom_.*)\.txt$/.test(String(file))) return row;
      try { return store.apply(uid, row); }
      catch (error) {
        console.error("[Team Editor] Could not apply team customization", error);
        return row;
      }
    };
    window.RBC27.layer("window.rb_uni_find_team", "team-editor", native);
  }
  if (window.RBC27 && typeof window.gml_Script_s_load_teams === "function") {
    const native = window.gml_Script_s_load_teams;
    window.gml_Script_s_load_teams = function () {
      const list = native.apply(this, arguments);
      try { applyIdentityToList(list); }
      catch (error) { console.error("[Team Editor] Could not apply saved team identity", error); }
      return list;
    };
    window.RBC27.layer("gml_Script_s_load_teams", "team-editor", native);
  }
})();
