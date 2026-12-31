# Paper Islands

Small cut-paper games for young children, in the browser: **https://jamiemulcahy.github.io/paper-islands/**

Sail to an island and play. There's a snowy **Christmas Village** with four quiet games, **Acorn Wood**, a gentle running, jumping and gliding adventure with Hazel the squirrel, **The Baby House**, with a baby to dress, feed, bath, change, play with, tidy up after and put to bed, **Bumpity Hills**, with silly car races through a farm, a beach, a land of cakes and the moon, and **Dragon Skies**, where Toast the dragon swoops after gems and puffs at lanterns, popcorn and marshmallows.

- No reading needed. No scores, timers on show, adverts, accounts or tracking.
- Works on tablets as old as iPadOS 14, and in current browsers. On an iPad, use Share > Add to Home Screen to open it like an app. After it has been opened once online, it works with no connection.
- Everything a child makes stays on the device. Grown-ups' settings are behind the small gate, top left: hold it for three seconds. When playtime is up, the gate is on the sign in the middle.

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the logic tests, and `npm run test:e2e` the browser tests (needs Google Chrome). Changes reach `main` by pull request once both pass, and `main` deploys to GitHub Pages. Dependency updates from Dependabot merge themselves when the tests pass. The design rules are in [docs/SPEC.md](docs/SPEC.md).

All art and sound effects are made in code. The voice is by [elevenlabs.io](https://elevenlabs.io). The typeface is [Andika](https://software.sil.org/andika/) by SIL, under the Open Font License.
