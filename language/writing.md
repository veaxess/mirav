# Level I writing standard · v1.0

This script accompanies the [Level I grammar](./grammar.md) and [dictionary](./dictionary.json).

Read left to right. A horizontal line joins adjacent letters. Stop at the first stroke on each side, or at the letter’s center if the side is open. A dot inside a letter is part of that letter.

## Phrase grouping

- **Within a word:** connect the letters with a plain horizontal stroke.
- **Between words in one phrase:** continue the stroke across the word space and cross its midpoint with one short vertical bar. The bar is silent, not a letter or a dot. It is 40 units tall, centered on the axis, with the same stroke weight as the letters. It adds no width.
- **Between phrases:** leave a gap. Never carry a join across punctuation or a line break.

Group words that act together: an article, number, noun, its descriptions and owner; a verb with its aspect or modal markers; a relation with its object. Do not connect the subject to the verb or the verb to a separate object simply because they are next to each other. A one-word phrase needs no bar.

[Examples at 36 and 12 px](../reference/grammar/phrase-standard.png):

- `Lo|vari|siri / pem / paku|zuri` — The small bird / eats / red fruit.
- `Lo|sanu / ki|des / kuta|ma` — The child / is reading / my book.

## Alphabet

The [current alphabet](../reference/alphabet/level-I-alphabet.png) shows each plain letter above its dotted partner. The [original sketch](../history/alphabet-before-r-tsh-swap.png) predates the exchange of /r/ and /tʃ/. Transcriptions and pronunciation are unchanged; re-render older images containing either sound.

| Parent shape | Pairs |
| --- | --- |
| Circle | a/o · e/ə · i/u |
| Upright triangle | p/b · k/g · s/z |
| Sideways triangle | t/d · f/v · ʃ/ʒ |
| Square | m/w · n/j · tʃ/dʒ · l/r · h/x |

## Vowel placement

A consonant carries only the vowel immediately after it. An unmarked consonant has no implied vowel. Use a full vowel letter at the start of a word or after another vowel. A word break or punctuation ends attachment.

| Mark | Above | Below |
| --- | --- | --- |
| Continuous | a | o |
| Interrupted | e | ə |
| Two-bump zigzag | i | u |

Follow the complete parent shape even when some of its sides are missing. When a continuous mark would replace an entire missing edge, center it over roughly half the edge so both corners stay visibly open. [Compare the eight forms](../reference/alphabet/open-edge-vowels.png): `la`, `ra`, `ʃa`, `ʒa`, `no`, `jo`, `ko` and `go`. Keep the usual gap and thickness. Interrupted marks and zigzags keep their full span.

On a straight edge, draw the zigzag as one continuous mark. Across an upright triangle’s apex, put one bump on each slope, two in total.

| Input | Written units |
| --- | --- |
| selora | se · lo · ra |
| kris | k · ri · s |
| eluna | e · lu · na |
| vair | va · i · r |
| ai | a · i |

## Writer

Enter IPA directly, or use `sh` → ʃ, `zh` → ʒ, `ch` → tʃ, `dj` → dʒ, `kh` → x, and `y` → j. A middle dot separates adjacent input sounds without breaking a word: `s·h` is two consonants, `sh` is one.

Type ordinary spaces for automatic grouping. The Writer uses dictionary categories and common patterns, not a full grammar parser. Use `|` between words to force a bar, or `/` to force a gap, especially for new vocabulary or ambiguous phrases. Both controls replace a single word space; neither is printed or pronounced. Linked words still have separate vowel attachment. Choose **Grouped phrases** in an empty Writer to try the examples.

## Personal keyboard · WASD Stable

Enable **Optimized keyboard** in Writer. Practice always uses this layout. The small red labels are Italian QWERTY keycaps. Type `OCIAP` → `aselo` or `OXIV EOVUW DO` → `afen vanir ma`. Space groups automatically. All 26 letter keys plus `È` and `Ò` have glyphs. Leave `À` and `Ù` unstickered. Comma remains punctuation. `R` and `V` remain the dedicated Level I keys for `p` and `n`. Use the same six vowel keys everywhere: `D O` gives `ma` with an attached mark, while `O` alone gives the independent vowel.

