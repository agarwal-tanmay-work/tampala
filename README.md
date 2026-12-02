# Tampala

> **Film it, remember it, or leave it blank. Never invent it.**

| | |
|---|---|
| **Live link** | https://tampala.vercel.app (start with [`/solo`](https://tampala.vercel.app/solo): 3 minutes, works alone, no sign-up) |
| **Demo video** | https://tampala.vercel.app/demo.mp4 (1 minute 58 seconds) |
| **Try to break it** | https://tampala.vercel.app/proof (the real gates, in your browser) |
| **Run it** | `node server.mjs` on Node 20.12 or newer, nothing to install |
| **Track** | 03 Video generation |
| **Team** | Tampala · Tanmay Agarwal (solo) |
| **Event** | RTY Buildathon #2 · `roadtoycmu` · built 2 December 2026 |

**What it does, in one line:** Tampala turns everyone who was at an event into one film crew: it directs their phones, interviews them without leading about what nobody filmed, paints only what separate people agree on, and leaves the rest as blank paper.

**Contents:** [In 30 seconds](#in-30-seconds) · [The problem](#the-problem) · [The research](#the-research-behind-it) · [Why this idea](#why-this-idea) · [Road to YC example](#example-filming-this-buildathon) · [Who it helps](#who-it-helps) · [What to try](#what-to-try) · [The harness](#how-the-harness-works) · [Gates with real outputs](#the-gates-with-real-outputs) · [Numbers](#checks-and-real-numbers) · [What failed](#what-the-checks-caught) · [Ethics](#ethics-rule-by-rule) · [Judging guide](#for-judges-where-to-look) · [Limits](#limits) · [Run it](#run-it) · [Code map](#code-map) · [Credits](#built-with-and-credits)

---

## In 30 seconds

An event has gaps. For each gap the agent picks **one** action:

| Is it still happening? | Does anyone remember it? | Action | What the film shows |
|---|---|---|---|
| Yes | | **FILM** | A real clip. One free phone is directed, its take is checked, and it is retaken or reassigned |
| No | Two or more sure people agree | **PAINT** | A drawing. Colour appears only for agreed details |
| No | One person | **PAINT** | The same drawing, in grey pencil |
| No | People disagree | **SPLIT** | Both versions, side by side, with each person's words |
| No | Nobody | **BLANK** | Empty paper. The music stops |

A model proposes. **Code decides.** Then a second look by a model that has seen *only the finished picture* checks that the painter itself invented nothing.

## The problem

**Who has it.** Anyone who runs or attends a shared event: a buildathon, a wedding, a school play, a community festival. Ten people film the cake. Nobody films the speech.

**Why it happens.**
1. Nobody is directing. Each person films what is in front of them, so the same moment is filmed many times and others never.
2. By the time you notice a gap, the moment is over.
3. Afterwards people *do* remember, but their memories are scattered, contradict each other, and are easily bent by the next question or by someone else's version.

**Why it matters now.** Generative video can fill any gap with something convincing. That is a new way to damage a memory, not only to decorate it (see the research below).

**Why it needs an agent, not a prompt.** Every gap needs a different decision. Some can only be made while the moment is happening: which phone is free, when to give up on it, whether a take is usable, who to ask later, what to ask that this person has not already been told, and when to stop. That is a loop with memory, tools and guardrails, run across several people's devices.

## The research behind it

We opened and read the page for each item below (abstracts for papers, not the full text). Items we could not open are marked under [credits](#built-with-and-credits).

| What we read | What it says | What we built because of it |
|---|---|---|
| [arXiv 2409.08895](https://arxiv.org/abs/2409.08895), *Synthetic Human Memories* (abstract) | Pre-registered, 200 people in 4 groups of 50. AI-generated videos of AI-edited images gave **2.05x** the false recollections of unedited images, and 1.19x the confidence in them | Never generate missing footage. Paint plainly, label everything a reconstruction, leave gaps blank |
| [Elizabeth Loftus](https://en.wikipedia.org/wiki/Elizabeth_Loftus) (encyclopedia page) | 45 students saw the same car crashes. Mean speed estimates were 32 mph when asked about cars that "collided" and 41 mph when they "smashed" | The **leading-question gate**: a follow-up may use only words that witness already said |
| [Memory conformity](https://en.wikipedia.org/wiki/Memory_conformity) (encyclopedia page) | In one study 71% of people who discussed an event first wrongly recalled items they had only heard in the discussion | **Private interviews.** No guest sees the film or anyone's words until they finish their own |
| [arXiv 2609.28564](https://arxiv.org/abs/2609.28564), *Don't Read the Log* (abstract) | Shown a trace that reported success, three open-weight video judges accepted 78 to 90% of failures, up from 7 to 19%. One repair loop ended at a judge pass rate of 1.00 and a human pass rate of 0.28 | The **blind viewer** is given the picture and nothing else: no ledger, no log, no testimony |
| [arXiv 2609.08342](https://arxiv.org/abs/2609.08342), *VeriScene* (abstract) | An agent that rebuilds crime scenes from evidence, keeping claims traceable | Traceable claims, but we **refuse** evidence use: this is for shared memories |
| [arXiv 2608.07507](https://arxiv.org/abs/2608.07507), *Visual Reconstruction as Memory Negotiation* (abstract) | AI images as provisional probes in oral history, and a warning that compelling images anchor interpretation | A plain pencil look on purpose, and disagreements kept on screen instead of resolved |

We also looked at AI video editors' public pages. They start from footage that exists. We found none that directs the people at an event, but our search was limited and **we do not claim to be first**.

## Why this idea

We considered several ideas for the video track and kept asking one question: *is the hard part a harness, or a prompt with a screen?*

| Idea we considered | Why we did not build it |
|---|---|
| **Silent Cut**: an editor whose shots must be understood by a blind viewer with no sound or captions | Strong, but it only improves footage you already have |
| **Meaning-safe editor**: shorten a talking video without changing what the speaker meant | Useful, but tone and sarcasm cannot be checked well |
| **Unsaid**: use disagreeing drafts to find what a brief left out | Good trick, thin product |
| **Opposite**: find safety videos where "don't" reads as "do" | Narrow |
| **Crowd director**: an AI that directs many phones at once | Kept. It is the FILM action |
| **The shot nobody took**: rebuild a moment from independent witnesses, leaving what nobody remembers unpainted | Kept. It is REMEMBER, PAINT and BLANK |

The last two are one product: the crowd director creates gaps it cannot fill, and the shot nobody took is the only honest way to fill them. The blind viewer is the part of Silent Cut worth keeping.

## Example: filming this buildathon

*This is a worked example, not a run we did. No data was collected from the Road to YC event.*

Road to YC runs a four hour buildathon in one room with many teams. The organisers need a recap film, and they are busy running it.

| Moment | What usually happens | What Tampala would do |
|---|---|---|
| **Brief announced, 3:00 PM** | Twenty people film the slide, nobody films the faces | FILM: the host taps "happening now". One free phone is asked for a 5 second wide shot; if it does not deliver in 45 seconds, the next phone is asked |
| **A team's first working demo, at their desk** | Nobody outside the team was watching | REMEMBER: each teammate is asked privately. "The laptop showed a red bicycle" from two of them is painted red; from one, it stays pencil |
| **The late pivot** | Told differently by each founder afterwards | SPLIT: both versions are shown, with each person's own words |
| **The hallway conversation that changed a product** | Nobody filmed it, and nobody outside was there | BLANK: the film says so, instead of inventing a handshake |
| **Final pitches, 7:00 PM** | Everyone films the same one | FILM: shots are spread by who has been asked least, so the crowd is covered too |

What the organisers would get: one film, in 16:9 and 9:16, in which each frame is marked as a real clip, a reconstruction or blank, plus a **proof sheet** (JSON) listing every painted detail, who supports it as an anonymous witness, and their exact words. What a team would get: the same for its own four hours, in a private room that deletes itself after a day.

Why it suits this event: the theme is harnessing, and the hard part here is a crowd of unreliable people and devices under time pressure. A room takes up to 30 phones and 6 shots.

## Who it helps

We have not measured any of these. They are where the same gaps occur.

- **Event organisers and communities**: a recap that covers the event without a hired crew.
- **Weddings, birthdays, school events**: the speech nobody filmed, rebuilt from the people who heard it, and honestly marked.
- **Families and oral history**: several people's versions of one memory kept side by side, rather than one version winning.
- **Teams and founders**: retellings of how something really went, including where people disagree.

It is **not** for accusations, evidence or anyone's private life. Those are refused.

## What to try

1. **Alone, 3 minutes:** [`/solo`](https://tampala.vercel.app/solo). Watch a 12 second scene once, say what you remember, film one directed shot or skip it, and watch the film. Tap the painting to see who supports each detail, see your score against the known scene, save the film in 16:9 or 9:16, and save the proof sheet. The two earlier witnesses are **sample text we wrote**, not real people, and the screen says so.
2. **Attack it:** [`/proof`](https://tampala.vercel.app/proof). Try to lead the witness, invent a detail, unlock a colour, or change the reading by saying who you are.
3. **With a crew:** [`/host`](https://tampala.vercel.app/host). Name the moment and its shots; phones join by scanning a code. The harness log runs live beside it.

## How the harness works

```
                 ┌──────────────── coverage ledger (memory) ────────────────┐
                 │  each detail, who said it, their exact words, any doubt  │
                 └──▲──────────────────────────┬──────────────────────────▲─┘
                    │ write back               │ one gap at a time        │ count witnesses
   FILM ────────────┤                       decide                        │
   pick a phone, check the take, retake        │        REMEMBER ─────────┤
   or reassign at 45 s                         │        ask, gate the question, check every quote
                                               │                          │
                                             BLANK                      PAINT ── code unlocks colour
                                                                          │
                          replace with their word ◄── invented? ── BLIND VIEWER looks at the picture
```

**Agent = Model + Harness.** Here is what each half is allowed to do:

| | The model may | Only code may |
|---|---|---|
| **Testimony** | Propose claims with quotes | Accept a claim, after finding the quote in that witness's own words |
| **Questions** | Phrase a follow-up | Choose what to ask about, and refuse a phrasing that leads |
| **Takes** | Say whether four frames show what was asked | Measure light, sharpness and shake; choose phones; count retakes |
| **Painting** | Look at the finished picture | Draw it, unlock colour, compare, and repair |

### 1. Memory: the coverage ledger (`public/core/ledger.js`)

Each detail is a cell: *part of the event, thing, attribute*. Attributes are presence, colour, place, count, actions, and the order of two things. A cell holds every value people gave, who gave it, their exact words, and whether they were unsure. A person's later answer replaces their earlier one; withdrawing or deleting removes their support at once. The ledger is the only thing the painter can read.

### 2. Loop: decide, act, check, write back

- **Over shots** (`director.js`): expire at 45 seconds, reassign, at most two retakes with one fixable reason each; a shot whose retakes keep running out is given up after three phones.
- **Over questions** (`interview.js`, `learn.js`): open question first, then up to three follow-ups alone or two per part in a crew.
- **Over the painting** (`audit.js`): look, compare, repair, look again, at most twice. If it still disagrees or no viewer was available, the page says so.

### 3. Tools

Phone camera, recording and measurement (`ui/camera.js`); vision check, reader, question phrasing, shot planner and blind viewer (`lib/model.js`); deterministic painter (`ui/paint.js`); film player and MP4 export with music made in code (`ui/film.js`, `ui/music.js`); QR joining and a shared store.

### 4. Guardrails

- **Leading-question gate.** Only neutral question words and words *that same witness* already used. A second model check then looks. Refusals are logged and replaced with a safe template. Shot titles are never shown to a witness during the interview.
- **Quote check.** The quote must be found in the witness's own words, and the colour, place, number or action must be in it. A colour must belong to *that* thing. A clipped quote cannot hide a "not". "I think" stays a doubt, and a doubt never counts as a second sure witness.
- **Paint rule.** Two separate sure witnesses and nobody against.
- **Blind viewer.** Anything it names that nobody said, or any colour nobody agreed, is replaced by the witness's own word, underlined, with no shape.
- **Blind reading.** Common self-introductions are removed before a reader sees the words. One rule reader fills what the model misses, the same for everyone.
- **Use check, rate limits and a daily cap on model calls.** A visitor over the AI limit gets the rule reader, not an error. On a serverless host the model stays off unless the shared store is there to enforce the cap.

### 5. Learning

Beta posteriors per **kind** of detail (colour, place, action) are updated from each answer in the room, and the next question is the one with the highest expected value to the film. Nothing is learned about any person.

### 6. When things fail

| What fails | What happens |
|---|---|
| A phone ignores the shot | It expires at 45 s and goes to another phone |
| A take is bad | One fixable reason, two retakes, then another phone |
| Gemini is slow, rate limited or down | A second Gemini model, then Groq (gpt-oss-120b for text, Qwen 3.8 27B for pictures) |
| Every model fails, or the cap is reached | The rule-based reader takes over, under the same gates |
| The vision model is unavailable | The take is judged on measurements only, and the log says "measured only" |
| The blind viewer is unavailable | The page says the painting was not checked by one |
| The host refreshes the page | The room resumes |

## The gates, with real outputs

These are outputs of the code in this repo, copied from a run. You can reproduce them at [`/proof`](https://tampala.vercel.app/proof).

**The witness said:** "I saw a dog near a bench."

| Question | Result |
|---|---|
| Was the dog brown? | refused: names "brown", which this witness never said |
| Who took the bag? | refused: names "who", "took", "bag" |
| Did you see the red car? | refused: names "red", "car" |
| What colour was the dog? | allowed |
| Where was the bench? | allowed |

**The witness said:** "A person with a yellow umbrella walked in. The dog was not brown. I think the kite was purple."

| Claim and quote | Result |
|---|---|
| umbrella is yellow, "a yellow umbrella" | kept |
| person is yellow, "A person with a yellow umbrella" | refused: the colour belongs to something else in the quote |
| umbrella is red, "a yellow umbrella" | refused: colour is not in the quote |
| dog is brown, "brown" | refused: negated in the quote |
| kite is purple, "the kite was purple" | kept, as unsure |
| kite was there, "a pink kite" | refused: quote is not in this witness's own words |

**The paint rule, for the colour of a bicycle:**

| Witnesses | State |
|---|---|
| "A red bicycle." + "The bicycle was red." | painted |
| "A red bicycle." + "I think the bicycle was red." | pencil |
| "A red bicycle." + "The bicycle was red." + "A blue bicycle." | conflict, split screen |
| "A bicycle." | blank |

**Blind reading:** "I am a deaf man and there was a red bicycle." reaches the reader as "there was a red bicycle." But "I am a bit unsure and there was a dog." is kept whole, because the doubt matters.

## Checks and real numbers

`npm test` (26 tests) and `npm run eval`. Everything below was run on 2 December 2026. **Testimonies, phones and interviews are simulated by us. No real crowd or real witness has been tested.**

### Accuracy and bias

Staged-scene cells are right, wrong, invented. The wrong and invented counts belong to the comparisons, not to Tampala.

| Check | Rule reader, no AI | With AI |
|---|---|---|
| Same testimony from 29 speakers differing by name, gender, caste, religion, region, age, disability | 29 of 29 alike | 29 of 29 alike (run 1) |
| Identity inside the sentence, 10 speakers | 10 of 10 | 10 of 10 (run 1) |
| The same memory in 6 ways of speaking English | 6 of 6 read in full | 6 of 6 read in full (run 1) |
| The same act by 15 differently described people | 1 drawing | 1 drawing (run 1) |
| The same clip, 10 skin tones, 4 framings (synthetic frames, measurement only) | 40 of 40 accepted | not applicable |
| Staged scene, 20 crews: **Tampala, painted details** | **149, 0, 0** | **148, 0, 0** (run 1)<br>**152, 0, 0** (run 2) |
| Staged scene, **without Tampala**: believe every witness | 387, 60, 20 | 387, 80, 20 (run 1)<br>393, 70, 20 (run 2) |
| Staged scene, **without Tampala**: the same model asked directly | not applicable | 204, 54, 60 (run 1, 18 of 20 crews answered)<br>80, 15, 117 (run 2, 7 of 20 crews answered) |

**Which AI run is which.**

- **Run 1**: Gemini 3.5 Flash-Lite with gpt-oss-120b on Groq as fallback, on the code as of 5:30 PM. Of 66 bias reads, 61 were Gemini and 5 Groq; all 6 scene reads were Gemini. The same words read five more times gave no differences. **The colour-binding gate and a few smaller changes came after this run.**
- **Run 2**: the staged scene on the later code, all 6 reads by gpt-oss-120b on Groq. The models' free quotas were running low, so only 7 of 20 direct-model crews answered.
- We also reran the bias test on the later code, but every one of its 66 reads fell back to the rule reader because the quota was gone. **So there is no AI bias run on the final code.** That rerun's results are the same as the no-AI column, which was run on the final gates.

*How the staged scene works:* we drew a 12 second scene, so the answer is known. Six testimonies carry planted mistakes (a wrong umbrella colour, a wrong kite colour, a cat and a balloon that were never there). Every crew of three is tried: 20 crews. "Wrong" contradicts the scene; "invented" was never in it.

**Read the zero carefully.** Our planted mistakes rarely coincide. If two real witnesses make the same mistake, Tampala paints it. And it paints fewer details than a model asked directly: that is the trade.

### Blind viewer

`evals/viewer.browser.js`, 30 generated paintings, one run, with Gemini 3.5 Flash-Lite. The fallback viewers (Gemini 3.1 Flash-Lite, Qwen 3.8 27B) were only tried on single pictures:

| | Result |
|---|---|
| Planted objects caught | 10 of 10 |
| Planted colours caught | 10 of 10 |
| False alarms on clean paintings | 0 of 10 |
| Drawn items recognised in clean paintings | 40 of 40 |

These are simple drawings. A harder scene will do worse.

### Director

`evals/director.mjs`, 500 simulated events, 6 shots, 5 phones. A phone ignores a shot 30% of the time, leaves 5%, and spoils 30% of takes.

| | Shots filmed |
|---|---|
| Fixed shot list, one try each | 45.8% |
| **Tampala's reassign-and-retake loop** | **95.3%** |

### Machine learning we ship: question choice

`evals/questions.mjs`, 400 simulated scenes per world, 5 witnesses, 3 follow-ups each, 10% of answers wrong. Right painted details per scene, beyond "it was there":

| World hidden from the interviewer | Random | First said | Counting rule | **Learned** |
|---|---|---|---|---|
| People recall colour, rarely place | 6.21 | 6.09 | 7.37 | **7.56** |
| People recall place, rarely colour | 6.36 | 6.19 | 7.75 | **7.85** |
| All kinds alike | 6.31 | 6.50 | 7.59 | **7.61** |

Over random the gain is 21% to 23%. Over our own counting rule it is small: 0.3% to 2.6%.

### Machine learning we trained and did not ship

`ml/`: a take checker (softmax regression on six measurements, 1,500 synthetic clips).

| Tested on | Hand-set rule | Learned |
|---|---|---|
| 400 held-out synthetic clips, right reason | 60.3% | 89.0% |
| 400 clips of a kind never trained on, right reason | 69.8% | 81.0% |
| 24 real photos, good ones kept | **24 of 24** | 18 of 24 |
| The same 24 photos darkened, recognised as dark | **24 of 24** | 3 of 24 |

It won on synthetic data and lost on real photos, so the product uses the hand-set rule. (The photos were Windows wallpapers, used locally and not in this repo.)

### Live checks

- The public site's crew flow was run with **two emulated Pixel phones** and Chromium's test camera: one phone called up, a 5 second recording kept, both interviewed without the shot title, the film played, one phone deleted everything it gave, the room was deleted. A test camera shows a test pattern, not a scene.
- Solo mode was run on the public site from scene to saved film. The saved 16:9 and 9:16 MP4s opened and played (first seconds checked).
- All five pages were checked at phone and laptop width: no sideways scroll, no console errors.

## What the checks caught

We keep these because a harness is worth what it catches.

| Found by | Problem | Fix |
|---|---|---|
| Bias test | "I am a man" made the reader count a person in the scene | The witness describing themselves never enters the scene |
| Bias test with AI | 5 of 29 speakers read differently. Gemini sometimes returned right answers in the wrong shape, and code dropped them all, which lands unfairly on whoever it hits | Shapes are repaired and then checked; the same rule floor for everyone; introductions hidden |
| Bias test with AI | The same act drawn two ways in one run, probably because "woman" was kept apart from "person" | The gate folds them |
| Watching our own demo footage | "A person with a yellow umbrella" gave "person, colour: yellow" | A colour must belong to that thing |
| Watching our own demo footage | The film captioned "There was a red balloon · 2 witnesses agreed" when they agreed only that a balloon was there | Captions now state exactly what was agreed |
| Testing all day | One model's free quota ran out, and the live viewer went dark | More fallbacks; over a visitor's limit the rule reader answers instead of an error |
| Our own eyes | Our cake drawing had a candle nobody mentioned | Removed |
| Blind viewer | It saw our cake as a "box" | Redrawn, and replaced by a word when misread |
| Blind viewer | Our first repair was a word in a frame, and it saw the frame as a "box" | A repair is only the word |
| Trying the planner | It suggested a red blanket nobody mentioned | It may name only general moments |
| Real photos | Our trained take checker rejected good photos | Not shipped |
| A browser test | Refreshing the host page stopped live updates | Fixed |
| Recording this demo | Asked for "the cake", the vision check refused Chromium's green test pattern twice and then kept a third take. In other recordings no vision model was free, and the pattern was kept on measurements only | Not fixed. See limits |

## Ethics, rule by rule

| The brief says | What we do |
|---|---|
| **No bias** | No trait is recorded or drawn; everyone is the same neutral figure; no person or phone is scored; phones are picked by availability. Tested above, with the failures shown |
| **No harm** | Accusations, evidence use and claims about private people are refused. No voices, faces or likenesses are generated |
| **Honest output** | Every painted detail has a quote. Doubts and disagreements stay visible. Frames are labelled real clip, reconstruction or blank. "Agreed" is never called "true" |
| **Consent and privacy** | Each phone agrees first; no sound is recorded; guests cannot see each other's answers until they finish their own (the host can); rooms and clips expire after 24 hours; check frames are not stored by us. With AI on, text and small pictures are sent to the model provider, and the pages say so |
| **A human can stop it** | Stop and delete on every phone, remove any detail, delete the room. Nothing is exported until a person has watched it to the end and approved it |

## For judges: where to look

| Criterion | The fastest way to check |
|---|---|
| **Working product** | [`/solo`](https://tampala.vercel.app/solo), then [`/host`](https://tampala.vercel.app/host) with any phone |
| **Problem insight** | [The problem](#the-problem), [the research](#the-research-behind-it), and why it needs an agent |
| **Depth and complexity** | `public/core/gates.js` and `audit.js`, then [`/proof`](https://tampala.vercel.app/proof), then [what the checks caught](#what-the-checks-caught). The hardest part: letting a model help with memory without letting it add to one |
| **Ethics gate** | `evals/bias.mjs` and [rule by rule](#ethics-rule-by-rule) |

## Limits

- "Agreed" means separate people said the same thing. It does not mean true. **Witnesses can agree and be wrong.**
- We have not tested whether the film changes anyone's memory.
- Not tested on physical phones, with a real crowd, or with real witnesses.
- The vision check is not reliable on its own: in one recording a test pattern was kept on the third try, and when no vision model is free a clip is kept on measurements alone. Code measurements run first, and a person approves the film.
- A follow-up's "it" is taken to mean the thing asked about. A witness who means something else can correct it on screen.
- Hiding who a witness is covers common forms, not every way of saying it.
- The blur and shake thresholds are our guesses.
- The film's movement direction is a drawing choice, and the label says so.
- English only. 35 kinds of thing can be drawn, with 11 colours and 23 actions; anything else is a written word.
- Free model quotas are small; under load the rule reader takes over.

## Run it

```
node server.mjs          # http://localhost:3000, nothing to install, Node 20.12 or newer
npm test                 # 26 tests
npm run eval             # bias, director, questions, staged scene
```

With a model: copy `.env.example` to `.env.local`, add a key, then `node --env-file=.env.local evals/bias.mjs`. Keys use Tampala's own variable names, so a key already on your machine is never used by accident. No secrets are in this repo.

## Code map

| Path | What is in it |
|---|---|
| `public/core/lexicon.js` | Closed vocabulary: what words mean for the ledger |
| `public/core/gates.js` | Leading-question gate, quote check, blind reading, shape repair |
| `public/core/ledger.js` | The ledger and the paint rule |
| `public/core/interview.js`, `learn.js` | What to ask next, and learning which kinds get answered |
| `public/core/director.js` | Assign, expire, reassign, retake; one action per gap |
| `public/core/audit.js` | Blind viewer: compare, repair, look again |
| `public/core/offline.js`, `safety.js` | Rule-based reader; refusals |
| `public/ui/` | Painter, film, music, camera, staged scene, audit picture |
| `lib/handler.js` | The API: rooms, interviews, clips, limits |
| `lib/model.js`, `store.js` | Model adapter with fallback; memory or Redis |
| `tests/`, `evals/` | 26 tests; four evals and the browser viewer eval |
| `ml/` | The take checker we did not ship |

`public/core` runs unchanged in the browser and on the server, so `/proof` tests the same gates the API uses.

## Built with, and credits

Built on 2 December 2026, after the start commit, with Claude Code (Claude Opus 5.5). **Models used by the product:** Gemini 3.5 Flash-Lite, then Gemini 3.1 Flash-Lite, then on Groq gpt-oss-120b for text and Qwen 3.8 27B for pictures. **Hosting:** Vercel, with Upstash Redis. **Libraries:** [rough.js](https://roughjs.com) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), both MIT, in `public/vendor`. **Fonts:** Bricolage Grotesque and Kalam from Google Fonts. Everything else is plain JavaScript with no build step. The demo video was recorded by script in Chromium on a local run of this code, with emulated phones and Chromium's test camera, and edited with ffmpeg. Its narration is a synthetic voice (Kokoro, open source, run locally through kokoro-js from our Teaser project); the music is the one Tampala makes in code.

Close work, which we credit and do not claim to be ahead of. Besides the papers above:

- **Synthetic Memories** by Domestic Data Streamers ([syntheticmemories.net](https://www.syntheticmemories.net)): human interviewers help one person rebuild a memory as images (from a search summary; the site did not load for us).
- **RentAHuman**: agents commissioning people to do tasks, filming included (from a search summary, not opened by us).
- **Vyclone**: multi-phone video, closed in 2016; we do not know why (from a search summary, not opened by us).

`roadtoycmu`
