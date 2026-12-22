# ScoutIQ

A soccer scouting dashboard for comparing player styles, investigating market valuations and assembling a starting XI under a budget. Explore 4,796 club-season records from five European leagues across 2022–23 to 2024–25.

**Try a scouting task** — Select a forward, choose **Find similar players**, and compare their per-90 numbers across leagues. Use **Value finder** to inspect players below their peer median, then build a squad from your shortlist.

| Component | Implementation |
| --- | --- |
| Dashboard | JavaScript, SVG radar charts and responsive CSS |
| Recommendations | Position-specific statistical distance learned from consecutive seasons |
| Local backend | Node.js REST API, PostgreSQL via PGlite or pg |
| Delivery | GitHub Actions tests and a static GitHub Pages build |

## Demo and deployment

Run `npm run build` and open `dist/index.html` to preview the public version. The demo reads bundled historical snapshots and stores preferences in each visitor’s browser. It has no dependency on your local server. Keep the database and API on localhost.

To publish from a GitHub repository, set **Settings → Pages → Source → GitHub Actions** and run the ScoutIQ workflow on main. Pull requests run the tests and build. Successful main runs upload only the allowlisted dist directory and deploy it to Pages. The deployment job reports the resulting URL. The project’s bundled third-party data retains its original terms. Sources and limitations are documented below.
## Start with PostgreSQL

