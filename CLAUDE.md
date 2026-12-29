# Paper Islands

Polished browser games for young children. **Read `docs/SPEC.md` before changing anything.** Its priority order settles most questions, and the "Never" list is absolute.

- **This repo is public, and every push to `main` goes live.** Never put anything about a real child in it: no name, age, photo, family detail or playtest notes, in code, docs, tests, screenshots or commit messages. Private notes go in `CLAUDE.local.md`, which git ignores.
- `docs/RESEARCH.md`: the evidence behind the rules. `docs/BUILDING-A-GAME.md`: how to add a game with the shared pieces.
- Look at what you make. Take screenshots, open them, and judge them as a picture book would be judged. Passing tests don't mean it looks good.
- It must run on an old iPad: Safari 14.0 is the floor. See "iPad" in the spec.
- Browser tests use the installed Google Chrome (`channel: 'chrome'`). Don't download browsers. They run on every pull request, and must pass before it can merge.
- Work on a branch and open a pull request: `main` accepts nothing else. Commit in small steps.
- Saved keys are never renamed: they hold what a child has made.
