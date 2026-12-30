# Hero Academy Reborn — playable prototype

A working vertical slice: loads a real challenge XML file, renders the
board, and lets you select/move/attack dark elf units against the
preplaced human targets, tracking AP and KOs per the puzzle's win/loss
script. See `re/README.md` for the reverse-engineering this is built on.

## Legal

An unofficial, non-commercial fan remake. It isn't made by, affiliated
with or endorsed by Robot Entertainment, Inc., which made Hero Academy. The
original game's art, animation, sound, music, fonts, text and data (kept
under `Payload/` and `HeroAcademySteam/`) belong to Robot Entertainment and
the others [LEGAL.md](LEGAL.md) names, and this project's license doesn't
cover them or anything else in those two folders. The code and documentation written
for the project are © 2026 Rani0310, under the GNU AGPL v3 or later
([LICENSE](LICENSE)).

[LEGAL.md](LEGAL.md) is the full notice. The game shows the same text at
`legal.html`, through the home screen's Legal link, and
`client/src/test/pages.test.ts` checks the two say the same thing, so a
change to one goes in both.

## Run it

TypeScript across three npm workspaces (`rules/`, `assets/`, `client/`),
plus a fourth, `server/`, for accounts (see "Sign-in server" below; the
game never needs it to play). Compiled with `tsc` - no bundler; the browser resolves `@heroacademy/rules`
and `@heroacademy/assets` via a native import map in `index.html`,
everything else is plain relative ES module imports.

```
cd HeroAcademy          # repo root
npm install
npm run build -w rules
npm run build -w assets
npm run build -w client
python3 serve.py
```

Then open http://localhost:8420/ in a browser.

Use `serve.py`, not plain `python3 -m http.server` - the latter serves
the _entire_ repo (including `re/`'s notes and everything else under
`Payload/itactics.app/`) to anyone who requests it, and binds to every
network interface by default, not just this machine. `serve.py` is a
small stdlib-only wrapper that only serves the compiled output
(`client/dist/`, `rules/dist/`) plus the exact data files `config.ts`
fetches (see "Where the data comes from" below), and only accepts
connections from localhost.

### On a phone

```
python3 serve.py --lan
```

`--lan` binds every interface instead of just localhost and prints the
URL to open on the other device (`http://<this machine's IP>:8420/`).
Both devices need to be on the same network, and macOS will ask to allow
incoming connections for Python the first time. The allowlist still
applies, but everything it covers is now fetchable by anything else on
that network - so use it on a network you trust, and stop the server
when you're done. It is off by default for that reason.

#### Add it to the home screen

In a normal Safari tab the address bar and toolbar stay put, and no
amount of CSS will hide them - Safari only collapses them when you
scroll a scrollable page, and these are fixed `overflow: hidden`
layouts with nothing to scroll. To play full-screen, open the page on
the phone and use Share -> _Add to Home Screen_, then launch it from
that icon: iOS honours the `apple-mobile-web-app-capable` meta in the
page `<head>` and opens it with no browser chrome at all.

`manifest.webmanifest` is what keeps it full-screen once you start
_navigating_. The `apple-mobile-web-app-capable` meta is a bare on/off
flag with no notion of which URLs belong to the app, so iOS treats each
`window.location.href` to another page as leaving it and draws an
address bar over the top. The manifest's `"scope": "/"` says the whole
site is the app, and the bar stays away. Any new page needs the
`<link rel="manifest">` too, and anything served from outside `/` would
fall out of scope.

Two things worth knowing:

- iOS reads the manifest and those meta tags **once, when the icon is
  created**. If you change them, delete the icon and re-add it or
  nothing happens.
- There is no browser back button in that mode, so navigation has to be
  in-page. Every screen has its own: the menus draw theirs in the header
  bar, and the board draws one in its top-left corner - the same
  `UI_BackButton` art at the same size, where the iPad app has it, drawn
  on the canvas with the rest of the in-game chrome (see `render.ts`). Where it goes is `<body data-back="...">` on
  the page, read by `dom-ui.ts`'s `backHref()`. Keep it that way for
  any new screen, or it becomes a dead end that can only be escaped by
  force-quitting.

