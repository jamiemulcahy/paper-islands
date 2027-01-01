# Building a game

Read `SPEC.md` first. This is the how. **Trim the Tree** (`src/games/trim-the-tree`) is the worked example and the standard to match.

## Start

```
src/games/<id>/
  meta.ts         puts you in your world
  index.tsx       default export: the game
  lines.ts        what Pip says
  logic.ts        the rules, as pure functions      logic.test.ts
  art/            your drawings
  Keepsake.tsx    optional: what she made, standing beside your building
e2e/<id>.spec.ts
```

Touch only your own folder and your own e2e file. The site finds you. In the Christmas village the buildings, and what shows in their lit windows, are already drawn. Import from `../../core/index.ts`, `../../art/*` and, if your world has one, `../../worlds/<id>/shared/*` only. If something shared is truly missing, build it in your folder and mention it in your report.

```
npm run dev -- --port 5201            # http://localhost:5201/#/play/<id>
PORT=5201 node scripts/shot.mjs name '#/play/<id>' --size 1024x768 --wait 800
E2E_PORT=4301 npm run test:e2e        # give each worktree its own port
# Faster, in up to three shards on ports of their own, sharing one build:
npm run build && E2E_BUILT=1 E2E_PORT=4301 npx playwright test --shard=1/3
npm run lint && npm run typecheck && npm test && npm run build
```

## Adding a world

```
src/worlds/<id>/
  meta.ts         export const meta: WorldMeta = { id, title, order, game?, weather? }
  Picture.tsx     default export: its island on the start page
  Home.tsx        default export: its hub. Leave it out if the world is one game
```

- **A hub** has `Home.tsx`, and its games say `world: '<id>'` in their meta. Christmas is the example: use `useBedtime`, `<StartButton />` and `<GrownUps besideButton />` as it does. (`building` is only for Christmas, and `world` defaults to it.)
- **A single game** has `game: '<game id>'` in the world's meta, and that game says `world: '<id>'`. It opens straight into the game, and home leads back to the start page. Acorn Wood, Bumpity Hills and Dragon Skies are the examples.
- `order` decides its place in the ring on the start page. Take the next number up, so the islands she knows keep their neighbours.
- The world appears once it has a picture and a game to play. Until then it isn't there at all.
- **The picture** stands on 0,0 at the waterline: up to 640 wide, 500 above and 40 below. It is given `asleep`: put the day's lamps out and leave one warm window. Moonlight is added for you. Give it one strong silhouette and somewhere that looks fun to go: most of the time it's seen along the horizon, at less than a third of its size in front. The page adds the ripple, the spring when it's touched, and `weather`.
- The start page finds room for it by itself: the bay (`src/app/start-layout.ts`) holds four to twelve worlds, both ways up. Beyond twelve the far ones are too close together for a fingertip, and a test says so.
- A game with its own frame instead of `GameFrame` leaves with `useGoHome()`.
- A finished drawing that slides or springs as one piece can be a `<Cutout>` (`core/cutout.tsx`) in the stage's `cutouts`: it gets its own layer, so moving it is cheap.

## The smallest complete game

