// Shared board start-up: loads every data file the game needs, builds the
// GameController, and wires the canvas's pointer input to it. Used by the
// app's board screen (board-screen.ts, started from app-main.ts), by main.ts
// (the sandbox pages) and by the deck test rig, which needs the same game
// with a chosen civ and a seeded deck.
//
// The controller class is handed in by whoever starts the game rather than
// imported here, so this can be tested against a stand-in for it without
// loading the real one.
import {
  loadAnchorPoints,
  loadAuras,
  loadBuffs,
  loadCivs,
  loadDatabase,
  loadPowerups,
  loadPremiumTileInfo,
  loadProjectiles,
  loadPuppetPaths,
  loadPuppetUpgrades,
  loadSettings,
  loadPuzzle,
  loadGameBoards,
  loadUnitSounds,
} from "./data-loader.js";
import { loadStrings } from "./strings.js";
import { loadPlayerColors, type ColorPicks } from "./player-colors.js";
import { loadTexture, loadTextureManifest } from "./puppet-loader.js";
import type {
  BoardObserver,
  GameController,
  LastTurn,
} from "./game-controller.js";
import { DomUI, backHref, mustGetElement } from "./dom-ui.js";
import type { GameMenuButton } from "./dom-ui.js";
import { PATHS, activePuzzleId } from "./config.js";
import { AP_WHEEL_LONG_PRESS_MS } from "./ap-wheel.js";
import { reinforcements } from "./reinforcements.js";
import {
  loadSoundSets,
  playSound,
  preloadSounds,
  setSoundOn,
  soundOn,
} from "./sound.js";
import { resolveEnding } from "./ending.js";
import type { EndingChoice } from "./ending.js";
import { lookupString } from "./strings.js";
import { routeUrl } from "./routes.js";
import type { Route } from "./routes.js";
import type { Rng } from "@heroacademy/rules";
import type { GameBoard, PuzzleData } from "./types.js";
import type { Tiles, Turn } from "./online.js";
import type { HudButton } from "./render.js";
import { toaster } from "./toast.js";

/**
 * How long after a win the end-of-challenge buttons appear. The
 * celebration's own sting lands at 2.5s (a PlaySound tag on
 * VictoryChallenge01's Play clip - see game-controller.ts), which is the
 * beat the burst is built around; the buttons arrive with it rather than
 * landing on top of the animation as it starts.
 */
const ENDING_CHOICES_DELAY_MS = 2500;

/**
 * The end card's presses, by button, preloaded with the board - see
 * startGame. The large one's is what the original's card hands its popup
 * for its main button (see re/README.md "iOS end-of-challenge card"). The
 * original gives the small one no sound at all; it keeps the home menu's
 * press here for now.
 */
const ENDING_CHOICE_SOUNDS: Record<EndingChoice["size"], string> = {
  large: "sound/Game_Submit_Round.mp3",
  small: "sound/UI_Front_End_Select.mp3",
};

/** The board's back button's press, preloaded the same way - see startGame. */
const BACK_BUTTON_SOUND = "sound/UI_Front_End_Back_Option.mp3";
/**
 * Submit's own press sound, played as it's let go (the button class plays
 * its sound on release): UI_Front_End_Begin_Battle (0xfac08 at 0xd06c2).
 */
export const SUBMIT_PRESS_SOUND = "sound/UI_Front_End_Begin_Battle.mp3";
/** The confirmation's sounds: its Submit Turn, and its Cancel (0xd464c-0xd467e). */
export const SUBMIT_SOUNDS = {
  submit: "sound/Game_Submit_Round.mp3",
  cancel: "sound/Game_Cancel_Submission.mp3",
};
/** Resign's own, on its confirmation, whose Cancel sounds as Submit's does (iOS 0xdd25a, 0xdd24a). */
export const RESIGN_SOUND = "sound/Game_Resign.mp3";
/**
 * Fast-forward's press, Next Game's and the top buttons' but Back's, each
 * played as it's let go like Submit's: their buttons'
 * Generic_Push_Button.mp3 (0x47bc7f, 0x47aa47).
 */
export const PUSH_BUTTON_SOUND = "sound/Generic_Push_Button.mp3";
/**
 * The reinforcements list's sounds: the player card's button that opens
 * it, and its own X (0x488f2c, 0x4a4a60).
 */
export const REINFORCEMENTS_SOUNDS = {
  open: "sound/UI_Game_UI_Select_Generic.mp3",
  close: "sound/UI_PlayerCard_Dismiss.mp3",
};
/** How long an avatar is held before its player's reinforcements list opens: the same button class as the wheel's, and the same 0.6s (0x429338; iOS 0xfb1da). */
export const AVATAR_LONG_PRESS_MS = 600;
/** What the buttons along the top with nothing behind them yet say. */
export const HUD_NOT_BUILT: Record<
  Exclude<HudButton, "back" | "settings">,
  string