```text
Q W E R T   Y  U I O P È
A S D F G   H  J K L Ò
Z X C V B   N  M

t r v p z   j  i e a o ʃ
l w m k d   ʒ  u ə b g
h f s n tʃ  x  dʒ
```

`nix develop -c node keyboard/optimizer/compare.ts --wasd keyboard/calibration.json` regenerates `keyboard/personal.json`, including the active Stable mapping. Starting from Hybrid, the Stable search keeps the left side fixed and tries all pairs of unused accents, minimizing average modeled cost across five plausible right-hand fingering patterns. The final step packs the two accent glyphs onto `È` and `Ò` so no row has an internal gap. Run `nix develop -c node keyboard/optimizer/compare.ts --compact keyboard/calibration.json` to compare alternatives including the comma key without changing the active layout. See [the sticker guide](../reference/keyboard/wasd-compact.png). No dedicated grouping keys are required. The left ring, middle, index and thumb cover AQ, WS, DEFRGT and ZXCV. Right-hand assignments are estimates around J/I/O. B/H/Y default to the right with a modeled 10% left crossover. The hybrid uses a small, capped adjustment for A–Z pairs with at least three observations, excluding accented-key timings. Reach and finger loads are modeled, not measured speed. Spaces are outside the scoring corpus.

## Standard keyboard v1.0 (reference)

```text
Q W E R T   Y  U I O P È
A S D F G   H  J K L Ò À Ù
Z X C V B   N  M

b n w f p   dʒ g ə o | x
s l r m k   ʃ  i e a u j tʃ
d t h v z   /  ʒ
```

`keyboard/v1.json` is frozen. `nix develop -c node keyboard/optimizer/compare.ts --general` generates a separate `keyboard/general.json` for review, starting from the original optimized mapping in `keyboard/layouts.json`. The general model uses Level I frequencies, physical reach, hand and finger workloads, inward rolls, and same-finger jumps both directly and with one intervening key. Its weights are ergonomic assumptions, not measured speed. Personal profiles do not enter this search.

## Practice

**Learn** introduces the WASD Stable keys in five stages. **Words** uses dictionary entries. **Sentences** uses complete lesson lines and rounds the word target up to finish a sentence. **Weaknesses** targets missed sounds and slow combinations. Adaptive practice mixes those into regular drills. Choose 10, 25, 50 or 100 words or play until you choose **Finish**. Learn keeps the same five stages but shuffles each stage’s letters and dictionary words. Restart reshuffles; Replay repeats the exact exercise.

Type the highlighted sound or mark. Use Space between words and lines. Punctuation is automatic; retry wrong keys in place. Toggle transcription, keyboard, English meanings, live stats and sound independently. Full shows the selected guides, Focus removes the keyboard and translation, and Zen leaves only the script and feedback. Escape exits Zen. Select a glyph on Home or Records to practice that sound. Mistakes break the combo but never subtract points. Each correct press earns 10 points; combos of 10, 25, 50 and 100 multiply that by 1.5, 2, 3 and 4. Perfect words add 50; perfect sentences add 200. After a round, retry missed words or press Enter to continue.

**Record** saves completed rounds locally in this browser, including accuracy, speed, score, guide use, errors and timing summaries. **Records** shows trends and a keyboard heatmap and exports JSON. Older rounds only contain summary stats. The app does not save the sequence of typed text. Turn recording off before finishing to skip saving a round. Timing runs from first input to finish, including pauses; hesitation metrics exclude intervals of two seconds or more. WPM uses five correct inputs including spaces per word. These drills measure typing and script recognition, not independent vocabulary recall. Writer recording remains separate.

## Rendering

The `levelI` definition in `src/renderer/renderer.ts` sets the script’s proportions: 100% horizontal width, full height, round dots, tight spacing, and fitted marks. Vowels and consonants use the same ink. Heavier vowel marks, wider openings, and extra clearance are standard at every size, including SVG and PNG exports. The text size slider runs from 12 px (default) to 36 px in 1 px steps. Fit width toggles automatic sizing. Moving the slider returns to a fixed size. Neither control changes export resolution.