Every page also sets

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, viewport-fit=cover"
/>
```

which is what makes them lay out at the phone's real width - without it
mobile Safari assumes a 980px desktop page and scales the whole thing
down to a small unreadable column. `viewport-fit=cover` additionally
lets the art run under the notch and home indicator. Nothing currently
needs `env(safe-area-inset-*)` padding to stay clear of them: every
screen letterboxes a 4:3 box inside the window (see "One screen"
below), and on a phone - portrait or landscape - the margins that
leaves are far wider than anything the device reserves. A screen that
ever runs edge to edge would need that padding, or its corners end up
underneath the notch and the home indicator.

### One screen

Every screen of the app (`index.html`: the home screen, the challenge
menus and the board) is laid out in one box, and the dev rigs' pages
build theirs the same way, so they are indistinguishable in size: a
1024x768 box - the resolution every one of these assets was drawn for -
centred in the window over the same flat `rgb(70, 69, 63)` surround,
sized with

```css
aspect-ratio: 1024 / 768;
height: min(100%, 75vw);
width: auto;
```

`height: 100%` on its own would make the box 4/3 as wide as the window is
tall, which overflows a portrait phone, and clamping that with
`max-width` does not give the aspect back - it leaves a box drawn at the
window's own shape (which is how the board art came to be stretched tall
on a narrow window). `75vw` is the height that exactly fills the width at
4:3, so `min()` takes whichever constraint bites first and the screen
keeps its shape either way.

The box declares `container-type: size` and each screen in it gets one
design pixel, `--u: calc(100cqw / 1024)`, so every asset is placed at
its own pixel size in that 1024x768 space and the whole composition
scales as one. Sizes in those stylesheets are therefore the numbers in
the source art, and the same number means the same thing on every
screen - the board's dialog and its own back button
(`render.ts`'s `BACK_BUTTON_DESIGN`, which converts into the canvas
buffer) are placed in that space too, so the button lands exactly where
the menus' does.

## Where the data comes from

`client/src/config.ts` points straight at `Payload/itactics.app/` for
`database.xml`, `settings.xml`, and puzzle files - there's no copy and
no symlink. `Payload/itactics.app/` is the original extracted app
bundle; this project treats it as a read-only assets/resources folder
rather than duplicating anything out of it. One canonical file, no risk
of the game and the source data drifting out of sync.

Unit _art_ is the one exception: `client/src/puppet-loader.ts` points at
`HeroAcademySteam/data/` instead, the Steam build's extraction - it's the
only one of the two bundles with `-hd` texture variants (`Payload/`'s iOS
extraction only ships SD). The `.Puppet`/`.PuppetAnim` files themselves
are byte-identical between the two builds (checked directly), so this
only affects which texture set gets loaded, not the animation data.

### The cursor

Every screen uses the Steam build's gauntlet cursor, and that is the one
asset that isn't a file in either bundle: it's a Win32 cursor resource
compiled into `HeroAcademy.exe` (`RT_GROUP_CURSOR` 113, 32x32, hotspot at
the fingertip, top-left). `re/scripts/extract_cursor.py` pulls it out into
`HeroAcademySteam/data/Extracted/Cursor.png`. `data/Extracted/` is the
one folder under the Steam extraction holding files that didn't ship.
Everything else there is exactly as it came, but for the Shardbound's, the
Wildwood's and the Sunscour's files (below), and the folder's own
`README.md` lists what each file was derived from.

The original only shows it on its splash screen and popups; its main
window and board view register the stock arrow. The remake uses it
everywhere instead, and like the original never swaps it on hover, so
the pages set it once on `html` and no element sets its own.

### The Shardbound

The Shardbound are the remake's own seventh team, not one of the original
game's: heroes from the other academies turned to crystal. They're in the
game's own data files like any team - `civs.xml` (`shardbound`),
`database.xml` (the `sb-` entities), `settings.xml` (two auras) and the
English `Localizable.strings` - each under a comment saying so.

Their team bonus is Resonance: 10% Defense and Resist for each Shardbound
ally or friendly crystal on the eight squares around a unit, up to 30%
(`resonanceBonus` in `rules/src/buffs.ts`). Three more of their rules are
the remake's own too, two of them from data the original has and never uses:

- a buff that changes how far attacks reach (`target="AttackRange"`, from
  the cut `swordGirlDebuff`);
- gear that sends back damage from range only (`target="RangedSpikes"`,
  from the cut `blastPlate`);
- a spell that pulls: a power whose `knockback` is below 0.

Their art is made from the shipped teams' by
`re/scripts/build_shardbound.py` (needs Pillow and numpy), into
`data/Civ/Shardbound/` and `data/UI/SB-*`. Change the script and rerun it
rather than editing the pictures. Every unit plays the clips of the hero it
was made from, so it moves as that hero does.

To try them: `sandbox.html?id=sandbox-shardbound`,
`sandbox.html?id=sandbox-attacks-shardbound`,
`heal-sandbox.html?id=sandbox-heal-shardbound` and
`deck-sandbox.html?civ=shardbound`.

### The Wildwood

The Wildwood are the remake's own eighth team: a forest that fights back.
They're in the same data files as the Shardbound - `civs.xml` (`wildwood`),
`database.xml` (the `ww-` entities), `settings.xml` (four auras) and the
English `Localizable.strings` - each under a comment saying so.

Their team bonus is Second Growth: a Wildwood hero left lying, neither
revived nor stomped, leaves a Sapling where it fell when its body's time
runs out. A Sapling is a blocker (300 HP) that heals its side's units on
the eight squares around it for 100 as that side's turn ends; more than one
adds up. The rules are in `rules/src/growth.ts`, and the tags they read are
the remake's own, not the original's:

- `<Sprouts>`: what a body grows into. On a unit, its own body; in a
  `<BuffInfo>`, any enemy that falls with the buff on (the Sporecap's
  spores); on a power, every body in the blast (Wild Growth);
- `<Regrowth>`: the HP a unit gives its neighbours as its turn ends. As a
  buff's stat, what its wearer gets back;
- `<DeployOnto>`: a unit that can also be deployed onto one named type of
  its own side (the Elder Oak, out of a Sapling);
- `<OnlyType>`: an ally ability that works on one named type (Foxglove, who
  trades places with a Sapling anywhere on the board);
- `IncludesSelf`: an aura its own unit has too (Thornhart's Spikes).

Their art is made by `re/scripts/build_wildwood.py` (needs Pillow and
numpy), into `data/Civ/Wildwood/` and `data/UI/WW-*`. The heroes are put
together from the shipped teams' parts, repainted and added to; the
Sapling, the auras and the spells are drawn from nothing with
`re/scripts/ink.py`. Change the script and rerun it rather than editing the
pictures.

To try them: `sandbox.html?id=sandbox-wildwood`,
`sandbox.html?id=sandbox-attacks-wildwood`,
`heal-sandbox.html?id=sandbox-heal-wildwood` and
`deck-sandbox.html?civ=wildwood`.

### The Sunscour

The Sunscour are the remake's own ninth team: desert animals, and what
answers their drums. They're in the same data files as the other two -
`civs.xml` (`sunscour`), `database.xml` (the `sc-` entities), `settings.xml`
(three auras) and the English `Localizable.strings` - each under a comment
saying so.

Their team bonus is Glint: a Sunscour hero whose attack damages a crystal
deals 50% more with the next one, and their eyes burn gold until then. They
can strike their own crystals for it, which take a quarter of the hit and
always keep at least 100 HP. The rules are in `rules/src/sands.ts`, and the
tags they read are the remake's own, not the original's:

- `<Glint>`: the buff a unit gets for damaging a crystal. The eyes are the
  `Glint` category in the heroes' puppets, which the buff's
  `<EquipCategory>` switches on as a helmet's would;
- `<Hatches>`: what comes up through a unit as the other side's turn ends
  (the Buried Drum's Wyrm). It first hits that side's units in the drum's
  `<AOERadius>` with the drum's `<Power>`, but no crystals. So a drum stands
  for one whole turn of the opponent's, who can break it;
- `<DeployNear range="3">`: a unit that can only be deployed that close to
  one of its side's of the named type (the drum, to a Drummer);
- `<Commands/>`: a buff that has its wearer move or attack once for the
  other side, until the turn ends (the Whisperer's hold). It's worked out
  as if the wearer were on that side, with everything it carries, and costs
  that side the usual AP. It can't heal or use an ability.

`untargettableAtRangeIfAlive`, the TF2 spy's cloak, works on a buff too: the
Siltblade digs in as his turn ends (`<AutoAttach>`, the sniper's crouch).

Their art is made by `re/scripts/build_sunscour.py` (needs Pillow and
numpy), into `data/Civ/Sunscour/` and `data/UI/SC-*`. The heroes are put
together from the shipped teams' bodies under heads of their own; the Wyrm,
the drum, the auras and the spells are drawn from nothing with
`re/scripts/ink.py`. Change the script and rerun it rather than editing the
pictures.

To try them: `sandbox.html?id=sandbox-sunscour`,
`sandbox.html?id=sandbox-attacks-sunscour`,
`heal-sandbox.html?id=sandbox-heal-sunscour` and
`deck-sandbox.html?civ=sunscour`.

## Screens

The home screen and the challenge menus are screens of one page,
`index.html` (`client/src/app.ts`), on a stack like the iPad app's
navigation controller (`screen-stack.ts`; see `re/README.md`'s "iOS
screen navigation"). The two screens slide side by side as one strip, the
way iOS 5 and 6 drew it: opening a screen brings it in from the right as
the one it came from goes out to the left, and going back runs the strip
the other way, bringing back the screen underneath just as it was left.
The slide stays inside the 1024x768 box.
The iPad app never defines its own animation - the look is iOS's, so its
timing (`SLIDE_SECONDS`, 0.5s) is matched by eye. The title theme plays
while the home screen is showing and on through settings and Customize, stops as home is
left for anywhere else, and starts from the beginning again on coming
back - or straight away, when settings' Sound is turned back on. Each screen has its
own address (`routes.ts`): `index.html`, `index.html?screen=games`,
`index.html?screen=settings`,
`index.html?screen=customize`, `index.html?screen=customize&section=color`,
`index.html?screen=customize&section=avatars` (and `&pack=<inventoryID>`),
`index.html?screen=challenges`, `index.html?screen=challenges&pack=<slug>`,
`index.html?screen=board&pack=<slug>&id=<puzzle>`. Each is a history entry, so
the browser's back and forward move through the stack like the screens'
own back buttons do, and a reload or a bookmark opens the same screen.
Opened straight onto a division, its back button goes up to the list of
divisions. `challenges.html` only redirects old links to the same
screen. The board is a screen of the stack too - see below.

- The home screen - recreated from the original's actual art
  assets (`MainMenuScreen_TF2.png`, `HeroAcademyLogo.png`, the menu
  button graphics, etc. - all fetched straight from `Payload/itactics.app/`,
  same no-duplication approach as the data files). "Challenges" opens the
  challenge menu (no account needed). "Play!" opens your games, signed in;
  signed out, it brings up the sign-in server's page first, with no screen
  in between, and opens your games once you've signed in. The gear in the
  bottom-left corner opens settings: Create Account and Login (the
  sign-in server's page, opening on signing up and signing in), or Log
  Out once signed in, and Sound: ON/OFF, which silences everything at
  once and is kept on the browser. "Customize" opens the Customize menu
  (below), signing in first as Play does; "Training" shows a "not built
  yet" toast. Signed out, your games' address and Customize's open the home
  screen instead (the sign-in window can only open for a press).
- The games screen (`games.ts`) - the original's GamesViewController at
  its iPad layout, read out of the iOS binary: "<nickname>'s Games" in the
  header, and the games list. Each time the screen comes up it fetches the
  player's games from the games server behind "Retrieving Games", as the
  original does, and lays them out in its three sections, each with its
  tab: "Your turn" (those games, then "Create Your First Game" for a player
  with none, "Start a Game!", and "Customize Your Team" for a player with
  some), "Waiting" and "Completed". A game's row is drawn as the
  original's: both teams' symbols (civs.xml's emblemImage, or the "?" for
  a player who hasn't picked yet) with "VS", the opponent's name (shrunk
  to fit if it's long) and avatar, "ready to attack" or "impatiently
  awaiting", when the last move was in the original's words ("About an
  hour ago", "3 days ago") and when the game was made. Each row's art
  depends on its place in its section and whether it's the player's turn.
  Each player is shown as their avatar (tapping your own opens
  Customize's Avatars, as in the original), in the
  colour they've picked for their side: the game's creator is home, and
  the invited player away (the original keeps a home and an away
  colour, `LocalPlayerHomeColor` and `LocalPlayerAwayColor`). Create Game (in
  the header, and "Create Your First Game" and the Create Game in "Start a
  Game!") opens Create Game, below. Tapping a game fetches it behind
  "Loading Game..." and opens its board with the original's battle cry
  (`gotoGame`): the game's board, the player's team, and the tiles the
  server dealt them (`?screen=game&id=<id>`, whose back goes to the
  games). Its last turn plays back first, whoever took it, as the
  original's does every time a game's board opens (re/README.md "The
  replay"): the board goes back to how the turn began, the dock, the
  door, the wheel and Submit make way for the film strip (245 points in,
  25 up) and fast-forward (76 in, 26 up, where the wheel was), and once
  the board's all the way on screen the turn's actions play one after
  another, with everything they show and sound, each starting once all
  the last one set off has played out (its clips, falls, numbers, health
  bars, effects and smoke - a little later than the original, which
  moves on as the acting unit finishes: the user's call, so nothing's
  cut short); then the board goes down as the turn left it, the dock and
  the rest back. A tile swapped through the door shows as the original's
  "Swapped an item!" in the middle of the screen, with the door's sound
  and never which tile; the player who swapped it sees none. Fast-forward skips what's left; nothing else on
  the board answers a press meanwhile but back. A turn that did nothing
  has nothing to play: its board just goes down. While a player's signed
  in, the game watches all their games on the server (one wait at a
  time, asked again as each answers), where the original heard of them
  through Apple's pushes (`handleNotification:foreground:`). Whatever
  screen they're on hears of each change: the games list shows the games
  as they now stand at its next look, every 5s (the original's
  `checkForPushNotification` timer), skipping a look straight after the
  list was scrolled; a board whose opponent has taken
  their turn opens its game again in its place, with no slide, behind
  "Loading Game...", to play it back (the original's board calls
  `gotoGame` for a push about its own game), and one whose game is over
  (an invitation turned down, say) gives way to the games list. A wait
  that fails asks again 5s later; signing out stops it. As in the
  original, the board never turns round: home's units are on the left, away's on the
  right, each in their player's colour, and only "You" moves, onto the player's own banner; the
  away player plays side 1, deploying on the right. On the player's turn
  they get a fresh turn's AP; on the opponent's, the board shows the AP
  the opponent had left, Submit is greyed, and the board is only to look
  at. Its Submit, bottom right where the original's sits
  (41 points in, 25 up), is greyed on the player's turn until the turn has
  done something that still stands - undone back to nothing, it's greyed
  again - as the original's is (`0x481210`, its "acted this turn" flag);
  lit, it plays its battle cry and asks to confirm ("Submit
  Turn" or Cancel, with "You have unspent action points!" when there are;
  a turn that wins the game asks "Submit Victory!" or Cancel with no
  warning, the original's bare base popup, the board telling from its own
  units, the player's rack and chest, and the server's word on whether the
  opponent still holds a unit - rules' `winnerOf`):
  confirmed, the turn ends (charges grow back, the turn's combo debuffs
  come off, nothing left to undo) and goes to the server behind
  "Submitting...", with what it did in order (each deploy by its slot,
  tile and square, each move, attack, heal or ally ability by the squares
  its unit stood on and aimed at, each swap through the door by its slot
  alone, so the tile stays private; an undo takes its action back off),
  for the opponent's game to play back; the topped-up rack comes out of
  the door, and Submit
  greys out with the board only to look at - and when the server says the
  turn won the game, the board celebrates there and then (see "Winning
  and losing"). Out of AP, Submit's glow
  pulses, as the original's does. On the opponent's turn (once a turn's
  sent, or opened on theirs), if another of the player's games is on
  theirs, Next Game stands in Submit's place instead (the original's
  `0x481210`, counting games with `0x419ee0`): `UI/NextGameButton.png`
  with "Next\nGame" over it in the HeaderFont, size 32 shrinking to 8 to
  fit the plate less its insets, in (210, 220, 210). Let go on it, it
  sounds `Generic_Push_Button` and opens the player's first game on their
  own turn, in their games as last heard from the server (`0x419cf0`; an
  invitation to answer counts), behind "Loading Game...", in the board's
  place. If the server says that game isn't on their turn any more (the
  page's games can be behind), it isn't opened: the next one's tried. A
  game that comes round to the player while the board's up puts Next Game
  up there and then, and it goes down again once there's none left. A send
  that fails asks again, saying why - unless the turn turns out to be on
  the server after all, only its answer lost, when the board goes on as if
  it had been answered (`submitOnlineTurn`). Opening a game and sending a
  turn are given up on after a minute (`REQUEST_LIMIT_MS`). Not built yet: the confirmation's "Submit With Taunt" (taunts),
  its grow-in, and the in-game menu's Replay to watch the last turn
  again. An invitation the player hasn't answered opens the
  team picker in its invitation form instead (the original's
  `gotoAcceptScreen`): titled "Invitation", headed "<name> has invited you
  to play", with Accept! (behind "Accepting") and Decline (behind
  "Declining", with no question asked), both going back to the games, and
  the line under it counting the other games with that player. A won
  game says "you defeated" to its winner and "you were defeated by" to
  the other player; a declined one, "your invitation was declined by" or
  "you declined to compete with". A won game opens its board on nobody's
  turn (the original's turn check, `0x45a780`, wants the player's status
  1, and a finished game's is 2): its last turn played back, then its
  ending, the player's victory or defeat; a board up on the opponent's
  turn when they win it opens again the same way. Once a finished game's
  board shows its ending, Rematch stands over Submit (the original's
  `0x481210`): `UI/RematchButton.png` centred 41 points in and 65 up, with
  "Rematch" over it as Next Game has its words (insets of 1 point each
  side and 4 top and bottom), and over the celebration (z 1001 to its
  1000); its glow, `RematchButton01Overlay.png`, shows nothing for 3s,
  fades in over a second, then pulses down to half and back, 0.8s each
  way. Let go on it, it sounds `Generic_Push_Button` and puts the team
  picker over the board in its rematch form (the original's
  `gotoRematchScreen`, type 5): titled "Rematch", headed "Invite <name>
  to play again", with Rematch! (behind "Creating", a new game with that
  player, then back to the games) and Cancel (back to the board). Once
  the board is left, whether for the picker or by going back, its
  victory or defeat theme stops, and it stays off even when Cancel
  brings the board back. The original plays the theme on under the
  picker; this is a deliberate change. A
  declined game and the other
  buttons show a "not built yet" toast; Customize Your Team opens the
  Customize menu (the original's StoreViewController, the same screen as
  the home screen's Customize). Not
  built yet: the original keeps a section's tab in sight as the list
  scrolls, and says how a game given up ended (until the server records
  that, such a game says "not sure what happened with", the original's
  words for an ending it doesn't know). The one addition is a small
  "Legal" link in the bottom-right corner (the logo's margins, mirrored),
  which opens `legal.html`, the project's legal notice: a plain page of
  its own with a link back, which loads none of the original's files.
- Create Game (`create-game.ts`) - the original's
  SelectGameTypeViewController at its iPad layout: its nib's rows ("By
  Username:" with a field, "Search:" Random Opponent, "Friends:" Facebook,
  each with its picture), placed as the iPad's hackyIpadScale places them,
  under a NavBar titled "Create a Game". As in the original, typing a
  nickname and pressing Go (or Enter) puts up "Validating Nickname..." while
  the games server is asked whether there's such a player, and says why not
  if there isn't ("Invalid player name.", "You can't start a game with
  yourself.", or that the server couldn't be reached), or opens the team
  picker for that player, below. Random Opponent opens the same picker
  for whoever turns up. Facebook says it isn't built yet; the original's fourth row, Pass and Play, is hidden in
  its nib and left out.
- The team picker (`select-team.ts`) - the original's
  SelectTeamViewController at its iPad layout (its nib, hackyIpadScale's
  shifted fit, then viewDidLoad's moves down): "Start game with
  <nickname>", both players' avatars, and a strip of the teams' emblems
  (civs.xml's largeEmblemImage) to drag sideways, one page each, with
  Random in the middle of the list and the strip starting on it. As it
  moves, each emblem is scaled by how far it is from the middle (1.4 there,
  0.8 from 90 pixels away, updateInfo:'s curve), "Selection:" names the
  picked team (the string table's Civ_<team>_DisplayName), Team Page goes
  dim for Random, and a tap on an emblem brings it to the middle. The Buy
  button shows the bought tick, as every team is owned here. The line under
  it counts the player's unfinished games with that opponent. Create!
  puts up "Creating" while the server starts the game - with a team picked
  at random for Random - then goes back to the games screen, as the
  original's gameCreated does. Cancel goes back to Create Game. For a
  random opponent it's headed "Find a random opponent", with the
  original's unknown avatar, no games line, and Search! for Create!: that
  puts up "Searching", then goes back to the games screen - straight on to
  the new game's board if another player was waiting, or with the new game
  waiting among the others if not (the original's alert for that is left
  out, the user's call).
  The games screen's Quick Game opens that picker too, as the original's
  does, and Cancel then goes back to the games. A player can wait for any
  number of opponents at once (the user's call: the original allowed one),
  each wait a row under "Waiting" against a "Random Opponent", with the
  original's unknown avatar and symbol, until someone turns up. Tapped, it asks "Stop looking for an opponent?",
  with Cancel Game and Keep Waiting: ours, as the original couldn't stop
  waiting, in its art and laid out as its Submit confirmation. How the
  strip settles on a page, and how fast a flick has to be to move on one,
  are UIKit's own scroll view in the original, so those are a stand-in.
- Customize (`customize.ts`), in levels: the original's four
  sections (Heroic Teams, Avatars, Uniform Color, Taunts) over the gift
  shop art, its buttons laid out as on the iPad (re/README.md "iOS
  Customize screen"); Uniform Colors, laid out the same way ("iOS
  Uniform Colors screen"), where the player picks a home and an away
  uniform out of PlayerColors.xml, each swatch tinted the way the units
  are; and Avatars ("iOS Avatars screens"), AvatarPacks.xml's 22 packs in
  a list, each opening Select Avatar, where the player picks one of its
  avatars. The original sold most of the packs; here every one is
  available. The other two sections show a "not built yet" toast. Only a signed-in player gets here - the home screen's
  Customize signs in first, as Play does, though the original's doesn't
  ask - as the picks are kept on the games server (see "Team colours").
  Opened from the home screen, the title theme plays on (the
  original's storeButtonPressed doesn't stop it); opened from the games
  list, its back goes back there.
- The challenge menu, in two levels. The first lists the eight divisions
  (Tutorial, Meet the Council, the four other teams, Meet the Shaolin, and
  the Challenge Collection) with a beaten/total tally on each; picking one
  slides in that division's challenges, each of which opens its board. Only
  the built divisions (Meet the Council, Meet the Dark Elves, Meet the
  Dwarves - `BUILT_PACKS` in `challenges.ts`) open; the rest have a
  padlock in place of their checkmark and show a "not built yet" toast,
  like the home screen's unbuilt buttons. Both the divisions and their
  contents come from `challengesCategories.xml` - the same file the original
  game groups its challenge menu with - so neither the grouping nor the
  ordering is hardcoded here.

  The grouping needs no massaging: the iOS build's copy of that file already
  lists the seven packs separately. It is the Steam copy that runs them
  together - Steam has no storefront, so it folds the paid pack into "Meet
  the Shaolin" and the tutorials into "Meet the Council", leaving two
  categories named `"<A> & <B>"` (and, in doing so, an unescaped `&` that
  makes the whole file invalid XML). So this is the one game-data file read
  from `Payload/itactics.app/` rather than the Steam extraction - the
  "Steam is canonical" rule elsewhere is really about not keeping two copies
  of a byte-identical file, and these two are not identical. The tutorials
  are not a pack in either copy; they have their own file
  (`tutorialsCategories.xml`, Steam's copy, which adds `puzzleX`), and it
  becomes the first division.

  A pack with a `SKU` (the original sold it separately) is drawn with
  `PuzzleBarPaid`, the gold-framed variant of the row art the original ships
  for exactly this. It is the same row shape as the plain bar, so the
  completion marker and the tally stay where they are on every other row -
  only the frame and the lettering change. (`PuzzleMarker-Locked` exists
  too, the original's padlock for a pack you haven't bought. The Steam
  build has no storefront and the pack is simply owned, so here it marks
  the divisions that aren't built yet instead.)

- The board - the actual playable board, a screen of `index.html` like
  the menus, at `index.html?screen=board&pack=<slug>&id=<puzzle>` (e.g.
  `id=challenge042`, defaulting to `challenge000` when there's none).
  `pack` is the division it was picked from, which its back button, and
  the "Back" a win offers, slide back out to. Picking a challenge builds
  its board behind the iPad app's own "Loading Game..." indicator
  (`loading-hud.ts`), up over the list, and only then slides the finished
  board in - the iPad app builds its board before the push too (see
  re/README.md "iOS board loading"), though it shows nothing while it does.
  Opened straight from its address, a board loads behind the same
  indicator. "Next Challenge" loads the next board behind it too, up over
  the finished one, then puts it in that one's place with no slide and in
  the same history entry, as the iPad app does - so back from the new board
  goes to the list, not to the challenge just beaten.
  `challenge.html` only forwards old `?id=` links here, with no division,
  so their back button goes to the list of divisions.

  A two-player match's board is the same screen, at
  `index.html?screen=match&board=<n>&team=<civ>`: `board` is one of the
  seven boards in `gameboards.xml` (0-6, in the file's order; 0 when left
  out) and `team` a `civs.xml` name (`humans`, `darkelves`, `dwarves`,
  `orcs`, `tf2a` or `shaolin`; `humans` when left out). It sets up both
  sides' crystals, the premium squares and both deploy zones, and deals
  the team's opening rack from its deck. So far only the first player's
  first turn can be played: the other team, End Turn handing over and a
  winner are the next rounds, and nothing in the menus leads here yet.
  Its back button goes home.

  The screen is nothing but the board, letterboxed in the same 1024x768
  box as the menus (see "One screen"): no title, no
  AP/KO line, no log pane. Those were scaffolding from before the board
  drew any of its own interface, and everything they showed is on the
  board now (action points on the wheel, damage in the health bars and
  flyouts) or in the console (`DomUI.log`'s play-by-play, which is a
  developer's readout, not the player's). The dev rigs below keep their
  own controls, since that is what they exist for.

  The one piece of interface left outside the canvas is the dialog the
  challenge's goal and defeat text goes in. It is dressed like the rest
  of the game rather than like a browser prompt: the original's own
  message panel (`TutorialScreen_BG`) and button art (`Button-186`),
  lettered in the menus' Blambot face and sized in design pixels, so it
  scales with the board. That art family ships no pressed variant, so the
  button lights up the way the home screen's menu buttons do instead of
  swapping to a texture that does not exist.

- `challenge-list.html` - a plain (unstyled) list linking to every puzzle
  XML file that actually exists, by its display name ("Clear a Path"), for
  browsing/testing puzzles beyond challenge000. Fetches `/api/challenges`,
  a small JSON endpoint `serve.py` adds on top of static file serving
  specifically for this page - it lists `Payload/itactics.app/Puzzles/
