# Level I grammar · v1.0

**Start here:** `Asel vari.` I see a bird. → `Asel ka vari siri.` I see two small birds. → `Pasel ka vari siri ve lani.` I saw two small birds in a tree.

Keep **subject – verb – object**. Attach pronouns, leave nouns separate, and add only the distinctions the listener needs. No pitch or stress change carries grammar. This is the v1.0 baseline for Level II. Keep new experiments separate until adopted. The checks below cover spelling and selected word boundaries, not listener comprehension.

See the [writing standard](./writing.md) and [dictionary](./dictionary.json). Hyphens below show how a word is built; omit them in ordinary writing.

## Design rule: choose the sound and shape together

For every new grammatical marker, compare pronunciation, compactness, and how easily listeners can tell the sounds apart. Render alternatives in the same sentence at 12 px and enlarged. Check readability, visual balance, and whether the geometry suggests the marker's function.

Prefer circles for basic information, upright triangles for actions and changes, sideways triangles for direction and logical relations, and squares for entities and participants. These are preferences, not restrictions on vocabulary.

## Root families

The last vowel of a verb root is `e`. Change **only that vowel** to select a related meaning. Earlier sounds stay fixed, even on longer roots. The dictionary lists the meanings in use; a blank does not require inventing a word. See the [visual comparison](../reference/grammar/sel-patterns.png).

| Vowel | Role | S–L | K–T |
| --- | --- | --- | --- |
| e | Action | `sel` see | `ket` write |
| ə | State or property | `səl` visible | `kət` written |
| a | Person or thing doing it | `sal` observer | `kat` writer |
| o | What the action is directed at | `sol` what is seen | — |
| i | Instrument | `sil` viewing instrument | `kit` writing tool |
| u | Result | `sul` visual impression | `kut` written text |

The `o` form follows the verb's direct object. For `ger` (give something), `gor` is the thing given, not the person receiving it. The `i` form names a class of tools: `kit` can refer to a pen or a pencil.

### Longer families

The shortest pattern alone cannot hold the whole vocabulary. Common verbs can start with one consonant (`sel`) or a cluster (`kler`). Longer roots add a fixed first syllable (`saven`, `franel`). This is a pattern for deriving words from verbs, not a rule for changing every noun. A word like `vari` (bird) is independent.

| Verb | Performer | Result |
| --- | --- | --- |
| `kler` learn | `klar` learner | `klur` lesson |
| `saven` travel | `savan` traveler | `savun` journey |
| `vorek` translate | `vorak` translator | `voruk` translation |

Keep the clusters together: `kler` is one syllable, `sa-ven` and `fra-nel` are two. Attach pronouns to the verb, not to the derived noun. `Akler vanir.` I learn a language. `Lo klar des kuta.` The learner reads a book. In the Writer, search `kler` or `klar` to see both words and `klur` together.

`kler` (learn) and `gler` (teach) differ by one dot. This pairing is a memory aid, not a rule for reversing any verb. The object of `kler` is the material learned; the object of `gler` is the learner.

## Sound and word boundaries

Use the [alphabet](./writing.md) for sound values. `ə` is a short neutral vowel, `ʃ` the sound in English *ship*, `j` the first sound in *yes*. Do not turn `u` into `w` or `i` into `j` automatically. Stress is free.

For new lexical roots, aim for `(C)(C)V(V)(C)` per syllable. Preferred onsets beyond a single consonant: `pr br tr dr kr gr pl bl kl gl fr fl vr sp st sk sm sn kw tw sw`. Preferred final consonants: `m n l r s ʃ f k t`. Vowel pairs: `ai au ei oi ui`. These are word design guidelines, not a ban on combinations created by grammar. Keep each marked affix audible.

### Marking a word boundary

A space is visible in the script but can disappear in speech. When a boundary matters, `hə` is a one-glyph word meaning “these are separate words.” It adds no other meaning. You can write it as spoken. It is not a pause or a stress change.

- In speech, use it before a vowel-initial owner after a consonant: `var hə ima` (my runner, male speaker) versus `vari ma` (my bird). Without the cue both run together as *varima*.
- Use it if an article or number would merge with the next word into another dictionary entry: `sa hə vun` means four movements, not `savun` (journey). `Lo hə rul` means the delivery, not `lorul` (agreement). It can also separate two digits without ending a number.
- If the written word break alone is enough, keep it short. `Hə` never goes inside a verb. A **bound** `ə` in a word such as `waləkler` is a different device; it eases pronunciation.

## Personal pronouns

The independent form is `(gender) + number + person + (modifier)`. Parentheses mark optional parts.

