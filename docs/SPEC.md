# Paper Islands: spec

The guide for every session that works here. If code and spec disagree, fix one of them; don't leave the gap.

## What this is

A small website of calm, polished browser games for young children who can't read yet, usually with a parent alongside. "She" below is whoever is playing. Christmas comes first; other seasons and themes can follow. It is a gift, not a product: nobody is trying to grow, retain or measure anything.

**It succeeds if** she can play without being told how, she can stop without a fuss, and a parent is happy to sit next to it.

## Priorities, in order

When two of these conflict, the higher one wins. Fun moved up after the first playtest, which found the quiet games too basic.

1. **Kind.** Nothing punishes her. A setback costs a moment, never her progress.
2. **Fun for her.** She is a capable child, not a toddler. Give her something to do, get better at, discover and laugh about. If it would suit a child still learning shapes, it is too young.
3. **Clear without words.** She can't read, and the voice can't be relied on. Simple controls, and goals she understands by looking.
4. **Easy to stop.** Every game reaches a real ending in 2 to 5 minutes.
5. **Beautiful.** It should look like a picture book someone cared about.
6. **Lively, not overwhelming.** Energy and surprise are welcome. Flashing, noise and frantic pace are not.
7. **Useful.** Learning is a nice-to-have. Never trade fun for it.

"Rules for calm" describes the Christmas Village. Livelier worlds may move and sound more, within point 6.

## Rules for play