On Windows, double-click **Start-ScoutIQ.cmd**, wait for the ready message, and open [ScoutIQ](http://127.0.0.1:3030). Keep the terminal open. Stop it with Ctrl+C. On a new checkout install Node.js 22 or newer, run `npm ci` once and then `npm start`. Use only one local server per database directory.

The first launch seeds an embedded PostgreSQL database (PGlite) in `.scout-db/` from the bundled snapshots. Later launches reuse it. Preserve that directory to keep your data. To use a standalone PostgreSQL instance instead, set the SCOUTIQ_DATABASE_URL environment variable to a PostgreSQL connection URI before starting. Use a dedicated database with schema creation privileges. Both modes use schema.sql and the same parameterized queries. A new database starts with empty preferences. Regenerating source files does not overwrite existing database rows.

The server listens only on 127.0.0.1, port 3030 by default (override with PORT). This is a single-user local app with no login. All browsers using this server share one set of shortlists and squads. The last save wins. Wait for the save status before closing the tab. Keep it local.

### JSON API

- GET /api/players returns up to 100 European player performances ordered by goals plus assists. Optional filters include q, competition, position and uid. [Example player search](http://127.0.0.1:3030/api/players?q=Salah&competition=Premier%20League%202025).
- GET /api/catalog returns the database snapshot loaded at startup for browser-side analysis.
- GET /api/preferences returns saved squads and shortlists.
- PUT /api/preferences accepts application/json with a key and value. For example, `{"key":"scoutiq:Premier League 2025","value":[0,1]}` replaces that shortlist. Squad keys use `scoutiq:xi:2025` with shape, limit in euros and picks keyed by formation slot. The server validates references, formation, budget, positions and duplicates.

Run `npm test` for dashboard, squad, retrieval and API checks. The API test uses an isolated temporary database and a loopback port, then reopens the database to verify persistence.

## Offline mode

Opening index.html directly still works. Browser-local saves in this mode are separate from PostgreSQL saves.
Open index.html in a modern browser. No server or packages are required. Select a player, then choose a same-position comparison from the ranked dropdown. Save players from the scouting report to review under Shortlist. Saves use browser local storage and may depend on the local file path.

## Data

[Fantasy Premier League archive](https://github.com/vaastav/Fantasy-Premier-League/blob/master/data/2023-24/cleaned_players.csv), 2023–24. players.csv is the source snapshot. Rebuild data.js in PowerShell with the following commands. Keep the order stable because shortlist IDs are row indices.

~~~powershell
$p = Import-Csv players.csv -Encoding UTF8 | Where-Object {[int]$_.minutes -ge 900} | Sort-Object {[int]$_.total_points} -Descending
"const fantasy = $(ConvertTo-Json -InputObject $p -Compress)" | Set-Content data.js -Encoding UTF8
~~~

## Similarity

model.js converts goals, FPL assists, creativity, threat, influence and bonus to rates per 90 minutes. Each radar axis shows the share of other players in the same position with a strictly lower rate. Ties do not count as wins. Subtract the root mean square difference across the six axes from 100 to get a match score. All axes carry equal weight. This is a descriptive nearest-neighbor search. Scores are neither probabilities nor projections. The sample excludes low-minute players and lacks detailed defensive events, tactical roles and team context.

## Tests

Run `node test.cjs` to check the snapshot size, rates, similarity ordering, position boundaries, search and shortlist using a simulated DOM.

## Player profiles

Choose a row and open Full player profile to see the player’s FPL points rank within their position, card totals, six per-90 percentiles and three closest profiles. Select a similar player to explore their report. Press Escape to return to the dashboard. Filters affect the directory only, so the selected report remains available while searching.

## European leagues

The default is Premier League 2024–25. Choose a league and season to change the entire comparison pool. Search by name, club or nation code. Shortlists are separate for each selection. Choose Premier League · FPL for the original 339 profiles and saved list. The FPL instructions above apply only to that view.

The European snapshot includes 4,796 club-season records from 2022–23 through 2024–25. We require 900 minutes per club, take the first listed position and omit seven rows with missing advanced data. Age is the whole-year value in the source. Rankings use goals plus assists. Similarity uses goals, assists, expected goals, expected assisted goals, progressive carries and progressive passes per 90. These metrics are particularly limited for goalkeepers.

To regenerate europe.js download [FBref standard stats via worldfootballR](https://github.com/JaseZiv/worldfootballR_data/releases/download/fb_big5_advanced_season_stats/big5_player_standard.rds) as big5.rds and run node import.cjs. The reader targets this specific R data frame layout. Snapshot SHA256 is A299C971C5F1A1A58E57DE123E7430C9D23D2EB472569244C0E5056A109FAA91.

## Cross-league recommendations

Select an outfield player in a European league and choose **Find similar players**. Pick a target season and optionally include the source league. Expand each match to compare per-90 numbers. Opening a profile switches the explorer to that competition and season, where you can save the player. The FPL dataset lacks comparable features and the European dataset lacks keeper-specific metrics, so both are excluded from this tool.

recommend.js fits three position-specific Gaussian models locally at startup. It links players by FBref ID across 2022–23 and 2023–24, using the longest eligible stint per player, position and year. Training includes 423 defender, 293 midfielder and 179 forward positive pairs. All different-player pairs within the position form the negative class. For each square-root-transformed per-90 feature, the model estimates the zero-mean difference variance in each class. The ranking cost sums squared differences weighted by the positive part of the difference in inverse variances (same minus different). Lower costs rank first. This approximates a likelihood ratio with independent features. Goals and xG are correlated, so avoid interpreting the score as a probability.

Run `node test.cjs` for integration checks and `node evaluate.cjs` for the retrieval benchmark. For 873 players returning in the same position from 2023–24 to 2024–25, the model ranked their own following-season profile in the top ten 228 times (26.1%), versus 205 (23.5%) with equal weights on the same transformed features. Ties count at their worst rank. The target season is held out, but identities can recur in training. This tests statistical continuity, not transfer success or human scouting judgments. Actual recommendations exclude the source ID.

## Value finder

Select a European league and season, open **Value finder**, and filter by position or maximum valuation in euros. Select a result and expand its peer median to inspect all seven players and the dates of their estimates. Return to the player report to save it. The FPL view has no valuation data.

The snapshot contains 4,374 player-season valuations. Run `node import.cjs`, then `node import-values.cjs` with [players.csv.gz](https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz) and [player_valuations.csv.gz](https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/player_valuations.csv.gz) in this folder. Source files come from [dcaribou/transfermarkt-datasets](https://github.com/dcaribou/transfermarkt-datasets) and can change. The importer uses a unique normalized full name and birth year, skips missing matches and keeps the latest positive January–June valuation in the season’s ending year. Names can differ across sources and matches can be imperfect.

The finder orders positive gaps by 1 − valuation / median. It uses the seven closest valued players by the Phase 4 distance in the same league, season and outfield position within three years of age, excluding the player. With fewer than seven peers there is no ranking. The budget only filters candidates. This retrospective comparison does not estimate actual transfer fees. Contracts, injuries, defensive actions, wages and team context can explain large gaps. A small pool may include weak matches.

## Squad builder

Select a season and open **Squad builder**. Choose one of six formations, set a budget in millions of euros (default €500m), and select a pitch slot. Search by player or club, or filter to saved players across the five European leagues. The separate FPL shortlist is excluded because it uses different identifiers. Only historical market estimates count toward the cap. Wages, fees and actual availability are outside this tool.

The picker filters by broad position, remaining funds and unique player identity. Replacing a player releases their valuation first. The 4-2-3-1 uses LW, CAM and RW behind a striker with two CDMs. Formation changes keep as many players as possible, prioritize natural roles and ask before dropping players. One XI and budget are stored per season in browser local storage. Clear XI keeps the budget and formation.

Run `node squad-test.cjs` for formation, budget, replacement, persistence and duplicate checks.



## Tactical roles

The explorer and value finder filter by broad statistical groups or primary positions. Run `node import-values.cjs` to regenerate roles.js alongside valuations from the same Transfermarkt player snapshot. It maps sub_position by unique normalized name and birth year. Fantasy profiles use exact normalized full-name matches in the 2023–24 Premier League snapshot. A primary position describes the source snapshot, not a match-by-match history. Unmatched players keep their original group. Percentiles and model cohorts still use those original groups.

The pitch shows the tactical role of each slot. Candidate lists prioritize the exact role, then related roles like left backs for left wing-back, then other eligible players from the original or primary position group. The selection header shows the player’s own role. Stable slot identifiers keep earlier squads readable.

## Role-specific analysis

Select a position to switch the directory between attacking, passing, defending and goalkeeper columns, or choose the view independently. Open a profile for season totals alongside per-90 counts. Percentages keep their original scale. The selected player's tactical role determines the six radar axes for both players. Percentiles measure the share of other players in the same broad statistical position beaten on each metric, excluding missing observations. Lower goals conceded per 90 is better. Activity volume also reflects tactics and opportunities.

In-season similarity uses the selected player's axes and at least four shared percentiles. Results can differ when the reference player changes. Cross-league recommendations and valuation peers still use the original six-feature model. The separate FPL snapshot retains its fantasy stats.

Completed passes divided by attempts gives completion percentage. Defensive actions sum tackles, interceptions, blocks and clearances. Tackles won are a subset and are not added twice. Line-breaking passes are unavailable. Progressive passes, completed passes into the final third and key passes remain separate stats.

To regenerate details.js, run node import-details.cjs after building europe.js. Download big5_player_{passing,shooting,defense,misc,keepers}.rds from the [worldfootballR release](https://github.com/JaseZiv/worldfootballR_data/releases/tag/fb_big5_advanced_season_stats) and remove the big5_player_ prefix locally. For 2024–25 the defense, misc and keeper tables stop early. Instead use [this FBref export](https://github.com/Math15681/Ballon-d-Or-Predictor-2024-2025-/blob/HEAD/players_data-2024_2025.csv) as season25.csv. The join requires identical player name, club and minutes. Thirty unmatched records show dashes for unavailable data. When core metrics are missing the radar uses passing data instead.
The European explorer offers 56 sort choices across all four stat groups. Choose a metric to show its values in the highlighted column. Counts support both season totals and per-90 rates. Goals conceded sorts ascending. Missing values come last.