> = {
  help: "Help isn't built yet.",
  chat: "Chat isn't built yet.",
};
/** What the in-game menu's buttons with nothing behind them yet say - see startGame's openGameMenu. */
export const GAME_MENU_NOT_BUILT = {
  replay: "Replay isn't built yet.",
  delete: "Deleting a game isn't built yet.",
  training: "Training isn't built yet.",
  partialUndo: "Partial Undo isn't built yet.",
};
/** A PointerEvent's `buttons` bit for the right mouse button. */
const RIGHT_BUTTON = 2;

/**
 * The end card's two buttons and their pressed glows - index.html's
 * #ending-choices backgrounds, at the -hd paths loadTexture asks for.
 * Loaded and decoded with the board, so the card comes up drawn rather
 * than fetching its art as it appears.
 */
const ENDING_CARD_ART = [
  "UI/Button-290.png",
  "UI/Button-290-Glow.png",
  "UI/Button-186.png",
  "UI/Button-186-Glow.png",
];

/**
 * Wires the end-of-challenge card to the controller. On a win it offers
 * what the iPad app's does (see re/README.md "iOS end-of-challenge card"):
 * with a challenge left in the division, a large "Next Challenge" ("Next
 * Tutorial" in the tutorials) over a small "Back" to the list it came from;
 * after the division's last, just the small button, saying "Continue" and
 * still going back to the list. All labelled with the game's own strings,
 * each sounding as its size says (ENDING_CHOICE_SOUNDS). An undo takes the card away again
 * with the rest of the celebration. On the app's board (startGame's
 * `screen`), the next challenge swaps its board in for this one and the
 * small button leaves; on a dev rig's page, each loads its screen's
 * address.
 *
 * Only a win gets this. A loss in the shipped puzzles is a scripted
 * concede rather than a dead end, and the board's own back button is
 * always there.
 *
 * Returns a function that cancels a card still waiting to appear.
 */
function wireEndingChoices(
  game: GameController,
  ui: DomUI,
  screen: BoardScreen | undefined,
  { next, back, tutorial }: Awaited<ReturnType<typeof resolveEnding>>,
): () => void {
  const choice = (
    label: string,
    size: EndingChoice["size"],
    route: Route,
    inApp: (screen: BoardScreen) => void,
  ): EndingChoice => ({
    label: lookupString(label),
    size,
    choose: () => {
      playSound(ENDING_CHOICE_SOUNDS[size]);
      if (screen) inApp(screen);
      else location.href = routeUrl(route);
    },
  });
  let pending: ReturnType<typeof setTimeout> | undefined;
  game.onGameOver = (outcome) => {
    clearTimeout(pending);
    ui.hideEndingChoices();
    if (outcome !== "victory") return;
    pending = setTimeout(() => {
      const leave = (board: BoardScreen) => board.leave();
      ui.showEndingChoices(
        next
          ? [
              choice(
                tutorial ? "Next Tutorial" : "Next Challenge",
                "large",
                next,
                (board) => board.replaceWith(next),
              ),
              choice("Back", "small", back, leave),
            ]
          : [choice("Continue", "small", back, leave)],
      );
    }, ENDING_CHOICES_DELAY_MS);
  };
  return () => clearTimeout(pending);
}

/** A game that's up and running on its board. */
export interface RunningGame {
  game: GameController;
  ui: DomUI;
  /** Stops it for good - its frame loop, anything still scheduled, and its looping victory theme - for a board leaving the page. */
  stop(): void;
  /** The board's on screen, slid all the way in: an online game's last turn starts playing back (GameController.startReplay). */
  shown(): void;
  /** The board's being left for another screen, covered or going: its win/lose theme stops for good (GameController.silenceGameOver). */
  hidden(): void;
  /**
   * The player's games have changed (one came onto their turn, say): a
   * board on the opponent's turn asks again whether there's a next one to
   * go to (GameOptions.nextGame), and Next Game goes up or down with it.
   */
  gamesChanged(): void;
}

/**
 * The app's board screen a game plays in (see board-screen.ts): its canvas
 * and dialog box are the ones inside `element`. Its back button and the
 * end-of-challenge "Back" `leave`; "Next Challenge" has the app
 * `replaceWith` the next board, no slide, the way the iPad app swaps
 * boards (see re/README.md "iOS board loading").
 */
export interface BoardScreen {
  element: HTMLElement;
  leave(): void;
  replaceWith(route: Route): void;
}