*.xml` at request time (pairing each with its `Puzzle_<id>_DisplayName`
  from the recovered `Localizable.strings` dump), so it never needs
  hand-updating as more challenge files get added.

## Code layout

Two npm workspaces:

`rules/` - the pure combat/turn engine, meant to be shared by the
client, a future AI, and a future server. Never imports from `client/`.

| File         | Owns                                                                                                                                                                                                |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`   | `UnitStats`/`GameSettings`/`GridPos`                                                                                                                                                                |
| `state.ts`   | `Board`/`Unit`/`GameState` (plain data) + `createUnit`/`cloneState`/etc.                                                                                                                            |
| `queries.ts` | Movement range, attack range/LOS, damage - pure functions, no DOM                                                                                                                                   |
| `moves.ts`   | Atomic `Move` type + `generateMoves`/`applyMove` for a symmetric 2-player turn (reserved for an eventual `ai/`/`server/` - the puzzle client below doesn't use it, see its own doc comment for why) |

`assets/` - the `.Puppet`/`.PuppetAnim` character-art format, ported from
`puppetLogic/PuppetFormat.java` and `PuppetViewerV3.java`. Pure data +
math, no DOM dependency beyond the `Element`/`Document` _types_ it parses
(fetching and `DOMParser` stay in `client/`, same "one canonical XML
reader" rule `xml-utils.ts` already follows).

| File           | Owns                                                                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`     | `Puppet`/`Part`/`Attachment`/`AnimRef`/`Clip`/`Key`                                                                                                                                                                             |
| `parse.ts`     | XML `Element` -> `Puppet`/`Clip`                                                                                                                                                                                                |
| `sample.ts`    | `sampleClip()` - keyframe interpolation for one bone at time `t`                                                                                                                                                                |
| `transform.ts` | `attachmentTransformOps()` - the draw transform for one attachment, with the conventions `PuppetViewerV3.java` confirmed empirically (Y-flip, rotation sign, offset-after-rotate, etc.) baked in as fixed behavior, not toggles |

`client/` - rendering, DOM, and the puzzle-script DSL. Imports `rules/`
for everything combat-related and `assets/` for unit art.

| File                 | Owns                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.ts`          | Every path/constant, in one place                                                                                                           |
| `types.ts`           | Puzzle-content types (script DSL, preplace, civ info)                                                                                       |
| `xml-utils.ts`       | Generic XML-reading helpers                                                                                                                 |
| `data-loader.ts`     | Turns the XML files into plain JS objects                                                                                                   |
| `puppet-loader.ts`   | Fetches/parses a unit's `.Puppet`+Idle `.PuppetAnim`, samples t=0, resolves textures into a drawable `PuppetPose`                           |
| `puzzle-engine.ts`   | Interprets the challenge's trigger/result script                                                                                            |
| `ending.ts`          | Where a finished challenge can go next (see "Winning and losing")                                                                           |
| `reinforcements.ts`  | What a player's reinforcements list shows: rack and door together, in `database.xml`'s order                                                |
| `text-attachment.ts` | Draws a puppet's `<text>` attachment (the victory/defeat banners) into a canvas                                                             |
| `render.ts`          | Draws a `RenderState` onto a `<canvas>` - reads state, never changes it                                                                     |
| `dom-ui.ts`          | The only file that touches `document.getElementById` etc.                                                                                   |
| `game-controller.ts` | Composes `rules/`'s `GameState` with UI-only state (selection, undo history, loaded puppet poses); the only place that _changes_ game state |
| `main.ts`            | Bootstraps: load data, build the controller, wire up DOM events                                                                             |

`main.ts` is deliberately short - if you want to see how the whole app
fits together, start there and follow the imports outward.

## Sign-in server (`server/`)

Player accounts: an OAuth 2.0 / OpenID Connect sign-in server built on
[`oidc-provider`](https://github.com/panva/node-oidc-provider), keeping
everything in Postgres. Players sign in on its pages and the game gets
tokens back, so the game never sees a password. Playing offline never
needs it.

Players can sign up (email, nickname, and a password typed twice) and sign in on the
server's own pages, and the game gets back a one-time code it trades for
signed tokens. The game is registered as the server's one client: a
public client, so PKCE is required. Because the game is our own app,
players are never asked to approve what it gets. Passwords are stored
only as Argon2id hashes (built into Node, OWASP's settings), and a wrong
email gets the same answer, in the same time, as a wrong password, so
the pages don't reveal who has an account. Nicknames follow the
original's rule: 4-16 letters, numbers, hyphens and underscores.

The pages look like the original's account screens: the menus'
background, the challenge menu's header bar (`HeaderBar-hd.png`: NavBar's
`Header-hd.png` has its shadow cut away for the iPad's wider rails, and
doesn't meet these thin ones), the side rails as the
phones draw them (the inner 32 pixels of `HeaderSiderBar-hd.png`, at its
own size), the welcome page's account button art
(`WelcomePage_AccountButton`), the original's cursor, and its lettering
(Blambot Heavy for headings and buttons, Blambot Light for everything
else, as the original's account screens use it). As on the challenge
menu, the background and header stay put and only the form scrolls. The server serves just those files
itself (`art.ts`, a fixed list, read straight from the repo's
`HeroAcademySteam/` and `Payload/`), so a deploy needs the whole repo,
not only `server/`.

Not yet: limits on repeated wrong passwords, email verification (emails
show as unverified), password reset and 2FA. oidc-provider's development login (which signs anyone in as
anyone) is switched off.

### Games

The same server keeps the online games. So far a signed-in player can
start a game against another player by nickname or against a random one,
and see their games:

| Request                          | Does                                                                                                                                                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /games`                     | The player's games, the latest turn (or newest game) first, and how far along: `{"games", "version"}`                                                                                  |
| `GET /games?after=<n>`           | The same, once any of them has changed past version `n`: held open till then, or 204 after 25s                                                                                         |
| `POST /games`                    | Starts one: `{"opponent": "<nickname>", "team": "<civs.xml name>"}`, and `"rematchOf": "<id>"` for a rematch of a finished game with them                                              |
| `GET /games/<id>`                | One of the player's games, their own tiles, the last turn, whether the opponent holds a unit, and all they have left: `{"game", "tiles", "board", "opponentHolding", "opponentTiles"}` |
| `POST /games/<id>/accept`        | Accepts its invitation: `{"team": "<civs.xml name>"}`, dealing their rack                                                                                                              |
| `POST /games/<id>/decline`       | Declines its invitation: the game ends, declined                                                                                                                                       |
| `POST /games/<id>/cancel`        | Stops waiting in it for a random opponent: 204, the game gone                                                                                                                          |
| `POST /games/<id>/turn`          | Takes a turn: `{"rack", "returned", "board", "actions"}`, topping the rack back up; one that wins ends the game                                                                        |
| `POST /games/<id>/seen`          | Says the player's opened it and seen how it ended (its `notify`): 204                                                                                                                  |
| `POST /matchmaking`              | Finds a random opponent: `{"team": "<civs.xml name>"}`, answering `{"status", "game"}`: `"matched"` or `"queued"`, and the `"game"`                                                    |
| `GET /players/<nickname>`        | Looks a player up before a game with them, as the original's Create Game does                                                                                                          |
| `GET /players/<nickname>/colors` | Their uniform colours, as `GET /colors` has the player's own: a new game's team picker dresses them in their away one                                                                  |
| `GET /colors`                    | The player's uniform colours: `{"colors": {"home", "away"}}`, each a `PlayerColors.xml` name, or null for that side's first                                                            |
| `PUT /colors`                    | Sets them: `{"home", "away"}`, the same way; refused unless each is null or from its own side's palette                                                                                |
| `GET /players/<nickname>/avatar` | Their avatar, as `GET /avatar` has the player's own: a new game's team picker shows it                                                                                                 |
| `GET /avatar`                    | The player's avatar: `{"avatar"}`, an `AvatarPacks.xml` name, or null for the one every player starts with                                                                             |
| `PUT /avatar`                    | Sets it: `{"avatar"}`; refused unless it's in one of the packs                                                                                                                         |

Every request carries the access token the game got from signing in
(`Authorization: Bearer <token>`), and that alone says who the player
is: nothing in a request can name another player's games. Only the
game's own sites (those in `GAME_REDIRECT_URIS`) may call it from a
browser. A game (`games.ts`) is modelled on the original's game records
(`creation_method`, `current_turn_player`, `turn_count`, `is_complete`,
and a team per player): the creator takes seat 0 and the invited player
seat 1, and the invited player moves first (the user's call: the
original's server set whose turn it was, and it's gone); the opponent's
team is empty until they accept: only they can answer, once, while the
game is going. Accepting deals their rack from their team's deck;
declining ends the game with the outcome "declined", and a turn that
wins it with the outcome "won" and its `winner`'s seat. A rematch is a
new game like any other, the one asking in seat 0, that also keeps which
game it's a rematch of (`rematch_of`, migration 9), as the original's
create request says (`wasRematch`, `rematchGameID`): it has to be a
finished game between the same two players, or it's refused
(`not-a-rematch`; the original has no words for that, as its client
only offers a rematch from such a game).

A player whose game was won on their opponent's turn has still to see it
end: their `notify` is set (migration 17; the original's player records
had `notify_own_status_change`), whoever won. The games list keeps that
game in "Your turn", and Next Game goes to it, until they open it. Its
board plays the winning turn back, then the ending (You lost or Victory),
with Rematch and Next Game. Opening it tells the server (`POST
/games/<id>/seen`), and it moves to Completed. Timed-out games aren't
held back like this, as there's no winning turn to play back.

Random opponents (`findOpponent`) are the original's Match/matchmake. A
player who asks joins the game that's been waiting longest for an
opponent; with none waiting, a new game waits for the next to ask. Such a
game (its `creation_method` "matchmade") has the player waiting in seat 0,
with their team picked and their tiles dealt, and no one in seat 1 yet, so
it's in their games like any other, with one entry in its `players`. The
one who joins takes seat 1 and moves first, as an invited player does; both
have their teams, so there's nothing to accept. A player can have any
number waiting, and never joins their own (migration 15; the original's
server allowed one, `AlreadyQueued`). Each counts towards the most games a
player can have going, so there's always room for the match when it comes.
A game waiting never times out, and its first turn has its whole week from
when the opponent joined. The player can stop waiting (`cancelGame`; the
original had no way to): the game ends "cancelled" (migration 16), leaves
their games, and is deleted with the other finished ones in time. Once
someone's joined it's too late (`not-waiting`). A lock lets one player at a
time look for an opponent or cancel, or two asking at once could both be
left waiting, or a game be cancelled as someone joins it.

The board is picked at random from all of `gameboards.xml`'s boards, as
the original's game setup does (`FUN_00477630`). Refusals use the
original's words: "Invalid player name.", "You can't start a game with
yourself.", "Not logged in.". The team names, each team's deck (its
`<tileAllocation>`), the rack size (`settings.xml`'s `<tileRackWidth>`),
whether a side's crystals are one pool (its `<useVictoryHealthPool>`),
the number of boards, and which units keep a side in the game and which
are crystals (`database.xml`'s `<KeepsPlayerInGame/>` and
`<VictoryUnit/>`) are read from the repo's data files (`game-data.ts`),
not copied into the server.

The server deals the tiles, so a player never learns which their opponent
holds: a new game's creator is dealt an opening rack from their team's deck at
random (the rules package's own `refillHand`, with the system's secure
random source), and the rack and what's left of the deck are kept with
their seat. Only `GET /games/<id>` hands them out, and only to that
player (`tiles` is null for a player who hasn't picked a team yet). Their
opponent gets one sorted list of everything left, rack and deck together
(`opponentTiles`, null before a team's picked), which is what the original
shows and doesn't say what's in hand.

A turn (`POST /games/<id>/turn`, on the player's own turn only) carries
the rack as the turn left it, the tiles put back through the door, the
board as the client describes it, and what the turn did, in order (each
action an object, as the client describes it). The tiles put back must
have been in the rack (each no more often than it held it); they go back
in the deck, the rack is topped back up from it at random as the end of
a turn does, and it's the other player's turn. The last turn is kept
for both players (`GET /games/<id>` hands it out as `board`): the seat
that took it, the board as it left it, the board as it began (the turn
before's, or null on the game's first turn, which began on the fresh
board), and its actions, so the other player's game can play it back as
the original's replay does. The server doesn't play the turn itself, so
it takes the board and the actions as the client describes them (the
board must list its units: each one's seat, type, HP and whether it's
knocked out); only the tiles are its own.

Who's won is the server's to say, not the client's. After every turn it
asks the rules package's `winnerOf` - the original's winner check
(re/README.md "Winning a match") - of the board as the turn left it and
both players' racks and decks as it keeps them: a side whose crystals
(the `<VictoryUnit/>` types; every board places each side's into its
pool, and no deck deals one) are down to 0 HP has lost; from the game's
second turn, so has a side with no unit that keeps it in standing on
the board and none in its rack or deck. When someone has won, the game's
over, with the outcome "won" and the winner's seat (migration 8). The
game asks the same of the board before sending a turn, to confirm it
with "Submit Victory!", told by `GET /games/<id>` whether the opponent
holds such a unit (`opponentHolding`).

Every change to a game (started, accepted, declined, a turn taken)
gives it the next number from one sequence (`game_changes`), one change
at a time (a lock held until it's saved, `ONE_CHANGE_AT_A_TIME`), so a
number is never saved after a higher one and missed. If a change's
connection dies half way, the database ends it after 10s
(`TRANSACTION_IDLE_LIMIT`) and the next goes ahead. A player's version
is the highest among their games (0 with none). The
game asks for `GET /games?after=` the version it last had (0 to begin
with), which the server holds open: it answers as soon as one of the
player's games changes (at once if one already has), or with 204 and
nothing after `GAMES_WAIT_MS` (25s, under the half-minute a proxy leaves
a quiet request alone), for the game to ask again. The game gives up on
one still out after 40s (`GAMES_WAIT_LIMIT_MS`: its connection died, in a
sleep say) and asks again 5s later, checking by the clock too as the page
or the network comes back; a token renewal gets 2 minutes
(`RENEW_LIMIT_MS`). A change wakes the
requests waiting on either player through an event emitter in this
server's own memory (the `changes` option), so a second copy of the
server behind the same address wouldn't hear the first's changes:
Postgres's LISTEN/NOTIFY would be the way to share them.

Not yet: Resign.

| File              | Owns                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `config.ts`       | Reads and checks every setting from environment variables                                  |
| `database.ts`     | The Postgres connection pool and transactions                                              |
| `migrations.ts`   | The database's tables, as numbered steps that each run once                                |
| `adapter.ts`      | Where oidc-provider keeps sessions, codes and tokens (Postgres, not memory)                |
| `provider.ts`     | The oidc-provider settings: the game's client, keys, cookies, lifetimes                    |
| `accounts.ts`     | Players' accounts: the sign-up rules, signing in, looking one up                           |
| `passwords.ts`    | Argon2id password hashing                                                                  |
| `interactions.ts` | The sign-in steps: the pages, the forms, and handing results to the provider               |
| `pages.ts`        | The sign-in, sign-up and message pages (plain HTML, no script), in the game's look         |
| `art.ts`          | `/art/<name>`: the few game files those pages use, read from the repo                      |
| `games.ts`        | Games: starting one against a nickname, a player's own games, dealing and their tiles      |
| `games-api.ts`    | `/games`: the games API, its sign-in check and which sites may call it                     |
| `game-data.ts`    | The teams, their decks, the rack size and board count, read from the repo's data files     |
| `app.ts`          | The HTTP server: `/health`, `/art/`, the sign-in pages, `/games`, the rest to the provider |
| `main.ts`         | Startup and shutdown (`npm start` calls `main(process.env)`)                               |
| `keys.ts`         | `npm run keys`: fresh signing and cookie keys                                              |

### Running it locally

No Postgres install needed: `npm run db -w server` runs
[PGlite](https://pglite.dev/) (real Postgres compiled to WebAssembly) as a
local database server on port 5433, keeping its data in `server/.data/`.

```
npm run build -w server
npm run keys -w server     # prints AUTH_SIGNING_KEYS=... and AUTH_COOKIE_KEYS=...
```

Put those two lines in `server/.env` (git-ignored; never commit keys),
along with:

```
AUTH_ISSUER=http://localhost:8430
DATABASE_URL=postgres://postgres@127.0.0.1:5433/postgres
GAME_REDIRECT_URIS=http://localhost:8420/signed-in.html
```

Then, in two terminals:

```
npm run db -w server
npm start -w server
```

http://localhost:8430/.well-known/openid-configuration describes the
server, and http://localhost:8430/health answers `{"ok":true}`.

Then, with `python3 serve.py` running too, open the game and press Play.
The sign-in server's page opens in a window of its own; sign up or sign
in there, and it closes and the game opens your games. It asks every
time (`prompt=login`), so after Log Out the next sign-in can be someone
else. Settings' Create Account opens the window on signing up instead,
with OpenID's `prompt=create` (`provider.ts` adds that step ahead of
oidc-provider's own; signing in instead, from the sign-up page's link,
answers it too).

How signing in works (`client/src/account.ts`): the game opens the window
inside the press (browsers only allow a window for a press) and sends it
to the server's `/auth` with a PKCE challenge and a random `state`. The
server sends the window back to
`signed-in.html`, which hands the code to the game over a
`BroadcastChannel` and closes. The game checks the `state`, trades the
code at `/token` with the PKCE verifier, and asks `/me` for the nickname.
Only the game's own site can call those two from a browser (CORS: the
sites in `GAME_REDIRECT_URIS`). The game remembers who signed in (their id
and nickname, in `localStorage`) until Log Out, and keeps the tokens for
the games server: the access token, good for a day, and a refresh token
that trades for a fresh pair a minute before that runs out (`accessToken`),
so the player stays signed in for 14 days without the password. Each
refresh token works once; one used twice ends that sign-in, so a stolen,
already-used one is no good. Log Out forgets both.

### Settings

All from environment variables (`server/.env` locally). Nothing has a
production default: a missing or malformed setting stops the server at
startup with a list of everything that's wrong.

| Variable             | What it is                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_ISSUER`        | The server's public address. Every token names it, so once players rely on it, it can never change: use your own domain (`https://auth.<domain>`). `http://` only for localhost. |
| `DATABASE_URL`       | A `postgres://` connection string.                                                                                                                                               |
| `AUTH_SIGNING_KEYS`  | The private keys tokens are signed with, as a JWKS (`npm run keys`). Only their public halves are published, at `/jwks`. New keys sign every player out.                         |
| `AUTH_COOKIE_KEYS`   | Comma-separated keys of 32+ characters for signing cookies. The first signs and all of them verify, so a new key goes first.                                                     |
| `GAME_REDIRECT_URIS` | Comma-separated addresses the game may ask to be sent back to after signing in. Any other address is refused.                                                                    |
| `PORT`               | Where to listen. Defaults to 8430; Render sets it.                                                                                                                               |

Everything that must outlive a restart is in the database, never in
memory or on disk: a deploy wipes both. On SIGTERM (what Render sends
before replacing a server) it stops taking requests, lets those in flight
finish, then disconnects.

Its tests start a fresh in-memory PGlite per test file, served over a
real socket, so the code under test goes through the same `pg` driver it
uses in production. No Postgres or Docker is needed, locally or in CI.

## Tests

Each workspace keeps its tests under `src/test/` - one `*.test.ts` per
module, plus shared fixtures/helpers (`test-utils.ts`, `test-helpers.ts`,
`fixtures.ts`) and the ambient shims. They compile to `dist/test/` and run
on `node --test` (no test framework dependency). `client/` tests run
against a jsdom environment set up by `src/test/test-setup.ts`.

- `npm test` - run every workspace's suite.
- `npm run test:coverage` - same, with `--experimental-test-coverage` and a
  hard 100% line/branch/function threshold; any uncovered line fails the
  run and is printed. CI (`.github/workflows/ci.yml`) runs this on every
  push and PR. `--test-coverage-include-all` makes a source file no test
  loads count too, at 0%: without it Node only reports the files a test
  happened to import, and an untested file never shows up at all. Only
  test code is left out (the `*.test.ts` files, their helpers, the
  challenge tests) along with `rules/` and `assets/`'s `*.d.ts`
  declarations, which hold no code. No line of source is excused with a
  `node:coverage ignore` comment either: code no test can reach is changed
  until one can, or removed.

## What works

- Loads and parses the real `database.xml`, `settings.xml`, and a
  puzzle file (the board's `id=`, defaulting to `challenge000`) - nothing
  about unit stats or the puzzle
  setup is hardcoded.
- Draws the puzzle's real board-art image (its `<board><Art>` tag,
  resolved the same way puppet textures are - see `puppet-loader.ts`'s
  `ASSET_ROOT`/`loadTexture`) filling the whole canvas exactly - every
  board-art PNG is 1024x768, and the canvas is kept at that same 4:3
  aspect ratio (see "Full-board responsive layout" below), so this is
  always an exact fit, never cropped or stretched. Falls back to a flat
  checkerboard if a puzzle has no `<Art>` tag or its image fails to load.
  The interactive grid drawn on top of it isn't a plain uniform grid
  either: every tile quad, highlight, and unit position goes through
  `render.ts`'s `#gridToCanvas`, which runs a real measured quadrilateral
  (`BOARD_CALIBRATION`) through a projective transform (`computeHomography`/
  `applyHomography` - the standard "unit square to quad" mapping from Paul
  Heckbert's texture-mapping thesis) instead of dividing the canvas evenly
  - so tiles actually land on the art's own drawn floor squares, trapezoid
    perspective and all, rather than floating over it in an unrelated flat
    grid. This has to be a true projective map, not plain bilinear
    interpolation across the 4 corners: bilinear gets the quad's own outer
    edges right but not its interior, since a real perspective grid
    foreshortens non-linearly toward the horizon while bilinear spaces
    interior points evenly - confirmed visually (overlaying the calibrated
    grid on the source PNGs) once this was switched from the initial
    bilinear attempt to a real homography. See "What's a placeholder" below
    for exactly what's measured vs. still approximate here.
- **Full-board responsive layout**: the board's canvas is sized and
  CSS-constrained (`#board-wrap`, `max-width`/`max-height: 100%`) to
  always show the _entire_ board image at whatever size fits the window -
  never cropped by being too tall, never bottom-clipped by being too wide.
  Since every board-art file shares the same 1024x768 (4:3) aspect ratio,
  a plain CSS max-width/max-height letterbox (no JS resize logic needed)
  keeps the canvas's actual drawing-buffer resolution fixed while its
  on-screen size flexes with the window; `main.ts`'s click handler
  rescales `event.clientX/Y` by `canvas.width / boundingClientRect.width`
  (and the y equivalent) to stay accurate whenever those two sizes differ.
- 9x5 board (from `settings.xml`), units placed exactly per the
  challenge's `<preplace>` list, including `healthFraction`.
- Click a dark elf unit (player 0) to select it: shows its move range
  (BFS over unoccupied tiles) and attack targets (Manhattan range +
  real line-of-sight, blocked by occupied tiles) - see `rules.js`,
  ported from the decompiled algorithms in `re/README.md`.
- Move, then the unit stays selected so you can immediately follow up
  with an attack (matches the original's AP-pool design - move and
  attack are independent 1-AP actions, not a single per-unit action).
- Damage, KO detection/removal, KO counting, AP deduction.
- The puzzle's script DSL is interpreted, not hardcoded:
  `onStart` (welcome dialog), `onNamedTag`, `onKO count=N` (victory),
  `onAPRemaining count=N` (out of action points), `onUndo` - see
  `puzzle-engine.js`. Adding another challenge XML mostly means
  extending the tag vocabulary it handles, not rewriting it.
- Both endings, with the original's celebration puppets and its
  cheer/defeated poses, plus the "you've run out of action points"
  banner and the arrow over the action-point wheel - see "Winning and
  losing" below.
- The player banners across the top: each side's ribbon in its team
  colour, its player's nickname in an online game ("You" and "Opponent"
  in a challenge) and their avatar (a
  challenge has none), a bar for the side's crystals (their combined health,
  moving with each crystal's own bar and pulsing red below a quarter),
  and, while the board is touched, each side's percentage - or, for a
  side with no crystals, how many units it has left. See `re/README.md` "The player banners".
- In an online game, tapping or holding a player's avatar lists the units
  and items they have still to play, in hand and behind the door together,
  as the original does for both players. See `re/README.md` "The
  reinforcements list".
- Touching the board shows every unit's health bar with the banners'
  numbers, and a tap on one of your own units or rack tiles leaves them
  up until the next touch ends, as in the original. See `re/README.md`
  "The touch and the tap hold".
- Once a challenge is won, the board takes no more touches - not the
  units, the rack, the wheel or the back button - leaving only the end
  card's choices, as in the original. See `re/README.md` "The board after
  a win".
- Undo (snapshot-based, not a move-reversal stack).
- Completion tracking (`progress.js`, localStorage-backed): winning a
  challenge marks it complete (on the same edge the celebration starts), and the Challenges menu shows the real
  checked/unchecked marker (`PuzzleMarker-checked-hd.png` /
  `-unchecked-hd.png`) accordingly. The 6 "Meet the X" rows always show
  unchecked - there's no per-civ series to complete yet, so that's the
  honest state, not a placeholder standing in for real progress.
- Real unit art: each on-board unit's actual `.Puppet` sprites, composited
  per-part with the real bone transforms. Looping `Idle` plays continuously
  (`main.ts`'s `requestAnimationFrame` loop calls `GameController.render()`
  every frame; each unit's clip loops on its own duration, not a shared
  clock), and selecting/moving/attacking/getting hit/getting knocked out
  play the real `Select`/`Move`/`Attack`/`Damaged`/`KnockedOut` clips -
  see "What's a placeholder" below for exactly what this doesn't cover
  yet. `Move` needed a real fix, not just wiring: its `BoneRoot` track
  carries no translation (checked directly against `Move01.PuppetAnim`) -
  it's an in-place walk cycle, so the actual tile-to-tile motion is
  `game-controller.ts`'s own position interpolation (`#currentAnim`),
  layered on top of the instant rules-side move, timed by distance
  (straight-line tiles moved) x `MOVE_SECONDS_PER_TILE` - independent of
  the walk-cycle clip's own pace, which always plays at normal speed
  (looped via modulo) regardless of how long the travel takes.
  `Damaged`/`KnockedOut` are both delayed to the attacker's real impact
  frame (`<Tag Type="Attack" Time="...">` inside its own Attack clip, not
  a guess), so the defender doesn't react before the hit visually lands.
  A knocked-out unit stays on screen through its `KnockedOut` fall (which
  does have real `BoneRoot` translation, unlike the others - the puppet
  actually slides/settles as it goes down, sampled the same way as any
  other clip) and then a permanent looping `KnockedOutIdle`, instead of
  vanishing - it's still excluded from targeting/occupancy at the rules
  layer (that was never the issue), just not hidden visually anymore.
  Killing a unit also slows the whole game's animation to half speed for
  the rest of that beat (every on-board unit, not just the one dying -
  see `GameController`'s `#animMs` virtual clock and `KO_TIME_SCALE`),
  matching the original's actual behavior.
- **Team colours**: each side's units, and the tiles on the dock, are drawn
  in that player's uniform colour - the home side blue and the away side
  red by default, which is the pair the original starts every match from.
  The palettes are its own (`PlayerColors.xml`: five home colours, five
  away), and so is the art: a unit's textures ship in pairs, `Foo.png` plus
  a `Foo_Color.png` greyscale mask for the parts of the costume that take
  the team's colour (516 of them across the shipped art, e.g. the Impaler's
  helm, torso trim and shoulders but not its eyes or its harpoon). The mask
  is drawn over its sprite modulated by the colour - literally
  `mask RGB x colour RGB`, alpha untouched, which is what the original's
  fixed-function texture modulate does - so this is the real recolour, not
  a hue shift over the finished sprite. See `player-colors.ts` for the
  palettes and the tinting, and `puppet-loader.ts` for how the masks load
  and where they land in a pose.

  Nothing ships a manifest of which sprites have a mask, so the loader asks
  for each one and accepts the miss, exactly as it already does for `-hd`;
  the request is started alongside the sprite it belongs to rather than
  after it, so in the normal case it costs no round trip of its own.

  Which colour a player wears is kept on the games server, with their
  account (the `player_customization` table, `GET`/`PUT /colors`), so
  their opponent sees it too: nothing is kept in the browser. They pick a
  home and an away colour at `index.html?screen=customize&section=color`
  (see "Screens" above), signing in first. In an online game each side
  wears its player's current pick for their seat - home for the player
  who made the game, away for the one who joined - or, with no pick, the
  first entry of its palette. A challenge is always blue against red,
  whatever the player has picked. The games list draws
  the avatars the same way: the player's own in the tab in their home
  pick, each opponent's in their pick for their seat. So does the team
  picker against a named opponent: for a new game or a rematch, the
  player in their home pick and the opponent in their away pick (asked of
  the server, `GET /players/<nickname>/colors`); answering an invitation,
  the player in their away pick and the one who invited them in their
  home pick. Finding a random opponent, whose seats aren't known yet, the
  player is in their primary colour, their home pick, and the opponent is
  the unknown picture. Uniform Colors shows the player's avatar in their
  home pick too, changing as they pick.

- **Avatars**: a player's avatar goes by its picture's name in
  `AvatarPacks.xml` ("Priestess_v1.jpg"), and is kept with their colours
  (`player_customization`, `GET`/`PUT /avatar`), so their opponents see it
  on the games list, in the team picker and on the board's banners. One
  who's picked none has the Council knight, the first of the pack the file
  marks always unlocked. Each picture has a `_Color` companion, tinted as
  a uniform is. See `avatars.ts`. Not ported: the hats that the TF2
  Variety Pack's avatars put on the player's TF2 units.

## What's a placeholder, not reverse-engineered

- **Board grid calibration** (`render.ts`'s `BOARD_CALIBRATION`): the
  quadrilateral tile positions land on isn't derived from the original
  engine's own formula - `re/README.md`'s "Board tile→screen positioning"
  traced that formula's real _shape_ (a confirmed quadratic row-spacing
  perspective term plus a half-tile center anchor) but hit a wall on its
  exact pixel constants (the last hop from the puzzle XML's
  `gridOffsetX`/`gridOffsetY` to a live on-screen position needs tracing
  through the original's screen-transition/state-machine code, not just
  its XML-parsing/math code - see that section's "Not yet closed" list).
  Rather than keep guessing at that engine-internal math, this instead
  _measures the art itself_: every board-art PNG already draws its own
  visible tile-grid boundary, so a Python/Pillow pass
  (pixel-brightness edge-tracing, cross-checked by eye against annotated
  coordinate-grid crops of the source images) found the real drawn
  quadrilateral's 4 corners directly, in `GameBoard03-hd.png`. Overlaying
  that exact quadrilateral on `GameBoard-hd.png`, `OrcGameBoard-hd.png`,
  `DwarfGameBoard-hd.png`, `GameBoard_Shaolin-hd.png`, and
  `GameBoard_TF2-hd.png` confirmed all of them share the same one
  (same fixed camera/perspective template, only the floor texture
  changes), so `BOARD_CALIBRATION` covers every board with no per-file
  lookup needed. This is measured, not reverse-engineered from the
  engine - it reproduces what the real art looks like, not necessarily
  the original's exact internal math, though the two should be very
  close since both are constrained by the same drawn image.
- **Damage formula**: real, no longer placeholder. Defense/Resist are the
  percent of a hit blocked (`trunc(incoming * (1 - stat/100))`, uncapped
  below, so debuffs that push them negative add damage), and every HP
  change - damage, heals, leech, starting HP - lands on a multiple of 5
  (`roundToFive()` in `rules/src/state.ts`). Recovered from the Steam
  binary's x87 - see `re/README.md` "Damage formula" and `mitigate()` in
  `rules/src/queries.ts`. Still missing: the conditional
  bonuses (backstab, execute, cutdownBonus, assaultBoost, pierce,
  RepeatedAttackBonus, enrage, paladin aura).
- **Dialog text**: real, no longer placeholder. `strings.ts` reads the
  Steam build's `itactics/en.lproj/Localizable.strings` (973 entries) at
  start-up, so challenge goal/defeat dialogs, the challenge-menu division
  names and every puzzle's display name are the game's own copy. Only the
  iOS build ships this as a compiled binary plist; the Steam one is plain
  text, which is why that copy is the canonical one here. It shipped as
  UTF-16LE (what Apple's genstrings writes); every language's copy in the
  repo is converted to UTF-8, text unchanged, so git can show changes to
  them.
- **Art**: real per-unit `.Puppet` sprites, with `Idle`/`Select`/`Move`/
  `Attack`/`Damaged`/`KnockedOut`/`KnockedOutIdle` wired to their matching
  actions/states. The full `Defeated`/`Defeated2..5` vocabulary (distinct
  from `KnockedOut` - both exist in the data) isn't used - only one
  knockout reaction plays, not a set of variants. No upgrade-tier gear
  swapping either (`<Replacement>`/`<OverrideAttachment>` are parsed but
  unused - every part just shows its `defaultAttachment`). A unit type
  whose puppet/texture fails to load isn't drawn at all, and a console
  warning names it - there's no stand-in art, so a missing asset shows up
  instead of hiding behind a substitute.
  - Face swaps mid-clip (e.g. a wince/grimace during Damaged, a dead-eyed
    look during KnockedOut) are wired: `puppet-loader.ts` preloads every
    attachment an `OverrideAttachment` tag can swap a part to, not just
    each part's default, and resolves the active one per frame
    (`activeOverrides()`, ported from `PuppetViewerV3.java`'s
    `activeOverrides()`/`paintComponent()`). This was a real gap the first
    pass at animation missed entirely - only bone transforms were wired,
    so the body posed but the face never changed. Fixed and confirmed
    visually (Fighter's calm idle face vs. its clearly different
    furrowed-brow grimace during Damaged).
  - `Damaged01.PuppetAnim`'s frames also carry `tintRed`/`tintGreen`/
    `tintBlue`/`alpha` attributes (a red hit-flash effect) that neither
    `PuppetFormat.java` nor its TypeScript port (`assets/src/types.ts`'s
    `Key`) parse - only pose and attachment (position/rotation/scale/
    which texture) are wired up so far, not the color flash.
  - `Damaged` is correctly delayed to the attacker's actual impact frame
    (`<Tag Type="Attack" Time="...">` inside its Attack clip - a real
    reverse-engineered cue, 0.76s for voidmonk's 1.08s clip, 0.6s for the
    Fighter's - see `puppet-loader.ts`'s `attackImpactTime`), not fired
    the instant the attack starts. `#currentAnim` needed to distinguish
    "scheduled to start later" from "finished" for this - a delayed
    animation isn't retired to Idle just because it hasn't begun yet.
  - Bare-filename texture paths (e.g. `Shadow01.png`, used by every unit's
    `Shadow` part) aren't resolved - the original engine apparently
    searches the whole asset tree for these; this project's loader only
    tries the asset-root-relative path as authored, so shadows are
    currently just skipped (logged, not crashed) rather than guessed at.
  - `PUPPET_UNITS_PER_TILE` in `render.ts` (puppet-units-to-pixels scale)
    was picked visually, not reverse-engineered - the original's real
    scale factor isn't known.
  - **Facing**: units mirror left/right (`render.ts`'s `#drawPuppet`,
    driven by `game-controller.ts`'s `#currentFacing()`). Each unit's
    "true" rest facing (`teamFacing()`) is fixed by player - the human
    player's team always faces right, the opponent's always faces left,
    regardless of board position (challenge000's player-0 units flank the
    enemy cluster from both x=3 and x=8, so this can't be "whichever side
    of the board you're on"). Mid-Move/Attack, a unit turns to face the
    direction it's actually walking/attacking, snapping back to
    `teamFacing()` the instant that one-shot ends - facing isn't
    persisted state, `#currentFacing()` derives it fresh from
    `#animState` every frame, so undo needs no special handling for it
    either. A purely vertical move/attack (no x change) just falls back
    to `teamFacing()` - the art has no distinct up/down pose. Not
    reverse-engineered - no RE artifact documents the original's facing
    rule (only a generic `setFlipX` symbol turned up, with no captured
    caller), so this is a rule designed to fit, not ported.

## Winning and losing

A challenge ends the way its own script says it does, and both endings
are the original's: the winning side's units drop into their `Cheer`
clip, the losing side's into `Defeated` (anyone already knocked out stays
down), and the screen plays the shipped celebration puppets - a burst
plus a banner, each carrying its own music and sting as `PlaySound` tags
on its `Play` clip, so nothing about the sound is hardcoded here. The
burst plays once and settles into its looping idle; the units keep
celebrating.

Both are the _challenge_ versions, which are not what a live game shows.
The burst is `Effects/VictoryChallenge01` (`Victory01` is the match one),
and the banner is `Effects/VictoryTextProgrammaticChallenge`, which says
just **"Victory!"** where a match says "You are victorious". That
distinction only exists in the puppets that type their line out from a
Localizable.strings key rather than being a picture: the
`*TextEnglish01` files are pre-rendered English art of the _match_
wording, with no challenge equivalent at all. So the banners go through
`text-attachment.ts`, which draws a `<text>` attachment - the key, font,
gradient, outline and drop shadow the puppet asks for - into a canvas the
puppet pipeline then animates like any other attachment picture. Losing
has no challenge-specific banner in the data and uses the match one ("You
have been defeated").

The one thing those `<text>` blocks name that the extraction doesn't
define is the font: `<font type="config" name="victoryEffectFont"
size="victoryEffectFontSize"/>` points at config values that are in
neither `settings.xml` nor `Game.cfg`. The line directly above it in the
same file is the artists' own commented-out literal version -
`<!--font name="BlambotFXProHeavyLowerCapsBB" size="75"/-->` - which is
the menu font this project already loads, so that is what a `config` font
resolves to (`CONFIG_FONT` in `text-attachment.ts`).

The ending waits for the board before it starts. Rules state calls the
challenge over the instant the killing blow resolves, which is well
before anything on screen agrees - the victim's fall has not even begun
(it starts on the attacker's impact frame, and runs in the slow motion
`KO_TIME_SCALE` gives a knock-out). So nothing celebrates until every
knocked-out unit has finished falling and is lying in its
`KnockedOutIdle`: see `#stillDying()`. Cheering over a unit that is still
dropping reads as the game jumping the gun.

Winning ends with a card laid out as the iPad app's is (re/README.md
"iOS end-of-challenge card"): a large **Next Challenge** (**Next
Tutorial** in the tutorials) over a small **Back**, in the game's own
button art (`Button-290`, `Button-186`, lit by their `-Glow` art while
pressed) and its own strings, over the celebration. Both come out of
`challengesCategories.xml` (`ending.ts`), so "next" is the division's own
running order and "back" returns to that division's page of the menu
rather than the top of it. After the last challenge in a division there
is nothing to go on to, so the card has only the small button, which says
**Continue** and still goes back. The card waits
2.5 seconds, which is where the celebration's own sting lands (a
PlaySound tag on its Play clip), so it arrives on that beat instead of
landing on the animation as it starts. A loss gets no card: in the
shipped puzzles losing is a scripted concede rather than a dead end, and
the board's back button is always in the corner.

An online match ends with the same celebration from its own puppets
(the original's `0x481f30`, the same names in the iOS build): a won
match's burst is `Effects/Victory01` - the challenge burst plus its speed
lines, stars and shockwave, with none of its lift - under the banner that
types out "You are victorious" (`VictoryTextProgrammatic`); a lost one's
is a lost challenge's. It starts where the original's `FUN_00482260`
does: as the answer to the winning turn comes back (`0x47e030`), and, for
a finished game's board, as its last turn finishes playing back or is
fast-forwarded (`0x4841ca`) - both told by the server, which decided who
won (`GameController.endMatch`). The winner's units cheer and the
loser's slump, the board's music stops, and nothing on the board acts
again, but there's no card: the board's back button and Next Game still
answer, as nothing in the original's match celebration covers them, and
no challenge is marked complete. Rematch comes up over Submit with it
(see the online board above). Not built yet: the "You were awarded
1 taunt!" line it puts up after a long enough game (taunts), and the
dock's units joining in (the original's celebration poses the local
player's rack too; the remake's, a challenge's included, only the
board's).

Two more details worth knowing:

- The ending is picked up in the frame loop, not in the controller's
  post-action refresh. A challenge can end from outside any board action:
  `challenge00B` hangs its `<victory/>` on tapping the congratulations
  note, which is a DOM event the game state never hears about otherwise.
- The celebration is undoable. Pressing the action-point wheel after
  winning restores the snapshot, and the celebration and its card are
  dropped with every other in-flight animation - a victory burst over a
  live board would be a lie.

Running out of action points is the third state and the one the puzzles
script most often. `<showDialog vAlign="Top"
background="TutorialBubble02.png">Challenge_Defeat_NoAP</showDialog>` is
the white-on-black-border banner across the top ("You've run out of
action points! Try again!" - the game's own string), and
`<showArrow uiElement="ResetButton" orientation="Down"/>` is the arrow
hanging over the action-point wheel. Neither dims or blocks the board,
because the banner's whole purpose is to send the player to the wheel
behind it. Resetting the turn takes both away via the script's own
`<onUndo>`, and running out again brings them back: section conditions
fire on the false -> true edge rather than once per game, which is what
that `<onUndo>` has always assumed.

## Every puzzle loads; only some scripts are fully wired up

Any puzzle XML file is playable via `index.html?screen=board&id=<name>` (browse
them all at `challenge-list.html`) - board, preplaced units, and art all
load generically, nothing challenge000-specific. What isn't generic yet
is the puzzle DSL interpreter. It handles the tags the shipped
challenges' win/lose scripts are built from (`onStart`, `onNamedTag` -
including the ones nested inside a `<section>`, which is how a
"tap to win" ending is written - `onKO`, `untilTag` / `onAPRemaining` /
`onUndo`, `hideUI`, `hideDialog`, `hideAllDialogs`, `showDialog`,
`setSection`, `sendTag`, `victory`, `defeat`, `showArrow`, `hideArrow`).
The full DSL vocabulary is 33 tags (documented in `re/README.md`); what
is left is mostly tutorial coaching (`onUnitMoved`, `onUnitSelected`,
`onSpell`, `reset`, ...), which other puzzles' scripts will hit as
unhandled (logged, not crashed) until `puzzle-engine.js` grows to cover
them.

## Long-term shape

Staying a web app for now - it can run offline once loaded (all game
logic is client-side; a server would only be needed for login/
multiplayer/save-sync later, not for playing a challenge) and reaches
any device from one codebase. A native-feeling desktop build later
means wrapping this in Tauri or Capacitor, not a rewrite.

## Natural next steps

1. Multi-select support for other puzzles' preplace/deploy variety.
2. Deploy mechanic (placing tiles from a hand) - not implemented at all
   yet, only pre-placed units and move/attack.
3. Wire in more puzzle DSL tags as more challenges get tried - the
   tutorial-coaching triggers (`onUnitMoved`, `onUnitSelected`, `onSpell`)
   and `reset` are what's left of the common ones.
4. The `tintRed`/`tintGreen`/`tintBlue`/`alpha` hit-flash data on
   `Damaged`/`KnockedOut` frames (see "What's a placeholder") - parsing
   and applying it would make getting hit read more clearly than the pose
   alone does for at least some units.
5. The conditional damage bonuses the real formula has hooks for (see
   `re/README.md` "Damage formula") - backstab (tf2a-spy), execute
   (warrior), cutdownBonus (axethrower), assaultBoost, pierce,
   RepeatedAttackBonus (tf2a-heavy), enrage, paladin aura.
