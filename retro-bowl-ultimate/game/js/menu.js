/* Use the supplied game-homepage artwork as the visible menu.
   Transparent controls forward clicks to the game's original menu actions. */
(function () {
  const rows = [
    ["COACH MODE", "#rbh-play-dynasty", [18, 60, 166, 28]],
    ["MY CAREER", "#rbh-play-career", [21, 92, 163, 21]],
    ["CONTINUE", "#rbh-backups", [21, 116, 163, 21]],
    ["EXHIBITION", "#rbh-play-exhibition", [21, 139, 163, 21]],
    ["HOW TO PLAY", "#rbh-howto", [6, 242, 83, 19]],
    ["SETTINGS", '[data-act="options"]', [90, 242, 73, 19]],
    ["CREDITS", "#rbh-credits-tile", [164, 242, 72, 19]]
  ];
  const needsEngine = new Set([0, 1, 2, 3, 5]);

  function mount() {
    const home = document.getElementById("rbc-home");
    const stage = home?.querySelector(".rbc-ui-stage");
    if (!stage || !window.RBC27UI) return requestAnimationFrame(mount);
    const UI = window.RBC27UI;

    const menu = document.createElement("div");
    menu.id = "rbm";
    menu.innerHTML = '<img class="rbm-art" src="icons/game-homepage.png" alt="Retro Bowl Ultimate main menu">' +
      rows.map(([label, , box], i) => {
        const position = UI.at(box[0], box[1], box[2], box[3]);
        return '<button type="button" class="rbm-hotspot" data-row="' + i + '" aria-label="' + label +
          '" title="' + label + '" style="' + position + '"></button>';
      }).join("");
    stage.appendChild(menu);

    const css = document.createElement("style");
    css.textContent = "#rbc-home{--rbc-gp:min(100vw / 480,100vh / 270)}" +
      "@supports(height:100dvh){#rbc-home{--rbc-gp:min(100vw / 480,100dvh / 270)}}" +
      "#rbm{position:absolute;inset:0;z-index:2}" +
      "#rbm .rbm-art{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:fill}" +
      "#rbm .rbm-hotspot{position:absolute;z-index:1;box-sizing:border-box;padding:0;border:0;background:transparent;box-shadow:none;color:transparent;cursor:pointer;appearance:none}" +
      "#rbm .rbm-hotspot:hover{background:rgba(150,90,255,.12)}" +
      "#rbm .rbm-hotspot:focus-visible{outline:2px solid #ffd84a;outline-offset:1px}" +
      "#rbc-home:not(.rbh-show-slots) .rbc-ui-stage>:not(#rbm):not(#rbh-toast){display:none!important}" +
      "#rbc-home.rbh-show-slots #rbm{pointer-events:none}" +
      "#rbc-home.rbh-show-slots #rbm>*{display:none}" +
      "#rbc-home.rbh-show-slots :is(.rbh-band,.rbh-title){display:none}" +
      "#rbc-home.rbh-show-slots #rbh-slots{transform:translateY(" + UI.gp(6) + ")}" +
      "#rbc-home #rbh-heading{left:0!important;top:" + UI.gp(31) + "!important;width:100%;text-align:center;color:var(--rbu-gold,#b59b5f);font-size:" + UI.gp(7) + "}";
    document.head.appendChild(css);

    let waiting = null;
    const ready = () => !!window.RBC27Home?.state?.ready;
    function checkReady() {
      if (waiting === null) return;
      if (!ready()) {
        setTimeout(checkReady, 100);
        return;
      }
      const row = waiting;
      waiting = null;
      menu.querySelector(".rbm-wait")?.classList.remove("rbm-wait");
      home.querySelector(rows[row][1])?.click();
    }
    menu.addEventListener("click", (event) => {
      const button = event.target.closest("[data-row]");
      if (!button) return;
      event.stopPropagation();
      const row = Number(button.dataset.row);
      if (needsEngine.has(row) && !ready()) {
        waiting = row;
        button.classList.add("rbm-wait");
        setTimeout(checkReady, 100);
        return;
      }
      home.querySelector(rows[row][1])?.click();
    });
  }
  mount();
})();