- Gender: `i` masculine, `u` feminine. Omit when unspecified.
- Number: `m` singular, `w` plural.
- Person: `a` speaker, `o` addressee, `e` third person. `Me` can mean “it” or singular “they.” Repeat the noun if two referents would fit.
- With `wa` (we), `l` includes the listener and `r` excludes the listener. Plain `wa` leaves this open.

## Verbs with two pronoun participants

Write `subject + root + object` as one word. Use the same attached forms on either side. Only `ma`, `mo`, `me` shorten to `a`, `o`, `e`. Gendered singulars retain `m`, keeping `ume` (she) distinct from `we` (they).

| Parts | Word | Meaning |
| --- | --- | --- |
| a-sel-o | aselo | I see you. |
| o-sel-a | osela | You see me. |
| ume-sel-a | umesela | She sees me. |
| wa-sel-we | waselwe | We see them. |

When the subject ends in `l` or `r` and the root begins with a consonant cluster, insert a short `ə` at that join. Keep it in writing: `waləkler` (we learn, including you) and `warəkler` (we learn, excluding you). A single initial consonant needs no bridge: `walselwe` (we see them, including you in “we”). At a doubled sound, hold it across both positions rather than dropping a marker: `pemmu` = `pem` + `mu`.

For predicates with no object, omit the object entirely: `amel` (I sleep), `vari mel` (a bird sleeps). Do not invent a dummy pronoun. The ordinary verb still needs a subject, except in commands or when a relative clause supplies it.

## Nouns in sentences

Keep the order **subject – verb – object**. A noun stands as a separate word in place of the corresponding attached pronoun. Do not also put a marker for that noun on the verb. This works for basic nouns like `vari` (bird) and derived nouns like `pom` (food). Context supplies English “a” or “the” in these examples.

| Subject | Verb | Object | Written sentence | Meaning |
| --- | --- | --- | --- | --- |
| a | sel | o | `aselo` | I see you. |
| a | sel | vari | `asel vari` | I see a bird. |
| vari | sel | a | `vari sela` | The bird sees me. |
| vari | pem | pom | `vari pem pom` | The bird eats food. |