/** What startGame starts. */
export interface GameOptions {
  /** Which puzzle file to load; defaults to the page's own ?id= (see config.ts). */
  puzzleId?: string;
  /**
   * Play a two-player match on gameboards.xml's board at this index
   * (0-based, in the file's order) instead of a puzzle - see
   * loadGameBoards. The player fields `civName`'s team, dealt an opening
   * rack from its deck, and there's no end-of-challenge card.
   */
  matchBoard?: number;
  /** Field this civ rather than recognising one from the board - see GameController. */
  civName?: string;
  /**
   * A match's tiles, dealt by an online game's server rather than here
   * (which keeps them from the opponent): the rack and the deck left.
   */
  tiles?: Tiles;
  /** Seeded randomness for deck deals, so a rig can replay one. */
  rng?: Rng;
  /**
   * An online game's Submit: sends a turn the player has confirmed (behind
   * the app's "Submitting..."), answering with their rack topped back up
   * and, if the turn ended the game, how it went for them - or what to
   * tell them if it couldn't be sent. Without it, the board has no Submit.
   */
  submit?: (turn: Turn) => Promise<TurnSent | string>;
  /**
   * An online game's Resign, which every board with a `submit` has: gives
   * the game up, once the player's confirmed it (behind the app's
   * "Resigning..."), answering null - or what to tell them if it couldn't.
   */
  resign?: () => Promise<string | null>;
  /** An online game's: what to tell the player as its board first comes on screen, if anything. */
  notice?: string;
  /**
   * An online game's: whether it's the player's turn (the default). On the
   * opponent's, the board only looks, its Submit greyed.
   */
  yourTurn?: boolean;
  /** The side the player plays - see GameController's options.player. */
  player?: number;
  /** The other side's civ, for an online game (see GameController). */
  opponentCivName?: string;
  /** Each side's uniform colour, for its units and banner (see GameController's options.colors). */
  colors?: ColorPicks;
  /** Each side's avatar, for its banner (see GameController's options.avatars). */
  avatars?: readonly (string | null)[];
  /** The two players' nicknames, for an online game's banners (see GameController). */
  playerName?: string;
  opponentName?: string;
  /**
   * An online game's: which of its turns this is, from 1 (the first by
   * default), and whether the opponent still holds a unit that keeps them
   * in, in their rack or chest - the server's word, yes by default. Submit
   * asks the board whether the turn wins (GameController.wins), to confirm
   * it with "Submit Victory!".
   */
  turnNumber?: number;
  opponentHolding?: boolean;
  /**
   * An online game's: the opponent's tiles still to play, rack and deck
   * together, for the list their avatar opens. The player's own are the
   * board's.
   */
  opponentTiles?: readonly string[];
  /**
   * An online game's Next Game: asked, whenever the board goes to the
   * opponent's turn (opened on it, or once a turn's sent), whether there's
   * a game of the player's on their own turn to go to - answering with
   * what goes to it, or null for none. With one, Next Game stands in
   * Submit's place (GameController.setNextGame), and pressed, goes there.
   */
  nextGame?: () => Promise<(() => void) | null>;
  /**
   * An online game's last turn - none before the first: once the board's
   * set up, it goes back to how the turn began, to play back when it's on
   * screen (GameController.prepareReplay), then as the turn left it.
   */
  lastTurn?: LastTurn | null;
  /**
   * An online game that's over: how it went for the player, which its
   * board shows (GameController.endMatch) once its last turn has played
   * back. Its board opens on nobody's turn: `yourTurn` false.
   */
  ending?: MatchEnding;
  /**
   * An online game's Rematch: once the game's over (GameController.
   * rematchShown), pressing it asks for a new game with the same opponent
   * - the original's gotoRematchScreen, which pushes the team picker over
   * the board.
   */
  rematch?: () => void;
  /** The challenge tests' window on the board - see GameController's BoardObserver. */
  observer?: BoardObserver;
  /**
   * The app's board screen to play in, whose load the app covers with its
   * own indicator. Without one, the game takes over the page's own #board
   * - a dev rig's - shown behind the Steam build's loading screen while it
   * loads, and its back button loads the page's data-back.
   */
  screen?: BoardScreen;
}

/** How an online match ended for the player at the board. */
export type MatchEnding = "victory" | "defeat";

/** What an online game's Submit answers with once its turn's been taken - see GameOptions.submit. */
export interface TurnSent {
  /** The player's rack, topped back up, and what's left of their deck. */
  tiles: Tiles;
  /** How the game went for the player if the turn ended it; null if it goes on. */
  ending: MatchEnding | null;
}

/**
 * Loads a game and starts it on its board, with `Controller` running it -
 * GameController, which the caller imports (see this file's header).
 */