```tsx
// meta.ts   world: left out, it's 'christmas'. There, building: 'cottage' | 'bakery' | 'barn' | 'chapel'
import type { GameMeta } from '../../core/game.ts'
export const meta: GameMeta = { id: 'pack-the-sleigh', title: 'Pack the Sleigh', building: 'barn', practises: 'Matching shapes.' }

// lines.ts  short, warm, action at the end
import { defineLines } from '../../core/index.ts'
export const lines = defineLines('pack-the-sleigh', { pack: 'Can you pop this in the sleigh?', goodbye: 'All packed. Shall we wrap something real?' })

// index.tsx
import { useState } from 'react'
import { BLEED, distance, Draggable, GameFrame, Guide, HintHand, playSound, useDrag, useHint } from '../../core/index.ts'
import { slab } from '../../art/cut.ts'
import { palette } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { lines } from './lines.ts'

const START = { x: 300, y: 500 }
const SPACE = { x: 1100, y: 500 }

export default function PackTheSleigh() {
  const [packed, setPacked] = useState(false)
  const drag = useDrag({
    onDrop(_id, at) {
      if (distance(at, SPACE) > 170) return false // drifts softly back
      setPacked(true) // its pose changes, so it glides into place
      playSound('chime')
      return true
    },
  })
  const hint = useHint(packed ? null : 'pack', lines.pack)
  return (
    <GameFrame
      backdrop={<rect {...BLEED} fill={palette.haze} />}
      ended={packed}
      goodbye={lines.goodbye}
      onAgain={() => setPacked(false)}
      endingAt={{ x: 800, y: 220 }}
    >
      <Guide x={200} y={860} hint={hint} pose={packed ? 'happy' : 'watch'} hops={packed ? 1 : 0} />
      <Draggable drag={drag} id="present" label="Present" pose={packed ? SPACE : START} disabled={packed}>
        <Paper d={slab(-70, -60, 140, 120)} fill={palette.berry} lift={3} />
      </Draggable>
      <HintHand hint={hint} from={START} to={SPACE} />
    </GameFrame>
  )
}
```

## Core

**`<GameFrame backdrop night scenery ended goodbye onAgain endingAt endingScale?>`** is the stage, home, sound and ending. When `ended` turns true it says `goodbye` and brings in the two cards (500 × 230 together, centred on `endingAt`). Put them where they don't cover what she made; `endingScale` (0.75 or more) makes them smaller if the picture needs the room. After playtime runs out it offers home only. You do nothing for either. Set `ended` after your success moment: chime, glow, one hop, roughly 2 to 3 seconds.

Three layers, back to front:

| Layer | For | Cost |
|---|---|---|
| `backdrop` | the room or landscape; `night={MOONLIGHT}` (from `art/night`) re-colours only this, and lit windows and lamps stay bright | detail is cheap: drawn once |
| `scenery` | still things in front, which night doesn't touch | same, as long as it doesn't change |
| children | whatever moves or is touched | redrawn on every frame of movement: keep it light |

To add something only at night, such as wider lamplight, put it in the backdrop with `opacity={0} data-night-only=""`: it comes in with the night, which is one cheap fade. Fading big halos in the other layers isn't cheap.

Wrap still art in `memo`. Fill `BLEED` with the background, because an upright iPad sees far above and below the stage. Put something simple and quiet there (above y = -100, below y = 1100), never anything to play with.

**`useDrag({ onDrop(id, at), onPick?(id), onMove?(id, at | null) })`** with **`<Draggable drag id pose label size? lift? arrive? disabled?>`** gives drag, tap-tap, one finger, cancel and sounds. The game owns each piece's `pose` (`{ x, y, scale?, rotate? }`). In `onDrop`, either change that pose and return true, or return false and it drifts back. Draw the piece around 0,0.
- `nearest(at, targets, reach)` does the forgiving snap. Be generous: 120 to 180.
- `onMove` lets the space underneath glow. Only set state when the answer changes, not on every move.
- `inFront(pieces, drag.frontId)` sorts the last-touched piece to the end so it's drawn on top. It changes only after a piece has settled: while she holds one, `Draggable` hides it and draws a copy above everything. Never reorder or unmount a piece yourself while it may be held; old iOS can drop the touch. Render all pieces from one keyed list: a piece keeps its `id` as it moves from tray to scene, so it glides.
- `arrive` fades in a piece that refills a tray.

**`<Tap label onTap(at) hit? disabled?>`** is anything touched rather than dragged. It fires on touch-down. `hit` defaults to 160 × 160 around 0,0. Say `takes` if pieces can be put down on it (the baby, a bin): otherwise tap-tap onto it puts the piece back instead. Only one finger counts, so quick alternate taps work but chords don't. `anyFinger` lets several of them be pressed at once: for instruments only.