- **No fail state.** A wrong placement drifts back softly, with no buzzer, cross, red flash or sad face. Pip never says "no" or "wrong". Something that would really go in, goes in: a small present rests loosely in a bigger space until it, or the space's owner, goes home.
- **No reading needed.** Each instruction is shown (a ghost hand demonstrates it) and spoken. Text is only for the parent, or is itself the thing being learned (numerals, letters).
- **Tap and drag only.** Everything draggable also works as tap-to-pick-up, tap-to-put-down. No double tap, pinch, long press or swipe.
- **Big and forgiving.** Interactive targets are at least 160 stage units (about 2 cm on a 9.7-inch iPad, see Technical) with generous snapping. Only the first pointer on something playable counts, so a resting palm does nothing. The one exception is the bells, which ring under both hands. Pieces already placed may be smaller where they would otherwise overlap.
- **Answer the touch at once.** Things respond on touch-down. Keep targets above y = 920: wrists rest on the bottom edge. (The start page's sea is the exception: it answers everywhere, and islands take a second finger. Islands there open when the finger lifts: see Worlds.) Any mouse button counts as a press, and there is no right-click menu.
- **Every touch shows.** A press dips and springs back. A piece picked up with a tap gives a small jump, and light pools where it could go (where that is the puzzle, every possible place warms alike). One that lands squashes or swings, with a few flecks of paper. One that comes back rocks. Something that can't be used just now rocks too, and a touch on nothing leaves a small ring. All of it is under a second, and one-off: nothing loops.
- **Pip repeats it.** Touching Pip says and shows the current step again.
- **Hints come from waiting, not mistakes.** After about 8 idle seconds, the useful object gives a small glow. After about 16, the ghost hand shows the move. Then quiet: no nagging. The one hint that doesn't wait is the way to the ending: once she has done plenty, Pip points it out once, even if she's busy.
- **Difficulty adapts silently.** Start easy. Stretch a little after success, ease off after a struggle: what follows something hard is never harder. Never show a level.
- **Her work is kept.** What she makes appears somewhere in the hub.

## Rules for calm

- One focal movement at a time. Ambient motion (snow, twinkle) is slow, sparse and low contrast, with cycles over 4 seconds. It belongs to the hub and to endings: scenes stay still while she is doing something.
- Transitions take 300 to 600 ms and ease out. No flashing, screen shake, confetti cannon or zoom punches.
- Sound is soft, short and answers something she did. No looping background music. Peak level is capped in code.
- Success is a warm, small moment: a chime, a glow, Pip hops once. The same size every time.
- `prefers-reduced-motion` removes ambient motion entirely.

## Never

Scores, stars, coins, streaks, levels, unlocks, collections to complete, daily rewards or advent-style "come back tomorrow". Timers she can see. Random or surprise rewards. Autoplay into another game. A character who is sad when she leaves. Praise for being clever ("You did it" is fine, "You're so smart" isn't). Ads, analytics, accounts, external links, third-party requests of any kind.

## Ending

- **The ending always arrives, even if she never pauses**, and never by interrupting or hurrying her. Open-ended games run out gently instead. *Trim the Tree:* at 15 decorations (or 3, once playtime is up) Pip points to the switch once; from then on the board isn't refilled past 24 in all, so it empties and only the lights are left. *Snowy Bells:* at 40 rings (or 5, once playtime is up) the rope is down and Pip points to it once; 40 rings later the bells ring themselves down at her next pause of about 2.5 seconds, or join in with her after another 40. A tune in progress always finishes first.
- Every game has a finished picture and a wind-down line, then two equal choices: again, or home. Nothing is pre-selected and nothing advances by itself. The line can point to something off-screen ("Shall we look at the real tree?").
- Coming home is a stopping point, so Pip suggests a game only on the first visit to the hub, not after each game.
- **Playtime** (parent setting: off, 10, 15, 20 or 30 minutes; default 20). When it is reached, the current round finishes normally. Then the start page and the hub turn to evening, Pip is asleep, and nothing opens, with only a warm window here and there, until a parent wakes it through the grown-ups' gate (held for 3 seconds; a short tap says so). It must never look broken: a paper sign says playtime is over and how to wake everyone, for any grown-up she hands it to, with the gate on the sign itself. It never covers whoever is asleep. Pip says the same on arriving, and again when she touches the picture. It never interrupts a round, and there is **no advance warning**: a small study found two-minute warnings made stopping harder than a natural break did. Once time is up, the ending offers home only, because "again" would make the limit meaningless. The count covers time on screen, starts afresh after an hour away (unless time was already up), and restarts when the setting is changed.

## Art direction

**Cut-paper storybook, late on a winter afternoon.** Layered paper shapes with soft shadows, a faint paper grain, slightly imperfect curves. No outlines, gloss, emoji, stock icons or glossy gradients. Light is the one thing that may be soft: a lamp, the moon or a lit tree casts a still, warm pool that fades to nothing (`Halo`), never a hard-edged disc. Light falls from the upper left; warm windows against cool snow do most of the work. Night is moonlight, not a grey sheet: snow turns blue, windows stay warm (`night`).

| Token | Hex | Use |
|---|---|---|
| night | `#27395c` | deep sky, darkest text |
| dusk | `#5d7ba6` | sky, far hills |
| haze | `#b9c9dd` | distance, snow shadow |
| snow | `#f6f1e7` | snow, paper, cards |
| pine | `#2f5d50` | trees |
| moss | `#7fa08a` | soft greens |
| berry | `#b8443f` | the accent: use sparingly |
| honey | `#f0b75a` | light, windows, hints |
| ginger | `#b87333` | wood, biscuit |
| plum | `#6b4a6b` | shade, contrast |

Colour is never the only cue: pair it with shape or pattern.

Type: **Andika** (SIL Open Font License, made for early readers), self-hosted.

**Pip** is a small round robin: the guide in every game. Pip watches, tilts, hops and points. Pip never talks over play and never fills the screen.

## Copyright

Everything is original or in the public domain: art drawn in code, sound synthesised in code. The one exception is Pip's voice, made with ElevenLabs and credited in the grown-ups' area. No characters, names, logos, lookalikes, art or audio from films, TV, toys or other games.

- **Fine:** Father Christmas in general, reindeer in general, gingerbread, snowmen, robins, nativity stories.
- **Not fine:** Rudolph and Frosty (character and song), Elf on the Shelf, The Snowman, The Grinch, anything Disney, Paw Patrol, Bluey, Peppa.
- **Tunes in the public domain:** Jingle Bells (1857), Twinkle Twinkle, Silent Night, Deck the Halls, We Wish You a Merry Christmas. Write the notes as data and use our own arrangement.

## Worlds

The site is a set of worlds. It opens on a **start page** where she picks one; each world has its own place, look and games.

| World | What it is | Status |
|---|---|---|
| **Christmas Village** (`christmas`) | The snowy hub and its four quiet games | built |
| **Acorn Wood** (`acorn-wood`) | A running and jumping adventure with Hazel the squirrel | built |
| **The Baby House** (`baby-house`) | A doll's house with a baby to look after, and a game in every room | built |
| **Bumpity Hills** (`bumpity-hills`) | Silly car races with friends, in four very different places | built |
| **Dragon Skies** (`dragon-skies`) | Flying, gems and friendly fire with Toast the dragon | built |

- **The start page is an invitation to set off, not a menu.** Each world is a paper island in a sea at sundown, with its own weather. Three are near enough to step on to, and all the others wait along the horizon, small but always in sight. She touches a near one: it springs up, and Pip sails there in a boat with her name on the sail (a star until a grown-up types one). Touch the sea and a fish leaps. It says nothing aloud (except, at bedtime, why everyone is asleep) and needs no words or sound: the first time, Pip's hand shows the touch.
- **Sailing round the bay.** The islands are in a ring. A far one comes to the front at a touch, and opens at the next, which needn't wait for it to arrive. A swipe either way sails past them, and a flick goes further. The two paper arrows go by one, or keep going while held (arrow keys on a laptop). A swipe never opens anything, even one that starts on an island. Here only, an island dips on touch-down but opens when the finger lifts, because until then it might be a swipe.
- **No island is always first.** Each time the page opens, the next island round is in front, and after a visit it's the one after that. This isn't chance: the order round the ring never changes, so she can learn who lives next to whom. Only the number of the next island is saved.
- **Left alone, the boat potters on** to the next island every seven seconds or so, goes once round, then drops anchor. It asks for nothing and makes no sound, and it stops at a touch.
- It is livelier than the village: a rocking boat and a few falling flakes and leaves. With reduced motion all of that is still, the boat never drifts, islands change places at once, and a touched world opens at once.
- No locked or "coming soon" worlds: one with nothing to play isn't there.
- **Finding the way back:** home leads from a game to its world, and from a world to the start page. A world that is a single game leads straight back. The house means the world's hub and the little boat means the start page, wherever they appear.
- Every world has a way back to the start page, and the grown-ups' gate, sound and playtime work the same in all of them. When playtime is up, every world is asleep.
- What she has made or saved in a world survives changes to the others.

### Acorn Wood

The first games were a bit basic for a child who wants more to do. This world is for more to do: somewhere to explore, a character to control, and a skill that improves with practice.

**Hazel** is a small red squirrel with a big tail and a leaf she glides with. She runs, jumps, and floats down when jump is held. She crosses the wood from left to right, picks up acorns, helps friends she meets, and plants an acorn at the end, which grows into a tree that stays.

- **Nothing hurts her.** No enemies, lives, damage or game over. Falling in a stream means a lily pad or a bubble carries her back to where she jumped, in under two seconds.
- **Creatures are toys and helpers:** a snail to bounce on, a mole who opens a tunnel, a bird who gives a lift.
- **Acorns** are things to find and plant, with nothing to buy and no "you missed some". Three golden ones are hidden on each path and shown as pictures on the map: the one exception to "no collections", because looking for secrets is the fun of a world like this.
- **Playful obstacles** push back without harm: a rolling conker bumps her a step, a gust blows her sideways. Each path builds to a satisfying finale.
- **Two kinds of player:** the main route suits a beginner; the high routes reward skill, and may suit a grown-up.
- **Controls:** big left and right pads for one thumb and a jump pad for the other, held together. Arrow keys and space on a laptop.
- **Help is built in:** she steps up small ledges by herself, jumps forgive being early or late, and gaps are narrower than they look. After several falls at one spot, the wood quietly adds a stepping stone.
- **Each path takes 2 to 4 minutes** and ends at a real stopping place.
- It moves more than the quiet games, but stays calm: a lively but comfortable running speed, a smooth camera, no flashing, and no music unless a parent turns it on.

**Where earlier rules bend for this world only:** more than one finger at a time, holding a pad down, movement during play, and timing a jump. Everything else applies, including all of "Never".

**Ours, not Nintendo's.** The genre is free to use; its characters and look are not. No plumbers, red caps or moustaches, mushrooms, question-mark blocks, coins, green pipes, turtles, flagpoles, castles or princesses, and no copied levels, sounds or tunes.

### The Baby House

A doll's house with its front off. There's a baby in the garden, and a game in each room. The fun is in looking after someone small who finds everything hilarious.

| Room | What she does |
|---|---|
| **Dressing Up** | Puts on hats, clothes, shoes and silly extras, touches them to change the pattern, then takes a photo. |
| **Dinner Time** | Picks three foods, mashes them, feeds the baby and sees each face, then milk, a burp and a wipe. |
| **Bath Time** | Runs the bath, scrubs off the mud, makes foam hats and beards, then wraps the baby in an animal towel. |
| **Clean Nappy** | Tabs, bin, wipe, a toy for the wobbly moment, powder (achoo), then a fresh nappy she chooses. |
| **Playtime** | Peekaboo, tickles, bubbles and a tower to knock down, in any order. |
| **Tidy Up** | Sorts toys, books and washing while the baby takes things out again, then pairs the socks. |
| **Bedtime** | A story, a hunt for Teddy, a blanket, Twinkle Twinkle one note at a time, then lights out. |

- **She chooses the baby** the first time, from six with different skin and hair, and can choose again at the pram. Always "Baby" in what Pip says, never he or she. A grown-up can type a name, which goes over the front door and stays on the device.
- **One baby everywhere.** The clothes she chose are worn in the garden and in the rooms. The photos, nappy, towel and cuddly she chose last are on show in the house.
- **The baby never needs her.** No hunger, tiredness or mood that runs down, nothing that happens while she's away, and no room that has to come first.
- **A fuss is a wobbly lip and a small grumble.** It comes at set moments, a thought bubble shows what would help, and it's over as soon as she helps. The baby never cries, and is never upset by something she did. Offering the wrong thing gets a raspberry.
- **Nappies are for laughing at.** Curly green whiffs and a bin that burps, and nothing to see.
- **Always covered:** by clothes, a nappy, a cloth, bubbles or a towel.
- Things happen in the same order every time, as they do at home, so she soon knows what comes next. Order is shown by what's there to touch: there's no list and nothing counts her steps.

### Bumpity Hills

Racing with everything that makes a race fun for a young child (setting off together, bumps, jumps, mud, friends alongside, a big finish) and without the part that stings.

**Nutmeg** is a ginger kitten in goggles. She picks one of six cars, touches it again to paint it, and drives from left to right with three friends: a hare in a carrot, a tortoise in a log and a duck in a bath.

| Race | What's there |
|---|---|
| **Farm** | Mud, hay bales, balloons and a car wash to drive through |
| **Beach** | Sandcastles, ramps, bubbles and a splash through the sea |
| **Cakes** | Cakes, doughnuts and a chocolate puddle |
| **Moon** | The same car, but every hop goes high and slow |

- **Everyone wins.** No places, numbers, clocks or podium, and nobody says who was first. The ending is the same size whatever the order. The last stretch is honestly run, so she can be first, and see it for herself.
- **Friends stay near.** They wait for her and are never far ahead. The hare naps by the road, as hares do, and wakes when she toots. How briskly they drive the last stretch adapts silently.
- **Nobody sets off until she does.** There's no countdown to be ready for.
- **Nothing stops the car.** Blocks tumble, puddles splash, and a hill is never too steep. Mud makes the car muddier, which is the point of mud.
- **Controls:** the left half of the screen goes, the right half hops, and each has a big pad. Holding either keeps the car going, so one thumb is enough. A second hop in the air is a somersault, which always lands. Right arrow and space on a laptop.
- **Everything answers:** a car toots, an animal by the road hops and calls, and a flower grows where she touches the grass on the map.
- **What she keeps** is Pip's photo of the finish, with her car, its mud and her friends. The latest from each race is pinned up on the map.
- **Each race takes about a minute and a half**, and longer if she dawdles.

**Where earlier rules bend for this world only:** as in Acorn Wood (more than one finger at a time, holding a pad down, movement during play), and a race is shorter than the usual 2 to 5 minutes.

### Dragon Skies

The joy of being a dragon: swooping about, and breathing fire on things that are the better for it.

**Toast** is a small round dragon. Touched in the nest on the map, Toast puts on different colours. She flies from left to right by dusk, frost or moonlight, catches gems, and puffs at whatever looks as if it would like it.

| Flight | What's there |
|---|---|
| **The lantern valley** | Paper lanterns on posts, corn that pops, mice with marshmallows |
| **The frosty peaks** | Gems frozen in ice, clouds to fly through, penguins |
| **Above the clouds** | Rockets that open into paper flowers, sky lanterns, owls |

- **Fire is for lighting, toasting, popping and melting.** Nothing is ever hurt, frightened or burnt down, and there's nobody to fight. Everything it touches is delighted.
- **The gems are for something.** At the end they fill the twelve panes of a great lantern, in the colours she caught, and she lights it with a puff. It's always full and always glows the same, however many she found: there's no count, and nothing says she missed any. Forks in the way offer two colours, so she can choose how hers will look.
- **What she keeps** is that lantern. The latest from each flight stands by its picture on the map.
- **Nothing gets in the way.** A white cloud leaves a fluffy hat, and a grey one means steam instead of flame for a moment, unless she warms it first and gets a rainbow. A ring sends her looping.
- **Friends come too:** one waiting by a floppy balloon needs some hot air, then floats along beside her.
- **Controls:** the left half of the screen flies up, the right half puffs, and each has a big pad. Letting go glides softly down on to running feet. Either pad keeps her going, so one thumb is enough, and leaving both alone is a rest: Toast sits down and waits. Up arrow and space on a laptop.
- **Help is built in:** flame reaches further than it looks, and gems get easier to catch after a few go by.
- **The ending always arrives.** If the great lantern isn't lit after about nine seconds, Toast sneezes.
- **Each flight takes about two minutes**, and longer if she dawdles.

**Where earlier rules bend for this world only:** as in Acorn Wood (more than one finger at a time, holding a pad down, movement during play).

**Ours, not anybody else's.** Flying dragons and gems are free to use; other games' characters are not. Toast is never purple, and there are no dragonfly helpers, sheep to flame, stone dragons to free or portals.

## The Christmas set

The hub is a snowy village at dusk. Each game is a building with a lit window that shows what's inside.

| Game | What she does | What's underneath | Status |
|---|---|---|---|
| **Trim the Tree** (cottage) | Hangs decorations wherever she likes, then switches on the lights. Her tree then stands in the village. | Fine motor, choice, making something | built |
| **Gingerbread Bakery** (bakery) | Puts the number of buttons a visitor asks for on a biscuit. Each is counted aloud as it lands. | Counting objects, one number per thing, dots and numerals 1 to 5, later to 10 | built |
| **Pack the Sleigh** (barn) | Fits presents into matching spaces in the sleigh, then waves it off. | Shape, size, turning things in your mind | built |
| **Snowy Bells** (chapel) | Rings eight bells freely, or follows the glowing bell to play a carol at her own speed. | Pitch, sequence, listening | built |

### Later ideas

- **Star Pictures:** join the stars in number order. Good for numerals; needs very forgiving drawing.
- **Snowman Builder:** roll, stack, dress. Close to Trim the Tree, so wait until there's a new twist.
- **Pram walk** (Baby House): push the pram through the park and meet people on the way.
- **Robin Hide and Seek:** look closely at a quiet scene. A strong candidate, but costs the most in art.
- **Mitten Pairs:** four to six pairs, all face up at first, matched by pattern.
- **First Sounds:** put things in the stocking that starts with the same sound. Needs a good human voice, so it waits for recordings.

### Considered and dropped

- **Catching falling presents, races, whack-a-mole:** in the Christmas Village, speed and reaction are the opposite of calm. Bumpity Hills has races, but nothing in them depends on being quick.
- **Digital advent calendar:** the hook is the daily return.
- **Sticker book rewards:** turns play into payment.
- **Endless colouring in:** paper does it better.

## Voice

**Don't lean on it.** Every game must make complete sense in silence, and new games should have almost no speech.

Short, warm British English, present tense, under eight words where possible: "Shall we hang one up?"

- Every line is an audio file, `src/voice/<line id>.mp3`. If one can't be played, the visual demonstrations carry the game. The browser's own speech is never used.
- Every line has a stable id in one catalogue. A test fails if a line has no recording. Each game keeps its lines in its own `lines.ts`, and `defineLines` adds them to the catalogue.
- **The voice:** ElevenLabs' "Beth" (`8N2ng9i2uiUWqstgmWlH`), model `eleven_v4`, with `[warmly]`, or `[happy]` for a success and `[softly]` for bedtime. Generate several lines at once with `[long pause]` between them, cut them apart, trim the silence and level them alike (about -15 dBFS while speaking, mono, 64 kbps). Changing a line's words means recording it again. The site itself never calls a voice service.

## Privacy

Everything stays on the device in local storage. A parent can clear it: that removes what she made and puts every game back to its easiest, and leaves the settings alone. After load, the only requests are to the site itself, to see if there's a new version and to save the app for offline use (see iPad); they carry nothing about her or the device's saved data. A child's first name, and one for the baby, can be typed in the grown-ups' area; they are saved on that device only (`src/core/name.ts`). **This repo is public: never put a real child's name, age, photo or playtest notes in code, docs, tests, commit messages or screenshots.**

## Technical

React 19, TypeScript (strict), Vite, npm. Vitest for logic, Playwright for behaviour. No game engine, no animation or UI library: add a dependency only if it clearly pays its way.

- **Stage:** every scene is one SVG with a 1600 × 1000 viewBox, sized to fit; backgrounds bleed past the edges so there are no bars. 160 units is about 2 cm on a 9.7-inch iPad in landscape (this said 120 at first, which is 1.5 cm). The layers are separate SVGs, so still scenery isn't redrawn when something moves.
- **Devices, in order:** an old iPad in landscape (see iPad), then a laptop with a mouse, then the iPad upright. Phones get a scaled but usable view.
- **Structure**

```
src/config.ts            site title, defaults
src/app/                 start page, finding worlds and games, routing (hash), grown-ups' area
src/worlds/<id>/         meta.ts, Picture.tsx (its island), Home.tsx (its hub, if it has one)
  shared/                what a world's own games have in common, such as the baby
src/core/                stage, drag, hints, audio, voice, storage, game frame
src/art/                 palette, Pip, buildings, shared props and scenery
scripts/                 compatibility check, icons, screenshots
src/games/<id>/          one folder per game: self-contained
  index.tsx  meta.ts  lines.ts  logic.ts  logic.test.ts  art/
  Keepsake.tsx           optional: what she made, standing in the village
e2e/                     one spec per game (the Baby House's seven share one), plus the start page and the hubs
```

- Games are found automatically from `src/games/*/meta.ts`. A game imports from `core`, `art` and its own world's `shared` folder, never from another game, so games can be built in parallel.
- Worlds are found from `src/worlds/*/meta.ts` in the same way. Saved keys are never renamed: they hold what she has made on the iPad.
- Rules of a game live in `logic.ts` as pure functions. Components draw state.
- Smooth on an old tablet: animate only `transform` and `opacity`. No SVG filters or blend modes anywhere: shadows are stacked shapes, and the paper grain is one small tile painted at start-up.
- Builds to static files that run from any host or sub-path.

## iPad

It must run well on an old iPad with iPadOS 14 or 15. **Safari 14.0 is the floor**, and every current browser must work too.

- **Code:** built for Safari 14. Build targets convert syntax but don't add missing features, so three guards run: TypeScript only knows ES2020, ESLint checks browser APIs, and `npm run build` checks the finished JS and CSS. React 19 passes them.
- **Speed:** assume a slow graphics chip, little memory and 1024 × 768. Still scenery goes in the still layers, and the moving layer stays light.
- **Touch:** no page scroll, rubber band, pinch or double-tap zoom, text selection, long-press callout or tap highlight. These are stopped by hand, because Safari 14 lacks `overscroll-behavior`.
- **A touched piece stays put in the page.** Old iOS may cancel a touch if its element is moved, so a dragged piece is shown as a copy on top and reordered only after it has settled.
- **Sound:** Safari 14.0 has only the older `webkitAudioContext`, where `connect`, `resume` and `close` may return nothing: never chain them. Sound starts only from a touch, and comes back on the next touch after the iPad has been locked or the app switched. The mute switch may silence everything, so play must make sense with no sound.
- **Upright:** a web page can't lock the iPad to landscape, so portrait must be usable, and the extra space above and below holds quiet, still scenery.
- **Home Screen app:** opens full screen from its icon with a manifest, the Apple tags, an opaque 180 × 180 icon (`npm run icons`) and safe-area spacing. There the page is at least `100vh` tall, so the see-through status bar leaves no strip at the bottom (only the real iPad can confirm it). There's no back button there, so every screen has its own way home, and there are no links, which would open Safari.
- **Updates arrive by themselves** (`src/app/update.ts`). GitHub Pages lets a saved page be reused for ten minutes, and iPadOS wakes an open app without loading anything, so the app asks: when it opens, when it comes back on screen, and every five minutes. It fetches the new files first, then reloads **only** behind the curtain between two places, or on the start page when nobody has touched it for five seconds. Never in a game or a hub, with nothing to press and no message. If the site can't be reached, she keeps what she has. Whatever must survive goes in storage by the time a place closes; Pip's welcomes are handed over (`src/core/welcome.ts`).
- **It opens with no connection** (`src/app/sw.js`), in aeroplane mode for instance. The first visit online saves the whole app, and each new version replaces it once every file has arrived. Online, the page still comes from the site, so updates work as above; after three seconds without an answer, she gets the saved one. Safari and the Home Screen app may each keep their own copy, so the icon itself has to be opened online once.

## Done means

- Played start to finish by mouse and by emulated touch, with screenshots looked at, at 1024 × 768 first, then 1280 × 800 and 768 × 1024, plus a glance at 390 × 844.
- Works muted, with no voice, and with reduced motion.
- Leaving mid-game and coming back never breaks anything.
- Typecheck, lint, build (with its Safari 14 check), unit and browser tests pass; no console errors.
- Tried on the real iPad, with `docs/IPAD-CHECK.md`. Nothing here can stand in for that.
- Read against "Rules for play", "Rules for calm" and "Never" line by line.
- The real test is a child playing. What that teaches goes in here as a rule, without saying who played.

## What playtests have taught us

- If it would suit a child still learning shapes, it's too young. Being underestimated is duller than being stretched.
- Pads and a jump button are learnable: one hand at a time first, then both. Don't simplify them.
- Small, funny reactions to touch, such as leaping fish or a splash, are worth as much as goals. Put more of them in each new world.
- Everything that looks touchable must answer, right to the edge of the screen.
