# D3 Integration Handoff

## Status

This is a public D3 test build, not a finished expansion. The current data
contains 244 D3 teams, UIDs 459-702. A matching count does not establish that
the roster or all conference memberships are correct; comprehensive
verification remains. Career Mode integration and the team editor are not
part of this test release.

The four additions to the supplied 240-school list are University of New
England, Hilbert, Washington University, and Dean. The conference data also
moves Luther to the Midwest Conference and John Carroll to the NCAC. These
changes were checked against conference standings and Dean's football schedule:

- https://cnesports.org/standings.aspx?standings=313&print=true
- https://libertyleagueathletics.com/standings.aspx?standings=252
- https://northcoast.org/standings.aspx?path=football
- https://midwestconference.org/standings.aspx?path=football&view=default
- https://deanbulldogs.com/sports/football/schedule/2026

## Team editor work in progress

The `feature/team-editor` branch now has an in-game editor entry, an
all-division school/conference picker, a native pixel-player preview, and
UID-isolated local storage for editable team names, abbreviations, and four
uniform kits. Uniform edits are layered onto copied rows returned by the
existing college uniform lookup, so the shipped default and dynasty uniform
files are not rewritten. The editor converts RGB picker values to the
GameMaker BGR color order and makes additional home/away/alt1/alt2 columns
available to the existing uniform-choice logic.

Browser checks opened the editor, loaded FBS and D3 conferences, selected a
D3 school, updated its native preview, persisted edits across reload, and
verified the actual native uniform lookup returns the edited team name,
abbreviation, and converted kit color. The mobile editor uses a stacked
layout; the shared picker was adjusted to keep all four division tabs in its
480-pixel stage. A full Exhibition and Career match with edited uniforms has
not yet been played through.

The current game data has no editable school-logo asset binding or stadium-name
field. Conference/division changes would require coordinating team maps,
schedules, standings, and saves, so those controls are intentionally not
exposed. The uniform table has no independent jersey-number color; the editor
does not offer a preview-only control for it. These remain blockers to calling
the full requested identity editor complete.

## Completed in this working branch

- Added native D3 playoff competitions 4201-4204 and national championship
  4200. Each region uses the D2-style 8-team, 3-round playoff scheme, and the
  national championship uses four regional winners. The copied D2 bracket is
  a 32-team approximation; it is not an authentic 40-team NCAA selection.
- Extended the lower-division playoff pool and fixture hooks to seed D3
  regions, match both competition ID and round ID, and support D3 `c_win`
  national pool sources.

- Added the user-provided homepage artwork to the root site in a separate
  feature section; restyled navigation, game frame, mode cards, and footer
  in a purple/gold pixel-art theme. Updated browser/app colors and social
  preview images to match. The image loads at its native 1672x941 dimensions
  and scales without horizontal overflow in a 390px-wide browser.
- Corrected the 240 existing D3 `Teams_CO.txt` records to the native 25-column
  format. The previous `starting` field contained color strings, which caused
  GameMaker's numeric conversion to fail during startup.
- Added a regression test for D3 row count, field alignment, numeric starting
  flags, uniform colors, and metadata.
- Preserved the existing D3 exhibition/team-picker and league-browser work.
- Integrated tier 4 into the D2 schedule wrapper as a separate, intra-division
  ten-game schedule. A browser-run synthetic mixed-division schedule produced
  1,200 D3 fixtures for 240 D3 teams, exactly 10 games per team, no D3
  cross-division fixtures, and no schedule validation errors.
- Extended dynasty-specific division handling so D3 remains subdivision 4 in
  career gameplay difficulty logic, added a D3 Coach of the Year award bucket
  and display label, and taught the past-champions data model to recognize a
  D3 national final at competition ID 4200. These are compatibility hooks;
  postseason progression still requires end-to-end testing.
- Added native standings competition records for all 30 D3 conference and
  independent groups, with end-of-season conference completion. They load in
  the local game; actual standings and awards have not been played through.
- Added native and preview uniform records for all D3 teams. Except for USA
  South's pre-existing, unverified colors, they use four black-and-white
  placeholder combinations. Most D3 lookup logos reference a shared
  black-and-white placeholder, but in-game logo rendering is not verified.
- Corrected D3 rival and academic default fields; most D3 state fields remain
  unknown and are recorded as `0`, so location-dependent scheduling and
  recruiting are not verified.

## Validation completed

- `node --test test/d3-team-data.test.js`
- `node --test test/*.test.js` (D3 database, schedule, and playoff seeding)
- `node --check` on the modified schedule files
- `git diff --check`
- Local browser game loaded with maximum team UID 702 and all 30 new D3
  standings records. The D3-only schedule generator produced 1,220 games
  with ten games per school and no reported errors for one seed; this is not
  a played season or mixed-division regression.
- Local browser testing selected Buena Vista and Central (Iowa) in Exhibition,
  started the game, and advanced through kickoff. It did not cover a full game.

The merged browser session reported a 404 resource error, a schedule warning,
and a conflicting match-end hook ownership error. External analytics and ad
hosts could not resolve in the test environment. The full Career Mode flow and
clean-console startup have not been verified.

## Remaining work

- Play edited uniforms through a complete Exhibition game and a Career game,
  including an existing Career save, and verify both sides' selected kits.
  The preview and native-row lookup alone are not end-to-end gameplay tests.
- Decide whether to implement safe native school-logo bindings and coordinated
  conference/division schedule updates; stadium names and independent number
  color have no corresponding fields in the current game data.
- Verify and reconcile the current 244-school roster and conference memberships.
- D3 Career Mode is deferred at the user's request. Experimental offer,
  recruiting, and transfer changes are excluded from this test release.
- Verify USA South's existing logos, colors and football-uniform references.
  Other D3 conferences may retain replaceable black-and-white placeholders.
  Verify that placeholders and uniform choices actually render in gameplay.
- Create the requested school-specific end zones; these are not complete.
- Verify complete rosters and the D3 schedule in an actual game season.
- Play through D3 postseason fixtures and verify standings/rankings, Career Mode destinations,
  starting a D3 save, transfers across all divisions, and save/reload behavior.
- Test existing FBS, FCS, and D2 Career Mode behavior after the remaining
  integration work.
- Produce a complete ZIP only after the requested features and tests are done.

### Postseason approximation

`Competitions_CO.txt` and `Rounds_CO.txt` now contain D3 competitions
4200-4204 using the D2 bracket format. The existing seeding hook handles D3
regions and national pool selection. This is a 32-team approximation, not the
real NCAA D3 format. Regional progression and a full played postseason still
need browser/save validation. Automated tests compare each D3 fixture with
its D2 counterpart and exercise region seeding, national seeding, and winner
lookup with simulated fixtures. Independents are eligible at large rather than
receiving an automatic berth, matching the D2 independent treatment.

## Local testing

From the repository root, run `npm start` and open the URL it prints with
`/retro-bowl-ultimate/game/` appended. The focused data regression test is
`node --test test/d3-team-data.test.js`.

The hosting page puts the embedded game first and uses the provided menu image
in a separate feature section. Desktop and mobile page layouts, game loading,
and entering/exiting native fullscreen were checked locally.