export async function startGame(
  Controller: typeof GameController,
  options: GameOptions = {},
): Promise<RunningGame> {
  const { screen, matchBoard, opponentTiles = [] } = options;
  const { rack, deck } = options.tiles ?? { rack: [], deck: [] };
  const root = screen?.element ?? document;
  const ui = new DomUI(root);
  const canvas = mustGetElement("board", root) as HTMLCanvasElement;
  // A match isn't a challenge: this only names its board in the log. Its
  // board has no script, so nothing in it can win and save it as one.
  const challengeId =
    matchBoard === undefined
      ? (options.puzzleId ?? activePuzzleId())
      : `gameboards.xml board ${matchBoard}`;
  const loading = screen ? null : showLoadingScreen(canvas);
  const leave = screen
    ? () => screen.leave()
    : () => {
        location.href = backHref();
      };

  // database.xml carries both the unit stats and the buff definitions the
  // stats' <AttachProto> references point at, so buffs load first. The
  // texture manifest goes alongside: it has to be in before any art loads.
  const [buffs] = await Promise.all([
    loadBuffs(PATHS.database),
    loadTextureManifest(),
  ]);
  const [
    database,
    powerups,
    unitSounds,
    projectiles,
    puppetPaths,
    puppetUpgrades,
    anchorPoints,
    settings,
    auras,
    premiumTileInfo,
    puzzle,
    civs,
    ending,
  ] = await Promise.all([
    loadDatabase(PATHS.database, buffs),
    loadPowerups(PATHS.database, buffs),
    loadUnitSounds(PATHS.database),
    loadProjectiles(PATHS.database),
    loadPuppetPaths(PATHS.database),
    loadPuppetUpgrades(PATHS.database),
    loadAnchorPoints(PATHS.database),
    loadSettings(PATHS.settings),
    loadAuras(PATHS.settings),
    loadPremiumTileInfo(PATHS.settings),
    matchBoard === undefined
      ? loadPuzzle(PATHS.puzzle(challengeId))
      : loadGameBoards(PATHS.gameboards).then((boards) =>
          matchPuzzle(boards, matchBoard),
        ),
    loadCivs(PATHS.civs),
    // Where the end card leads, read now so the card needs nothing fetched
    // when it comes up. A match has no card.
    matchBoard === undefined ? resolveEnding(challengeId) : null,
    // Populates the palettes player-colors.ts's playerColor() reads each
    // side's uniform colour from; nothing samples a pose before
    // game.start() below.
    loadPlayerColors(PATHS.playerColors),
    // Populates the table puzzle-engine.ts's lookupString() reads the
    // challenge goal/defeat dialog text out of; nothing asks for a string
    // before game.start() below.
    loadStrings(PATHS.strings),
    // Populates the sets sound.ts's playSound() looks a cue name up in
    // ("Game_Damage_Opponent", "Damage_Crystal", ...); nothing plays before
    // game.start() below.
    loadSoundSets(PATHS.soundSets),
    // Decoded with the board so the top buttons' and the end card's
    // presses are heard the moment they're pressed, rather than once they
    // have loaded. GameController.start() preloads the board's own sounds;
    // these are the buttons this file wires up.
    preloadSounds([
      BACK_BUTTON_SOUND,
      PUSH_BUTTON_SOUND,
      ...Object.values(ENDING_CHOICE_SOUNDS),
      ...(options.submit
        ? [
            SUBMIT_PRESS_SOUND,
            ...Object.values(SUBMIT_SOUNDS),
            RESIGN_SOUND,
            ...Object.values(REINFORCEMENTS_SOUNDS),
          ]
        : []),
    ]),
    Promise.all(ENDING_CARD_ART.map(loadTexture)),
  ]);

  const game = new Controller(
    canvas,
    settings,
    database,
    puppetPaths,
    puppetUpgrades,
    anchorPoints,
    puzzle,
    ui,
    challengeId,
    auras,
    premiumTileInfo,
    powerups,
    unitSounds,
    projectiles,
    civs,
    {
      civName: options.civName,
      rng: options.rng,
      observer: options.observer,
      submit:
        options.submit === undefined
          ? undefined
          : options.yourTurn === false
            ? "waiting"
            : "ready",
      player: options.player,
      opponentCivName: options.opponentCivName,
      colors: options.colors,
      avatars: options.avatars,
      playerName: options.playerName,
      opponentName: options.opponentName,
      challenge: matchBoard === undefined,
    },
  );

  // The canvas is CSS-scaled to fit the window (see index.html's
  // .board-screen) while its drawing-buffer resolution stays fixed at its
  // width/height attributes - a pointer's CSS pixel position has to be
  // rescaled into that fixed buffer space, not used as-is, whenever the
  // two differ (i.e. whenever the canvas isn't shown at its native size).
  const toCanvasPixels = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  // Pointer travel (canvas-buffer pixels) past which a press-drag counts as
  // a drag rather than a click - below it, a press+release is a plain tap.
  const DRAG_THRESHOLD_PX = 6;

  // The press currently in progress: where it started, which dock slot (if
  // any) it began on, and whether it has moved far enough to be a drag.
  let press: {
    x: number;
    y: number;
    handSlot: number | null;
    moved: boolean;
  } | null = null;

  // A press that began on the action-point wheel, tracked apart from
  // `press` (board/dock only): releasing on the wheel undoes one action,
  // holding it AP_WHEEL_LONG_PRESS_MS resets the whole turn - see
  // GameController.activateApWheel. `done` once either has fired, or the
  // pointer slid off the wheel (which cancels it, like any button).
  let wheelPress: {
    timer: ReturnType<typeof setTimeout>;
    done: boolean;
  } | null = null;

  // A press that began on a player's avatar, on an online game's banners:
  // held AVATAR_LONG_PRESS_MS it opens their reinforcements list, as the
  // original's does. `done` as for the wheel's.
  let avatarPress: {
    side: number;
    timer: ReturnType<typeof setTimeout>;
    done: boolean;
  } | null = null;

  // Which of the buttons along the top the press in progress began on, if
  // any. Like any button, it only fires if the pointer is still on it at
  // release, and sliding off cancels it (and un-presses the art).
  let hudPress: HudButton | null = null;
  // A dev rig's page has no message to show.
  const toastElement = root.querySelector<HTMLElement>(".toast");
  const toast = toastElement && toaster(toastElement);
  let submitPress = false;
  // The same for fast-forward, during a replay.
  let fastForwardPress = false;
  // And for Next Game, with what it goes to once there's one to go to.
  let nextGamePress = false;
  // And Rematch, once the game's over.
  let rematchPress = false;
  let openNextGame: (() => void) | null = null;
  // Once the board's stopped, a late answer about the next game does nothing.
  let stopped = false;
  /**
   * Asks the app whether there's a game of the player's on their own turn
   * to go to (options.nextGame), and puts Next Game up in Submit's place
   * if there is, or takes it down if there isn't (any more).
   */
  const askForNextGame = () => {
    void options.nextGame?.().then((open) => {
      if (stopped) return;
      // Kept if there's none now, for a press on it already under way.
      openNextGame = open ?? openNextGame;
      game.setNextGame(open !== null);
    });
  };
  const submit = options.submit;
  // Whether an online game is over: opened finished, or ended by a turn
  // sent from this board, or by resigning on it.
  let matchOver = options.ending !== undefined;

  /**
   * The Settings button's menu, the original's SettingsLayer (iOS
   * 0x1947cc, re/README.md "The in-game menu"), made afresh each time it
   * opens. An online game's starts with Replay - "Replay (Resets
   * Actions)" once the turn has something to undo - then Resign while the
   * game's going, or Delete and Rematch once it's over; every board's
   * then has Training, Sound, Partial Undo and Close. A challenge has no
   * Replay, Resign, Delete or Rematch, the user's choice (2026-12-22):
   * the original's own test, wanting an online game, would give it
   * Delete and Rematch. Each press sounds Generic_Push_Button. Resign,
   * Sound, Rematch and Close work; the rest say they aren't built yet,
   * and leave the menu up.
   */
  const openGameMenu = () => {
    const entry = (
      label: string,
      press: GameMenuButton["press"],
    ): GameMenuButton => ({ label: lookupString(label, label), press });
    // Only the app's board screen has the menu, and it has a place for
    // messages too.
    const notBuilt = (label: string, message: string) =>
      entry(label, () => {
        playSound(PUSH_BUTTON_SOUND);
        toast!.show(message);
      });
    const soundLabel = () => (soundOn() ? "Sound: ON" : "Sound: OFF");
    const online: GameMenuButton[] = !submit
      ? []
      : [
          notBuilt(
            game.canUndo() ? "Replay (Resets Actions)" : "Replay",
            GAME_MENU_NOT_BUILT.replay,
          ),
          ...(matchOver
            ? [
                notBuilt("Delete", GAME_MENU_NOT_BUILT.delete),
                // As the original's (0x195661): the menu goes at once,
                // then the team picker comes up as the board's own
                // Rematch brings it.
                entry("Rematch", () => {
                  playSound(PUSH_BUTTON_SOUND);
                  ui.closeGameMenu(false);
                  options.rematch?.();
                }),
              ]
            : [
                // The menu goes at once here too.
                entry("Resign", () => {
                  playSound(PUSH_BUTTON_SOUND);
                  ui.closeGameMenu(false);
                  confirmResign();
                }),
              ]),
        ];
    ui.showGameMenu([
      ...online,
      notBuilt("Training", GAME_MENU_NOT_BUILT.training),
      // The home screen's Settings' Sound, the same setting (sound.ts):
      // turned over before its press sound (0x1956b4), so turning sound
      // off is silent and turning it on is heard, then relabelled.
      entry(soundLabel(), (relabel) => {
        setSoundOn(!soundOn());
        playSound(PUSH_BUTTON_SOUND);
        const label = soundLabel();
        relabel(lookupString(label, label));
      }),
      // The original's is iTactics_PartialUndo, off unless set
      // (0x1957f4); nothing here sets it yet, as on the home screen's.
      notBuilt("Partial Undo: OFF", GAME_MENU_NOT_BUILT.partialUndo),
      entry("Close", () => {
        playSound(PUSH_BUTTON_SOUND);
        ui.closeGameMenu(true);
      }),
    ]);
  };

  /**
   * Opens `side`'s reinforcements list (reinforcements.ts), the original's
   * ReinforcementsLayer: "Reinforcements: " and their name, over all they
   * have still to play - the player's own as the board has it now, the
   * opponent's as the server sent it. Side 1's tiles face the other way.
   */
  const openReinforcements = (side: number) => {
    const mine = side === (options.player ?? 0);
    const tiles = mine ? [...game.rack, ...game.chest] : opponentTiles;
    ui.showReinforcements({
      title: [
        lookupString("Reinforcements:"),
        mine ? options.playerName : options.opponentName,
      ].join(" "),
      tiles: reinforcements(tiles, database).map(({ typeName, art }) => ({
        src: PATHS.data(art),
        name: lookupString(`Entity_${typeName}_DisplayName`, typeName),
      })),
      mirrored: side === 1,
      close: () => {
        playSound(REINFORCEMENTS_SOUNDS.close);
        ui.hideReinforcements();
      },
    });
  };

  /**
   * Asks the player to confirm something, on the original's base popup
   * (0x171f90): `message` over a large button labelled `label`, and
   * Cancel, which just closes it. The large one sounds `sound`, closes it
   * too, and does `act`.
   */
  const confirm = (
    message: string,
    label: string,
    sound: string,
    act: () => void,
  ) =>
    ui.showSubmitConfirm({
      message,
      submitLabel: lookupString(label, label),
      cancelLabel: lookupString("Cancel"),
      submit: () => {
        playSound(sound);
        ui.hideSubmitConfirm();
        act();
      },
      cancel: () => {
        playSound(SUBMIT_SOUNDS.cancel);
        ui.hideSubmitConfirm();
      },
    });

  /**
   * Resign's confirmation, the same bare popup as "Submit Victory!" (iOS
   * 0xdd26e, Steam 0x47ecf0): "Resign" and Cancel. Resigned, the game's
   * the player's defeat there and then, as the original's is (0x47f170);
   * if it couldn't be, the popup's back, saying so.
   */
  const confirmResign = (message = "") =>
    confirm(message, "Resign", RESIGN_SOUND, () => {
      void options.resign!().then((failed) => {
        if (failed !== null) {
          confirmResign(failed);
          return;
        }
        game.resigned();
        matchOver = true;
        askForNextGame();
      });
    });

  /**
   * Submit's confirmation (the original's submit popup on its base popup,
   * 0x1aa4e8): "Submit Turn" and Cancel, warning when there's AP left -
   * or saying why the last try didn't go. A turn that wins the game has
   * the bare base popup instead (0x172de0, 0xd452c): "Submit Victory!" and
   * Cancel, with no warning. Submit ends the turn and sends it; Cancel
   * just closes it.
   */
  const confirmSubmit = (send: (turn: Turn) => Promise<TurnSent | string>) => {
    const victory = game.wins(
      options.opponentHolding ?? true,
      options.turnNumber ?? 1,
    );
    const left =
      !victory && game.game.ap > 0
        ? lookupString("You have unspent action points!")
        : "";
    const label = victory ? "Submit Victory!" : "Submit Turn";
    const ask = (message: string) =>
      confirm(message, label, SUBMIT_SOUNDS.submit, () => {
        void send(game.endTurnToSend()).then((sent) => {
          if (typeof sent === "string") ask(sent);
          else {
            game.turnSent(sent.tiles);
            // A turn that won (or lost) the game: its ending, at once.
            if (sent.ending) {
              game.endMatch(sent.ending);
              matchOver = true;
            }
            askForNextGame();
          }
        });
      });
    ask(left);
  };

  // The desktop's unit bio follows the right mouse button: every move and
  // change of it reports where the mouse is and whether that's down, so a
  // browser's own menu has to stay out of the way.
  const isMouse = (event: PointerEvent) => event.pointerType === "mouse";
  const reportMouse = (event: PointerEvent) => {
    if (!isMouse(event)) return;
    const { x, y } = toCanvasPixels(event);
    game.mouseOverUnitBio(x, y, (event.buttons & RIGHT_BUTTON) !== 0);
  };
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("pointerleave", reportMouse);

  canvas.addEventListener("pointerdown", (event) => {
    reportMouse(event);
    // An open bio takes every press, ahead of anything else on the screen.
    if (game.dismissUnitBio()) return;
    // Once the challenge is won, the end card takes every touch: nothing
    // on the board, the dock, the wheel or the top buttons answers one, and
    // the right button shows no bio.
    if (game.boardLocked) return;
    // Only the left button is a touch. Keep the right's release coming,
    // wherever the mouse has got to by then.
    if (event.button !== 0) {
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    const { x, y } = toCanvasPixels(event);
    const hudButton = game.renderer.pixelToHudButton(x, y);
    if (hudButton) {
      canvas.setPointerCapture(event.pointerId);
      hudPress = hudButton;
      game.setHudButtonPressed(hudButton);
      // Back's on the press rather than the release: leaving a dev rig
      // unloads the page mid-clip, so this is the only point the sound
      // gets any room to play there (home.ts, which can afford to wait,
      // waits it out instead).
      if (hudButton === "back") playSound(BACK_BUTTON_SOUND);
      return;
    }
    // While a turn plays back, the board only looks: fast-forward is all
    // there is to press (re/README.md "The replay").
    if (game.replaying) {
      if (game.renderer.pixelOnFastForward(x, y)) {
        canvas.setPointerCapture(event.pointerId);
        fastForwardPress = true;
        game.setFastForwardPressed(true);
      }
      return;
    }
    // Either player's avatar, on anyone's turn and after the game too.
    const avatar = game.renderer.pixelToAvatar(x, y);
    if (avatar !== null) {
      canvas.setPointerCapture(event.pointerId);
      const held = {
        side: avatar,
        done: false,
        timer: setTimeout(() => {
          held.done = true;
          openReinforcements(avatar);
        }, AVATAR_LONG_PRESS_MS),
      };
      avatarPress = held;
      return;
    }
    if (game.rematchShown && game.renderer.pixelOnRematchButton(x, y)) {
      canvas.setPointerCapture(event.pointerId);
      rematchPress = true;
      game.setRematchPressed(true);
      return;
    }
    if (game.nextGameShown && game.renderer.pixelOnNextGameButton(x, y)) {
      canvas.setPointerCapture(event.pointerId);
      nextGamePress = true;
      game.setNextGamePressed(true);
      return;
    }
    if (
      game.submitState === "ready" &&
      game.renderer.pixelOnSubmitButton(x, y)
    ) {
      // Greyed, until the turn's done something (submitEnabled): a press
      // on it goes nowhere - not through to the board behind it.
      if (!game.submitEnabled) return;
      canvas.setPointerCapture(event.pointerId);
      submitPress = true;
      game.setSubmitPressed(true);
      return;
    }
    // Once the turn's sent, the board only looks: nothing on it, in the
    // dock or on the wheel answers a touch, until it's the player's turn.
    if (game.submitState === "waiting") return;
    if (game.renderer.pixelOnApWheel(x, y)) {
      canvas.setPointerCapture(event.pointerId);
      const held = {
        done: false,
        timer: setTimeout(() => {
          held.done = true;
          game.activateApWheel(true);
        }, AP_WHEEL_LONG_PRESS_MS),
      };
      wheelPress = held;
      return;
    }
    // Two quick presses on a piece open its bio on a touch screen; a mouse
    // has the right button for that instead, and no such check (the Steam
    // build's touch began, 0x456300, has none).
    if (!isMouse(event) && game.doubleTapUnitBio(x, y)) return;
    // Check the dock first - pixelToTile snaps out-of-board points to the
    // nearest tile, so it would otherwise swallow dock presses.
    const handSlot = game.renderer.pixelToHandSlot(x, y);
    press = { x, y, handSlot, moved: false };
    // A finger on the board shows the banners' numbers and every unit's
    // health bar until it lifts - or, after a tap on a piece, until the
    // next press does.
    const tile = game.renderer.pixelToTile(x, y);
    game.touchBegan(handSlot, tile.x, tile.y);
    if (handSlot !== null) {
      canvas.setPointerCapture(event.pointerId);
      game.beginHandDrag(handSlot, x, y);
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    reportMouse(event);
    const { x, y } = toCanvasPixels(event);
    if (hudPress && game.renderer.pixelToHudButton(x, y) !== hudPress) {
      hudPress = null;
      game.setHudButtonPressed(null);
    }
    if (submitPress && !game.renderer.pixelOnSubmitButton(x, y)) {
      submitPress = false;
      game.setSubmitPressed(false);
    }
    if (fastForwardPress && !game.renderer.pixelOnFastForward(x, y)) {
      fastForwardPress = false;
      game.setFastForwardPressed(false);
    }
    if (nextGamePress && !game.renderer.pixelOnNextGameButton(x, y)) {
      nextGamePress = false;
      game.setNextGamePressed(false);
    }
    if (rematchPress && !game.renderer.pixelOnRematchButton(x, y)) {
      rematchPress = false;
      game.setRematchPressed(false);
    }
    if (wheelPress && !game.renderer.pixelOnApWheel(x, y)) {
      clearTimeout(wheelPress.timer);
      wheelPress.done = true;
    }
    if (avatarPress && game.renderer.pixelToAvatar(x, y) !== avatarPress.side) {
      clearTimeout(avatarPress.timer);
      avatarPress.done = true;
    }
    if (!press) return;
    if (
      !press.moved &&
      Math.hypot(x - press.x, y - press.y) > DRAG_THRESHOLD_PX
    ) {
      press.moved = true;
    }
    if (press.moved && press.handSlot !== null) game.updateHandDrag(x, y);
  });

  const endPress = (event: PointerEvent) => {
    reportMouse(event);
    if (hudPress) {
      const button = hudPress;
      hudPress = null;
      game.setHudButtonPressed(null);
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      // A cancelled press (the pointer was taken away mid-hold) un-presses
      // the art but goes nowhere.
      if (event.type !== "pointerup") return;
      if (button === "back") {
        leave();
        return;
      }
      playSound(PUSH_BUTTON_SOUND);
      if (button === "settings") openGameMenu();
      else toast?.show(HUD_NOT_BUILT[button]);
      return;
    }
    if (submitPress) {
      submitPress = false;
      game.setSubmitPressed(false);
      canvas.releasePointerCapture(event.pointerId);
      if (event.type !== "pointerup") return;
      playSound(SUBMIT_PRESS_SOUND);
      confirmSubmit(submit!);
      return;
    }
    if (fastForwardPress) {
      fastForwardPress = false;
      game.setFastForwardPressed(false);
      canvas.releasePointerCapture(event.pointerId);
      if (event.type !== "pointerup") return;
      playSound(PUSH_BUTTON_SOUND);
      game.skipReplay();
      return;
    }
    if (nextGamePress) {
      nextGamePress = false;
      game.setNextGamePressed(false);
      canvas.releasePointerCapture(event.pointerId);
      if (event.type !== "pointerup") return;
      playSound(PUSH_BUTTON_SOUND);
      openNextGame!();
      return;
    }
    if (rematchPress) {
      rematchPress = false;
      game.setRematchPressed(false);
      canvas.releasePointerCapture(event.pointerId);
      if (event.type !== "pointerup") return;
      // Its press sound (0x47a874, 0xd16b2), as Next Game's.
      playSound(PUSH_BUTTON_SOUND);
      options.rematch?.();
      return;
    }
    if (avatarPress) {
      const { side, timer, done } = avatarPress;
      avatarPress = null;
      clearTimeout(timer);
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      // The original's tap opens the player's card, whose Reinforcements
      // button opens this. There's no card yet, so the tap goes straight
      // to the list, sounding as that button does.
      if (!done && event.type === "pointerup") {
        playSound(REINFORCEMENTS_SOUNDS.open);
        openReinforcements(side);
      }
      return;
    }
    if (wheelPress) {
      const { timer, done } = wheelPress;
      wheelPress = null;
      clearTimeout(timer);
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      if (!done && event.type === "pointerup") game.activateApWheel(false);
      return;
    }
    if (!press) return;
    const { x, y } = toCanvasPixels(event);
    const { handSlot, moved } = press;
    press = null;
    game.touchEnded(!moved && event.type === "pointerup");
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    if (handSlot !== null) {
      game.endHandDrag(x, y, moved);
    } else if (!moved) {
      const tile = game.renderer.pixelToTile(x, y);
      game.handleTileClick(tile.x, tile.y);
    }
  };

  canvas.addEventListener("pointerup", endPress);
  canvas.addEventListener("pointercancel", endPress);

  const cancelEnding = ending
    ? wireEndingChoices(game, ui, screen, ending)
    : () => {};

  await Promise.all([
    game.start(),
    // Both players' reinforcements' pictures, so the list opens drawn.
    ...reinforcements(
      [...new Set([...rack, ...deck, ...opponentTiles])],
      database,
    ).map(({ art }) => loadTexture(art)),
  ]);
  // A match starts the way the deck test rig does: the team's whole deck
  // into the chest, then the rack filled from it - or, online, with the
  // tiles the server dealt.
  if (options.tiles) game.dealTiles(options.tiles.rack, options.tiles.deck);
  else if (matchBoard !== undefined) game.dealOpeningHand();
  if (options.lastTurn) game.prepareReplay(options.lastTurn);
  if (options.ending) game.endMatch(options.ending);
  if (options.yourTurn === false) askForNextGame();
  loading?.done();
  ui.log(`Loaded ${challengeId}.`);

  // Idle animation plays continuously regardless of player input, so it
  // needs its own loop - state-driven redraws (move/attack/undo) still
  // happen immediately via GameController's own render() call, this just
  // keeps things animating in between.
  let notice = options.notice;
  let frame = requestAnimationFrame(function loop(now) {
    game.render(now);
    frame = requestAnimationFrame(loop);
  });

  return {
    game,
    ui,
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      cancelEnding();
      toast?.dispose();
      game.dispose();
    },
    shown() {
      game.startReplay();
      // The once: not again each time a screen over it goes. Only the
      // app's board screen is told anything, and it has a place for it.
      if (notice !== undefined) toast!.show(notice);
      notice = undefined;
    },
    hidden() {
      game.silenceGameOver();
    },
    gamesChanged() {
      if (game.submitState === "waiting") askForNextGame();
    },
  };
}

/**
 * gameboards.xml's board `index` as the puzzle GameController plays: the
 * board itself, with no script (a match has no goals or hints) and no fixed
 * tiles (the player's come from their team's deck - see startGame).
 */
function matchPuzzle(boards: GameBoard[], index: number): PuzzleData {
  const board = boards[index];
  if (!board) throw new Error(`gameboards.xml has no board ${index}`);
  return { ...board, includeTeams: [], hand: [], script: { onStart: [] } };
}

/**
 * Fills a dev rig's board with the Steam build's loading screen
 * (PATHS.loadingScreen) while the data, art and sounds load - GameController.start() loads
 * everything the board can need before it draws anything, so without this
 * the board would sit blank for however long that takes. The board's first
 * frame draws over it; `done()` stops a late-arriving image from drawing
 * over the board instead.
 */
function showLoadingScreen(canvas: HTMLCanvasElement): { done(): void } {
  let finished = false;
  const image = new Image();
  image.onload = () => {
    if (finished) return;
    canvas
      .getContext("2d")
      ?.drawImage(image, 0, 0, canvas.width, canvas.height);
  };
  image.src = PATHS.loadingScreen;
  return {
    done() {
      finished = true;
    },
  };
}
