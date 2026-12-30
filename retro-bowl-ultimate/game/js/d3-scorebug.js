(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.RBC27D3Scorebug = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const width = 1500, height = 80;

  function isMatch(away, home) {
    return [away, home].every(uid => /^\d+$/.test(String(uid)) && Number(uid) >= 459 && Number(uid) <= 702);
  }

  function draw(state, tools) {
    const c = state.ctx, g = state.current;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    c.fillStyle = '#ececec';
    c.fillRect(0, 0, width, height);
    c.fillStyle = '#4d4d4d';
    c.fillRect(3, 3, width - 6, height - 6);
    function panel(x, w, color) {
      c.fillStyle = color;
      c.fillRect(x, 6, w, 68);
    }
    panel(6, 355, tools.colors[0]);
    panel(363, 84, '#efefef');
    panel(449, 355, tools.colors[1]);
    panel(806, 84, '#efefef');
    panel(892, 100, '#080808');
    panel(994, 188, '#080808');
    panel(1184, 125, '#080808');
    panel(1311, 183, '#efefef');
    function text(value, x, max, size, color, align) {
      if (value === '' || value == null) return;
      c.fillStyle = color;
      c.font = `${size}px "RBCPixelPurl", monospace`;
      c.textBaseline = 'middle';
      c.textAlign = align || 'center';
      c.fillText(String(value), x, 40, max);
    }
    if (state.logos[0]) tools.drawLogo(state.logos[0], [15, 80], 8, 72, 0, 0);
    if (state.logos[1]) tools.drawLogo(state.logos[1], [458, 523], 8, 72, 0, 0);
    text(g.away.name, 88, 265, 39, '#ffffff', 'left');
    text(g.home.name, 531, 265, 39, '#ffffff', 'left');
    text(g.awayScore, 405, 72, 52, '#000000');
    text(g.homeScore, 848, 72, 52, '#000000');
    // The game does not expose a play clock; leave this panel blank.
    text(g.clock, 1088, 176, 46, '#ffffff');
    text(g.quarterText, 1246, 113, 42, '#ffffff');
    text(g.down, 1402, 175, 37, '#000000');
  }
  return {isMatch, draw, size: [width, height]};
});