**Answering her** is mostly done for you: `Tap` dips, `Draggable` jumps, lands and rocks, and a touch on nothing leaves a ring. What's left is yours:
- Light up where a held piece could go, from `drag.held`. In the Baby House that's `<Here x y on>`, drawn behind the place. If finding the place is the puzzle, light them all.
- `rest="swing"` on a `Draggable` for something hung by its top.
- `burst(at, { r, tone })` throws a few flecks of paper where something popped or came clean. An accepted drop already does.
- `jolt(element, 'hop')` moves scenery once, when a `Tap` with nothing inside lies over it.
- If she has to wait more than a second, something should be visibly happening.

**`useHint(step, line?)`** speaks `line` and demonstrates once when `step` changes, then glows at 8 idle seconds, demonstrates at 16, and goes quiet. Use `hint.phase === 'glow'` to fade in a `<Halo>`. Pass null while things animate and at the end. `{ whenQuiet: ms }` waits for a pause in her playing before introducing the step. `{ insist: true }` shows it once whether or not she pauses: only for the way to the ending. If your game has no natural end, give it one (see "Ending" in the spec) and test it with someone who never stops. **`<HintHand hint from to? >`** is the paper hand: leave out `to` for a tap, and give it a copy of the piece as children. **`<Guide hint {...PipProps}>`** is Pip, who repeats the step when touched. Draw Pip through `Guide`, once.

**Sound:** `playSound('tap' | 'pick' | 'place' | 'drift' | 'chime' | 'lights' | 'chirp' | 'page')`, `playNote(midi)` (72 is the C above middle C). Dragging already plays pick, place and drift. Everything passes a hard cap, so never build your own audio graph, and never write `a.connect(b).connect(c)` in core.

**Voice:** `say(lines.x)` replaces whatever is being said, so leave about 2.5 seconds between lines. `say(numberLine(3))` says "Three". Eight words a sentence at most; a test checks. Each line needs a recording in `src/voice` (see "Voice" in the spec). Often there is no voice at all.

**Saving:** `createStore<T>(id, { kind: 'made', fallback, parse })` and `useStore(store)`. `parse(raw: unknown)` must turn anything at all into a safe value or null. Use `kind: 'made'` for what she makes (a grown-up can clear it) and save as she goes, so leaving mid-game is harmless. Difficulty can be kept as `kind: 'setting'` with `difficulty: true`, so a grown-up's reset puts it back too.

**Keepsake.tsx:** default export, no props. Return null until there's something to show. Draw standing on 0,0, up to about 260 wide and 360 tall. Finish with `<SnowFoot />`. The hub places and scales it. It is still scenery: no animation or touch. If your building shows the same thing inside, also export `kept` (see `app/registry.ts`), so there's never two.

## Art

Everything is a sheet of paper: `<Paper d fill lift?>` draws a soft shadow, a thin lit edge and flat colour. `lift` is how far it stands off: 1 to 2 for small parts, 3 for a loose piece, 5 to 6 for furniture, 8 for a hill.

- `cut.ts` makes the paths: `cut` (straight sides), `slab` (rectangle), `blob` (rounded), `disc`, `ridge`, `snowLine`, `fringe`. They wander slightly, and the same `seed` always gives the same shape.
- `palette.ts`: ten colours, `mix(a, b, 0.3)` between them, and `shade` for agreed mixes (`wood`, `woodDark`, `woodLight`, `plaster`, `darkGlass`, `lamplight`, `snowShade`). No other hex colours.
- `scenery.tsx`: `Pine`, `Hill`, `Lantern`, `Halo`, `Crate`, `Card`, `Signpost`, `Fence`, `Window`, `SnowFoot`. `Pip.tsx`: poses `watch`, `look`, `point`, `happy`, `sleep`; add one to `hops` for a hop.