[Compare these one-word groups](../reference/grammar/noun-sentences.png). When a group contains multiple words, a short vertical bar crosses each internal word join. Leave a gap between groups. For example, **lo vari siri** (the small bird), **pem** (eats) and **paku zuri** (red fruit) form three groups, not six. See [phrase grouping](./writing.md#phrase-grouping). This is a writing rule; spoken word order and pronunciation do not change.

The question particle stays first: `ta vari pemmu?` (What does the bird eat?). The answer `vari pem paku` (The bird eats fruit) replaces attached `mu` with a separate noun. Negation surrounds only the verb and its attached markers: `faselʃ vari` (I don't see the bird).

### Optional articles

A bare noun leaves both number and definiteness to context. To specify number, put one article before the noun, ahead of any count. The noun itself never changes: `lo lan` is the speaker, `ro lan` the speakers. `ran` means seeker.

| Definiteness | Singular (`l`, no dot) | Plural (`r`, dot) |
| --- | --- | --- |
| Unspecified (`e`) | `le vari` — one bird | `re vari` — multiple birds |
| Indefinite (`a`) | `la vari` — a bird | `ra vari` — some birds |
| Definite (`o`) | `lo vari` — the bird | `ro vari` — the birds |

Use `le` or `re` when only number matters. Use `la` or `ra` when the listener need not identify which ones you mean, and `lo` or `ro` when they can.

`Asel ra vari. Ro vari pem paku.` — I see some birds. The birds eat fruit. The first sentence introduces the birds; the second refers back to them. [Compare the six articles in the script](../reference/grammar/articles.png).

### Possession

Place the owner last, using a full pronoun or a noun phrase. `Vari ma` is my bird; `ro vari wa` is our birds. The article belongs to the thing owned, not the owner. `Vari lo lan` is the speaker's bird; `vari ro lan` is the speakers' bird.

For an explicit link, replace the article with `lə` (one owned item) or `rə` (several). These require an owner: `rə vari lo lan` means the speaker's birds. Use them when another noun could make the grouping unclear. Read chains from the right: `lə kit lə kat ma` is my writer's writing tool. Use `ves` to assert possession: `aves vari` (I have a bird).

### Descriptions and comparisons

The order is **article – count – noun – properties – owner**. Only the noun is required. Multiple properties all describe that noun. A new noun after it begins the owner phrase. `Ro ka vari siri ma` means my two small birds. `Vari ma` does not mean “I am a bird”: that needs a verb.

- `siri / siru` small / large, `fali / falu` fast / slow, `veli / velu` good / bad. These are vocabulary pairs; do not flip arbitrary vowels to negate a word.
- `Lo vari siri` is a phrase (the small bird). `Lo vari nes siri` is a sentence (the bird is small). Use `nes` for identity, properties or location: `anes kat` (I am a writer), `vari nes ve lani` (a bird is in a tree). Property forms like `səl` (visible) work the same way.
- `fa` more or `fo` less precedes the property; `fe` introduces the comparison. `Vari ma nes fa siri fe vari mo.` My bird is smaller than your bird.
- Put `və` before a property to describe the action instead. `Vari pem paku siri.` A bird eats small fruit. `Vari pem paku və falu.` A bird eats fruit slowly.

### Numbers

Use base ten. Each digit is a separate, one-glyph word. Read a run of digits left to right as **one** number, not a sum. Use `te` (and) between different numbers.

| Digit | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Word | no | na | ka | ko | sa | so | pa | po | ha | ho |

- `na no` = 10, `ka sa` = 24, `na no ka` = 102. Use `nu` before a negative number and `nə` for the decimal point: `nu ka nə so` = −2.5. Use a word for zero before a decimal fraction.
- `ka vari` = two birds; `ro ka vari` = the two birds. A count makes a number-only article redundant. If an article is present, use the singular for exactly one, plural for other counts of discrete objects. `No vari` means zero birds.
- Put `ni` before a positive whole number for position: `lo ni ka vari` = the second bird. Here the article counts the bird, not its position.

## Verb order and time

The internal order is **negative opening – tense – attached subject – verb – attached object – negative closing**. Only the verb is compulsory inside the word. A separate subject precedes the verb group; a separate object follows it.

| Time | Example | Meaning |
| --- | --- | --- |
| Contextual | `aselo` | I see you, or the time already established |
| Past `p-` | `paselo` | I saw you |
| Future `b-` | `baselo` | I will see you |

Use `pə-` or `bə-` before a consonant: `pəwaselo` (we saw you), `lo vari bəmel` (the bird will sleep). The prefix stays on the verb, never on a separate noun. Leave time unmarked if it is clear.

### Aspect and ability

Time says **when**. Aspect says **how the event unfolds**. Put at most one aspect word immediately before the verb, after any separate subject. No aspect marker makes no claim about completion.

| Example | Meaning |
| --- | --- |
| `Papem.` | I ate. |
| `Ki papem.` | I was eating. |
| `Ku papem.` | I finished eating. |
| `Lo vari kə pem paku.` | The bird habitually eats fruit. |
| `Ku baket kut.` | I will have finished writing a text. |

Use `se` (can) or `ze` (must) before aspect: `se aselo` (I can see you), `lo kat ze ku ket kut` (the writer must finish writing a text). A negated verb under `ze` means **must not**, not **need not**; under `se` it means **cannot**. `Se faseloʃ.` I cannot see you.

## Negation

Add **both** `f-` and `-ʃ` around the whole verb, including any attached participants. Both letters are fragments of the sideways triangle used for logical relations. The two cues are deliberate: if noise masks one, the other can still signal negation.

| Parts | Word | Meaning |
| --- | --- | --- |
| f-a-sel-o-ʃ | faseloʃ | I don't see you. |
| f-ume-sel-a-ʃ | fumeselaʃ | She doesn't see me. |
| f-wa-sel-we-ʃ | fwaselweʃ | We don't see them. |

In Writer input, separate final `t` from the negative suffix with `·`: `faket·ʃ kut` (I don't write the text). Plain `tʃ` is a single letter. The dot is not printed or pronounced.

Build the positive verb first, including tense. Then apply both negative markers:

- Use `f-` before a vowel or `w`, otherwise `fə-`: `fəpaseloʃ` (I didn't see you), `fəbəwaseloʃ` (we won't see you). The extra vowel keeps the prefix audible without a three-consonant onset.
- After `s`, `ʃ` or `f`, use `-əʃ` to separate the hissing sounds: `favesəʃ vari` (I don't have a bird). Elsewhere keep `-ʃ`.
- Keep both negative cues even in fast speech. Initial `fw`, final `lʃ` and `t·ʃ` remain priorities for listening tests.

## Relations and commands

Add a relation and a **full** noun phrase or pronoun after the object (or after the verb if there is none). Unlike an object pronoun, a pronoun after a relation is never shortened. These phrases describe the event; to describe a noun's location instead, use a relative clause.

| Relation | Example | Meaning |
| --- | --- | --- |
| `va` toward / recipient | `ager paku va mo` | I give fruit to you. |
| `vo` from | `avem vo lo bun` | I come from the building. |
| `ve` at / in | `amel ve lo bun` | I sleep in the building. |
| `vi` with / using | `aket kut vi kit ma` | I write a text with my writing tool. |
| `vu` without | `akem vu mo` | I go without you. |

For a command, start with `ke` instead of `ta` and leave the listener implicit. `Ke vem!` Come! `Ke seka!` Help me! `Ke fəpemʃ lo paku!` Don't eat the fruit! The `a` in `seka` is the object, not the subject.

## Questions

Put `ta` before the clause as a separate word. Its right-pointing triangle directs the reader toward the question. No change in intonation is required.

### Yes/no questions

Keep the statement intact:

- `osela` — You see me.
- `ta osela?` — Do you see me?
- `ta foselaʃ?` — Don't you see me?

### Question words

[Compare the eight forms at 36 and 12 px](../reference/grammar/question-words.png). Each pair shares a consonant. The zigzag is above for `i` and below for `u`. This pattern is not exclusive to questions.

| Ask about | Above | Below |
| --- | --- | --- |
| Participant | `mi` who | `mu` what |
| Space or time | `ti` where | `tu` when |
| Cause or method | `fi` why | `fu` how |
| Quantity or selection | `ʃi` how much / how many | `ʃu` which |

### Who and what

Replace the unknown participant in its usual position with `mi` (who) or `mu` (what). Both keep `m` when attached. The square identifies a participant and the zigzag above or below distinguishes the two questions.

| Subject unknown | Object unknown |
| --- | --- |
| `ta miselo?` — Who sees you? | `ta oselmi?` — Who do you see? |
| `ta muselo?` — What sees you? | `ta oselmu?` — What do you see? |

### Asking about the event

Place `ti`, `tu`, `fi`, or `fu` after `ta` as a separate word. Both participants stay in place: `ta osela?` (Do you see me?) becomes `ta ti osela?` (Where do you see me?) or `ta fu osela?` (How do you see me?).

### Choice, quantity and answers

- Replace the count with `ʃi` and leave out the article: `ta osel ʃi vari?` How many birds do you see? `Ta oves ʃi nalu?` How much water do you have?
- Replace the article with `ʃu`: `ta ʃu vari pəpem paku?` Which bird ate fruit? `Ta osel ʃu ka vari?` Which two birds do you see?
- Put `mi` in the owner slot as a separate word: `ta osel lə vari mi?` Whose bird do you see?
- `ja` confirms the claim as asked; `jo` rejects it. After a negative question repeat the verb for clarity: `Ta foselaʃ?` Don't you see me? `Ja, faseloʃ.` Correct, I don't. `Jo, aselo.` No, I do see you.

## Joining thoughts

Join two complete clauses or matching noun phrases. Each clause keeps its own subject and verb; do not silently carry negation across a link. For a noun list, the same role must be shared by both items: `asel vari te lani` (I see a bird and a tree). If a list could be mistaken for a new clause, repeat the verb.

| Link | Example | Meaning |
| --- | --- | --- |
| `te` and | `aselo te aʃero` | I see you and I hear you. |
| `to` or | `ta ozen paku to nalu?` | Do you want fruit or water (or both)? |
| `tə` but | `aʃero tə faseloʃ` | I hear you but I don't see you. |
| `di` because | `akeno di aʃero` | I recognize you because I hear you. |
| `du` so | `aʃero du akeno` | I hear you, so I recognize you. |
| `da … do …` if … then … | `da ovela do bavem` | If you call out to me, I will come. |

`ta` at the beginning asks about the whole sentence. `da` opens a condition; its matching `do` begins the consequence. `te` binds more tightly than `to`. For other mixed links, use separate sentences or explicit boundaries instead of relying on a pause.

### A statement inside another statement

Use `de … də` in place of the object. Close each inner statement before continuing the outer one. `Arem de paselo də.` I remember that I saw you. `Faremʃ de paselo də` (I don't remember seeing you). Compare `arem de fəpaseloʃ də` (I remember that I didn't see you).

### A clause describing a noun

Put `ʃa … ʃo` after the noun phrase. Leave out the participant supplied by that noun. A missing subject goes before the verb; a missing object goes after it. Use this construction only when the role is clear. If both readings are possible, split it into two sentences and refer back with a pronoun.

- `Lo vari ʃa pem paku ʃo sela.` The bird **that eats fruit** sees me. The bird is the missing subject of `pem`.
- `Lo vari ʃa asel ʃo pem paku.` The bird **that I see** eats fruit. The bird is the missing object of `asel`.

Both closing words are spoken, even at the end of a sentence. Punctuation does not replace them.

## Reading and reasoning

### The seed

[Read in the script](../reference/reading/the-seed.png). Past tense sets up the story. The last two lines describe the scene the narrator wakes up to.

| Level I | English |
| --- | --- |
| `Pasapet la piri.` | I planted a seed. |
| `Lo piri pəkonet la lani.` | The seed became a tree. |
| `La vari mel ve lo lani.` | A bird sleeps in the tree. |
| `Asnem di lo vari hemen.` | I wake up because the bird sings. |

### Belief, knowledge and scope

`Ahem de lo risan nes davi də tə fasenʃ de enes davi də.` I believe the idea is true, but I don't know that it is. The subject `e` in `enes` refers to the idea. Belief alone is not knowledge.

| Level I | Meaning |
| --- | --- |
| `Fahemʃ de lo risan nes davi də.` | I don't believe the idea is true. I may be undecided. |
| `Ahem de lo risan fənesəʃ davi də.` | I believe the idea is not true. |
| `Arem de potes de lo risan nes davi də də.` | I remember that you said the idea was true. Each `də` closes one thought. |
| `Da lo krila nes grəl do ke krele!` | If the door is closed, open it! |

### Listening contrasts

Try these without looking at the script. Have another person read one item from each pair in random order at normal speed, then faster. Record which meaning you hear before looking. The computer checks the symbol sequences, not how people actually hear them.

| A | B | Listen for |
| --- | --- | --- |
| `Lo vari ki ven.` The bird is moving. | `Lo vari kliven.` The bird succeeds. | The extra `l`, not a pause. |
| `Waləkler.` We learn, including you. | `Warəkler.` We learn, excluding you. | `l` versus `r` before the bridge. |
| `Asel vari ma.` I see my bird. | `Asel var hə ima.` I see my runner (male speaker). | The boundary word. |
| `Waselwe.` We see them. | `Fwaselweʃ.` We don't see them. | Both ends of the negative verb. |

## A worked exchange: The first lesson

[Read in the script](../reference/reading/first-lesson.png). Compare `o-kler-mu` (you learn what) with `o-gler-a` (you teach me).

| Level I | English |
| --- | --- |
| `Ta ti okem?` | Where are you going? |
| `Akem va klaru.` | I'm going to school. |
| `Ta ki oklermu?` | What are you learning? |
| `Ki akler la vanir nimi.` | I'm learning a new language. |
| `Ta se oglera?` | Can you teach me? |
| `Ja. Ke des lo ni na vani!` | Yes. Read the first word! |

## A worked exchange: The search

[Read the exchange in the script](../reference/reading/the-search.png). The speakers switch from a count to possession, then combine a condition with a request.

| Level I | English |
| --- | --- |
| `Ta posel ʃi vari?` | How many birds did you see? |
| `Pasel ka vari siri ve lani.` | I saw two small birds in a tree. |
| `Ta posel vari ma?` | Did you see my bird? |
| `Fəpaselʃ vari mo.` | I didn't see your bird. |
| `Da ovek vari ma do ke vela!` | If you find my bird, call out to me! |

## First conversation: In the dark

[Read it in the script](../reference/reading/in-the-dark.png) or choose **Insert example** in the Writer. Each line is a turn.

| Speaker | Level I | English |
| --- | --- | --- |
| A | Ta osela? | Do you see me? |
| B | Faseloʃ. | I don't see you. |
| A | Ta okena? | Do you recognize me? |
| B | Akeno. | I recognize you. |
| A | Ta fu okena? | How do you recognize me? |
| B | Aʃero. | I hear you. |

## Moving from the draft to v1.0

These are replacements, **not** alternatives. Earlier word families starting like a marker plus another verb were easy to mishear. The following table is for converting older notes. Change the related forms along with their root; for example, *kivun* became *klivun* (success).

| Draft → v1.0 | Draft → v1.0 |
| --- | --- |
| kiver → kriver (drive) | kiren → kliren (connect) |
| zelen → zalen (name) | tanel → tranel (try) |
| kiven → kliven (succeed) | seren → steren (persist) |
| sanet → stanet (happen) | kunel → krunel (decrease) |
| kulen → krulen (dig) | kisen → krisen (keep) |
| kuret → kluret (subtract) | kirem → klirem (rain) |
| kires → klires (hide) | kuren → kluren (face) |
| naris → nuril (human being) | salvi → havri (family) |

The last two noun changes and the change to *stanet* also remove ambiguous noun boundaries. For example, *nari smel* (a person smiles) and *nuril mel* (a human sleeps) now sound different even without a pause. For older inclusive and exclusive subject forms, apply the `ə` bridge rule above.
