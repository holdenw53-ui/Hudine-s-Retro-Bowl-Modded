# D3 Integration Handoff

## Status

Work remains incomplete on the `integrate-d3-current` branch. The current data contains 244 D3
teams, UIDs 459-702. A matching count does not establish that the roster or
all conference memberships are correct; comprehensive verification remains.
The original work was committed on `d3-career-integration` as `8b11eb1`.

The four additions to the supplied 240-school list are University of New
England, Hilbert, Washington University, and Dean. The conference data also
moves Luther to the Midwest Conference and John Carroll to the NCAC. These
changes were checked against conference standings and Dean's football schedule:

- https://cnesports.org/standings.aspx?standings=313&print=true
- https://libertyleagueathletics.com/standings.aspx?standings=252
- https://northcoast.org/standings.aspx?path=football
- https://midwestconference.org/standings.aspx?path=football&view=default
- https://deanbulldogs.com/sports/football/schedule/2026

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
- Career Mode's scholarship-offer pool enumerates all 244 current D3 teams.
  D3 now has its own program-star band below D2 while the existing D2/FCS/FBS
  bands remain unchanged. Regression coverage confirms every current D3 row
  receives a score in the D3 band; actual offer-screen signing remains untested.
- High-school Career Mode recruiting now treats D3 as its own discovery tier
  rather than mixing it with D2. A deterministic test confirms a D3 program can
  be selected by the discovery rules; the full season-to-offer UI flow remains
  untested.
- Transfer portal offers retain one D3 destination when higher-rated schools
  would otherwise displace all D3 options from the eight-school offer list. If
  no random school offers, a D3 option is still provided. Regression coverage
  verifies both cases.
- Added native standings competition records for all 30 D3 conference and
  independent groups, with end-of-season conference completion. They load in
  the local game; actual standings and awards have not been played through.
- Added native and preview uniform records for all D3 teams. Except for USA
  South's pre-existing, unverified colors, they use four black-and-white
  placeholder combinations. Most D3 lookup logos reference a shared
  black-and-white placeholder, but in-game logo rendering is not verified.
- Restored FBS recruiting discovery alongside the new D3 tier.
- Corrected D3 rival and academic default fields; most D3 state fields remain
  unknown and are recorded as `0`, so location-dependent scheduling and
  recruiting are not verified.
- Added a native uniform-save regression test for team, combination, and save
  slot isolation as groundwork for an editor. This does not implement an editor.
- Added an independent, versioned team-customization store with UID isolation,
  four uniform combinations and reset support. The store is not loaded by the
  game and is not yet connected to an editor, previews, or gameplay.

## Validation completed

- `node --test test/d3-team-data.test.js`
- `node --test test/*.test.js` (D3 database, career-tier, Coach of the Year, and
  national champion regression coverage, plus native uniform-save isolation)
- `node --check` on the modified schedule files
- `git diff --check`
- Local browser game loaded with maximum team UID 702 and all 30 new D3
  standings records. The D3-only schedule generator produced 1,220 games
  with ten games per school and no reported errors for one seed; this is not
  a played season or mixed-division regression.
- Earlier local browser testing selected Buena Vista in exhibition mode.

The merged browser session reported a 404 resource error, a schedule warning,
and a conflicting match-end hook ownership error. External analytics and ad
hosts could not resolve in the test environment. The full Career Mode flow and
clean-console startup have not been verified.

In the isolated career browser session, the new-career flow reached the
high-school selection screen and a saved test player advanced through week 9.
Runtime inspection confirmed the scholarship offer pool contains the D3
teams. That particular run did not surface a D3 school in its offers, so it
does not verify an actual D3 signing. The browser console also recorded two
404 probes for `html5game/rb_save_1.json`; the main menu still loaded. D3
signing, D3 games, and D3 save/reload remain unverified.

## Remaining work

- The requested all-division team editor is not implemented. The native
  college editor only has FBS/FCS tabs and uses tier 3 for bowls, while
  Exhibition loads default uniforms and career uniforms are stored per save.
  A shared editor must reconcile those separate loading and save paths before
  claiming that edits persist across modes. Jersey names and numbers are
  player data, not fields in the current team uniform table. Do not ship a
  preview-only editor as gameplay support.
- Verify and reconcile the current 244-school roster and conference memberships.
- D3 Career Mode is deferred at the user's request. The earlier experimental
  career changes remain on this branch and need to be isolated or validated
  before any D3-only release; they are not a completed Career Mode feature.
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
