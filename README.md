# Mirav · Thought given form

Mirav is an engineered spoken language with a geometric script. A dot distinguishes paired sounds, and the vowel after a consonant follows the contour of its shape.

- **Asel vari.** — I see a bird.
- **Asel ka vari.** — I see two birds.

This repository contains the [Level I language](language/grammar.md), Mirav Studio for desktop browsers and an [offline Android app](mobile/README.md). The two apps share language sources, not practice records.

[Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Licensing](#licensing)

## Learn and write

- [Pocket alphabet](reference/alphabet/level-I-pocket.png) · [Keyboard guide](reference/keyboard/wasd-compact.png)
- [Writing standard](language/writing.md) · [Grammar and examples](language/grammar.md) · [Dictionary](language/dictionary.json)
- [Reading material](reference/reading/) · [Grammar illustrations](reference/grammar/)

## Run the studio

Use Node.js 24 and npm from the project root. With Nix, `nix develop` provides these tools and the SVG converter used for study sheets. Skip that first command if you already have Node.js 24.

```sh
nix develop
npm ci
npm run dev
```

`npm ci` is only needed on first setup or when dependencies change. **Home** offers a reading exercise, your latest practice mode and stage, glyph mastery, and language references. **Writer** renders and exports text. **Practice** offers typing drills on the personalized keyboard. Use **Records** to review trends, target a sound or export your local history. **Settings** controls appearance, sound, keyboard and practice preferences. Drafts and unfinished drills survive navigation within this tab, not reloading.

```sh
npm test       # automated tests
npm run build  # type-check and build into dist/
```

## Mirav Mobile

After installing dependencies at the root, run `npm --prefix mobile run dev` for a browser preview, `npm --prefix mobile test` for the mobile tests or `npm --prefix mobile run build` to build the mobile web assets. See the [Android build guide](mobile/README.md) for APK packaging and signing. No signing key or prebuilt APK is included in the source tree.

## Practice backups

In **Settings → Data management**, export a JSON backup before resetting your records. Reset clears this browser’s practice history, mastery, last location and unfinished drill, not preferences or keyboard calibration. Import restores a practice backup by replacing the current records after confirmation; it does not merge them. The Writer timing export is separate.

## Project map

- `language/` — source material for Level I, independent of the app.
- `src/` — React interface, script renderer, language helpers and keyboard input.
- `mobile/` — touchscreen quizzes, offline library, mobile records and Android packaging.
- `keyboard/` — layout data and offline [optimizer](keyboard/optimizer/compare.ts). `personal.json` contains the active Stable layout. Raw calibration measurements are private and not required to build or run either app.
- `reference/` — current Level I guides and readings. Run `nix develop -c npm run references` to rebuild the PNGs with [the generator](tools/references.ts) after changing the language, renderer or layout.
- `history/` — the [original alphabet](history/alphabet-before-r-tsh-swap.png) predates the /r/ and /tʃ/ swap. The [Level II prototype](history/level-II/scope.html) is on hold.
- `tests/` — regression tests for the language, renderer and keyboard.

To compare layouts **without changing the active one**, supply your own calibration profile at `keyboard/calibration.json` and run `node keyboard/optimizer/compare.ts --compact keyboard/calibration.json`. The `--wasd` mode rewrites `keyboard/personal.json`.

## Licensing

- **Software — [MIT](LICENSE-MIT).** This includes Studio, Mobile, the renderer, keyboard layouts and development tools.
- **Language and learning materials — [CC BY-SA 4.0](LICENSE-CC-BY-SA-4.0).** This includes the grammar, dictionary compilation, alphabet artwork, readings and study sheets. When sharing these materials, credit the creators, link the license and indicate changes. Share adaptations under the same or a compatible license.

You can speak Mirav and write original work in it without licensing your work under CC BY-SA. See [license scope and example credit](LICENSE) for details.

## Official standard

[veaxess](https://github.com/veaxess) maintains the official Mirav standard in [language/](language/). Proposals are welcome. Forks and dialects are independent unless the maintainer adopts their changes into the standard.