What made Trim the Tree work, after looking at it:
- Give each scene a large plain area. Detail goes on the thing she's touching.
- Group loose pieces on one board or tray in a contrasting colour. Cream pieces vanished on a cream wall.
- Kinds differ in shape and pattern, not just colour.
- Snow hugs the roof edge and hangs in uneven lobes. Straight streaks or big blobs look cheap.
- `Halo` is a soft pool of light, and the only gradient allowed (many small lights can share a `LightFill`). Give it a flat `ry` to lay light on a floor. Thin honey over blue goes grey: use `solid` there. Don't animate its size.
- For night, pass a light, not a shade: `MOONLIGHT` outdoors, a dark warm mix indoors. Mark your own lamps `data-night="lit"`. `night` reads colours from `fill`, `stroke` and `stop-color` attributes, so don't set those in CSS. `dim` still works, but greys cream paper.

## A game that moves along

Acorn Wood, Bumpity Hills and Dragon Skies scroll, so they draw on one canvas instead of in SVG. What they share:

- `art/sheets.ts`: drawings as plain data (`paper`, `flat`, `line`, `light`, `placed`). `<PaperArt art>` shows the same drawing in SVG, for a map or a keepsake.
- `core/bitmaps.ts` paints each drawing once, shadows and all, so a frame only copies pictures. It measures curves by their handles but only guesses at arcs, so draw a big arc with `C`, not `A`, or it spills on to its neighbours.
- `core/moving.tsx`: `PressHand` points at a pad, `Choices` is the two cards at the end, `Out` is the way home.
- `core/synth.ts`: `tone`, `brush` and `together` make sounds, and `addSounds` adds them to the shared, capped player.
- The rules live in `sim/`, step at a fixed rate and know nothing of the screen, so a test can play a whole level in a moment.
- iPadOS may throw a canvas's pictures away while the app is in the background: draw them all again on return.

## A room in the Baby House

`src/worlds/baby-house/shared` holds what the rooms have in common. **Clean Nappy** is a good one to read.

- `<Baby look mood outfit arms under over front>` sits on 0,0, about 400 wide and 430 tall. `over` is on the face and under the hat (mud, foam); `front` is in front of everything. Always pass `lookOf(saved)`, and `saved.outfit` unless the room says otherwise.
- `useFeeling('calm')` is how the baby feels: `baby.feel('giggle', { sound: 'giggle', move: 'bounce' })` for a moment, then back. Never make her wait for a feeling to finish before she can touch something.
- `useAfter(when, ms, act)` does one thing later, and forgets it if she leaves.
- `house` is the one saved record for the whole world: change it with `keep({ hood })`. Add fields if you must, never rename one. New babies and clothes go on the end of their lists.
- `Room`, `Rug`, `Outlook` and `Bunting` build the set, and `props.tsx` has toys, books, socks, the thought bubble, `Jolt` (a hop each time a number goes up) and `Fly` (puffs and drops).
- A new room needs a cell in `ROOMS` and its furniture in `House.tsx`, and paint in `PAINTS`. Its game is called `baby-<room>`.

## The iPad

Do:
- Check 1024 × 768 first, then 768 × 1024. Keep targets 160 units or more, above y = 920, and out of the top corners (home is top left, sound top right: about 190 units square at 1024 × 768).
- Animate `transform` and `opacity` only. Rotate and scale around 0,0 by placing the art there; don't rely on `transform-origin`.
- Use margins instead of flex `gap`, and `top/right/bottom/left` instead of `inset`.
- Use `className="fade"` with inline `opacity` for a half-second fade.

Don't:
- Use SVG filters, blend modes, gradients (light is `Halo`) or `<a>` links. Lint stops filters, gradients and links.
- Leave anything looping while she plays. Snow stays in the hub.
- Put CSS animations on pieces in an `inFront` list: moving them in the page restarts the animation.
- Assume sound, voice or storage worked.

`npm run build` fails if something newer than Safari 14.0 gets through. It can't catch everything: check caniuse for any browser feature not already used here.

## Tests

`e2e/helpers.ts` has `test` (fails on console errors and outside requests), `hand` (drag and tap in stage units; each test runs once by mouse and once by touch), `seed`, `saved` and `pointings` (how often Pip's hand has come out). Cover: start to finish, a wrong drop, leaving mid-game, playing without a pause, starting with playtime used up (`timeUp()`), muted with reduced motion. Then take screenshots, including halfway through a drag, and look at them.
