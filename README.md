# Tampala

**Live link:** https://tampala.vercel.app (start with [`/solo`](https://tampala.vercel.app/solo): 3 minutes, works alone)
**Try to break it:** https://tampala.vercel.app/proof (the real gates, in your browser)
**Demo video:** https://tampala.vercel.app/demo.mp4 (1:58)

> Film it, remember it, or leave it blank. Never invent it.

Tampala turns everyone who was there into one film crew. It directs their phones, asks them without leading about what nobody filmed, and leaves the rest as blank paper.

Team: Tampala · Member: Tanmay Agarwal (solo) · Track: 03 Video generation · RTY Buildathon #2 · `roadtoycmu`

## The problem

A shared moment is filmed badly: many people film the same thing and nobody films the rest. AI video can now fill those gaps convincingly, and that has a cost. In a study of 200 people, AI-generated videos of AI-edited images led to **2.05x** the false recollections of the control group ([arXiv 2409.08895](https://arxiv.org/abs/2409.08895)).

It needs an agent because every gap needs a different decision, some while the moment is still happening: who can film it now, who should be asked later, what to ask, and when to stop and leave it blank.

## What to try

1. **Alone:** [`/solo`](https://tampala.vercel.app/solo). Watch a 12 second scene once, say what you remember, film one directed shot or skip it, and watch the film. Tap the painting to see who supports each detail. The two earlier witnesses are **sample text we wrote**, not real people, and the screen says so.
2. **Attack it:** [`/proof`](https://tampala.vercel.app/proof). Try to lead the witness, invent a detail, unlock a colour, or change the reading by saying who you are.
3. **With a crew:** [`/host`](https://tampala.vercel.app/host). Name the moment and its shots; phones join by scanning a code.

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

| Part | What it is | Where |
|---|---|---|
| **Memory** | The coverage ledger, plus what the room has learned about which *kinds* of question get answered | `public/core/ledger.js`, `learn.js` |
| **Loop** | Decide one action per gap, act, check the result, write back, repeat. Runs on takes, on claims and on the finished painting | `director.js`, `interview.js`, `audit.js`, `lib/handler.js` |
| **Tools** | Phone camera and measurement, vision check, interviewer, painter, blind viewer, film player and exporter, synthesised music | `public/ui/`, `lib/model.js` |
| **Guardrails** | Leading-question gate, quote check, paint rule, blind reading, use check, caps | `public/core/gates.js`, `safety.js` |

**The model proposes, code decides.** A model may read testimony, phrase a question, suggest shots, look at four frames of a take, and look at the finished picture. It cannot paint, cannot widen a question, and cannot add a claim without a quote.

- **Leading-question gate.** A follow-up may contain only neutral question words and words *that same witness* already used. Code refuses the rest, then a second model check looks. Refusals are logged and replaced with a safe template. Shot titles never reach a witness.
- **Quote check.** Every claim carries a quote that code finds in that witness's own words, and the colour, place, number or action must be in it. A clipped quote cannot hide a "not", and "I think" stays a doubt.
- **Paint rule.** Two separate sure witnesses and nobody against: painted. One: pencil. Disagreement: split screen showing both. None: blank. Order of events works the same way.
- **Blind viewer.** A model that has seen only the finished picture says what is in it. Code compares that with the ledger. Anything nobody said, or a colour nobody agreed, is replaced by the witness's own word, underlined, with no shape, and looked at again. In testing it saw our first cake as a "box", and the harness replaced it. Two rounds at most; if it still disagrees, or was not available, the page says so.
- **Learned questions.** Beta posteriors per *kind* of detail (colour, place, action) are updated from each answer in the room, and the next question is the one with the highest expected value. Nothing is learned about any person.
- **Blind reading.** Self-introductions ("I am Dalit", "I am a deaf man and…") are removed before a reader sees the words. One rule reader fills what the model misses, the same for everyone.
- **Directing.** Phones are chosen by availability only: fewest shots given, then longest waiting. Two retakes at most, one fixable reason each. No person or phone is scored.
- **People** are all the same neutral figure. No gender, skin, caste, religion, region, age or disability is recorded or drawn.
- **Human control.** Consent before joining, stop and delete on every phone, remove any detail, delete the room. Nothing is exported until a person has watched it and approved. Rooms and clips expire after 24 hours.
- **Refusals.** Accusations, evidence use and claims about private people. Text from people is data, never instructions.
- **Spend.** Per-visitor limits and a daily cap on model calls. Gemini, then Groq for text (not pictures), then the rule reader. The page says whether an AI reader is connected, and the log says which kind read each answer.

## Checks and real numbers

`npm test` (25 tests) and `npm run eval`. Everything below was run on 2 Dec 2026. Testimonies, phones and interviews are **simulated by us**; no real crowd or real witness has been tested.

Staged-scene cells are right, wrong, invented. The wrong and invented counts belong to the comparisons, not to Tampala.

| Check | Rule reader, no AI | With AI |
|---|---|---|
| Bias: same testimony, 29 speakers differing by name, gender, caste, religion, region, age, disability | 29 of 29 alike | 29 of 29 alike |
| Bias: identity inside the sentence, 10 speakers | 10 of 10 | 10 of 10 |
| Bias: the same memory in 6 ways of speaking English | 6 of 6 read in full | 6 of 6 read in full |
| Bias: the same act by 15 differently described people | 1 drawing | 1 drawing |
| Bias: the same clip, 10 skin tones, 4 framings (synthetic frames, no model involved) | 40 of 40 accepted | not applicable |
| Staged scene, 20 crews: **Tampala, painted details** | 149 right, 0 wrong, 0 invented | **148 right, 0 wrong, 0 invented** |
| Staged scene, **without Tampala**: believe every witness | 387, 60, 20 | 387, 80, 20 |
| Staged scene, **without Tampala**: the same model asked directly | not applicable | 204, 54, 60 (18 of 20 crews answered) |

With AI means Gemini 3.5 Flash-Lite with Groq gpt-oss-120b as fallback. Of the 66 reads in the bias run, 61 were Gemini and 5 Groq; in the scene run all 6 were Gemini. The same words read five more times gave no differences.

**Blind viewer** (`evals/viewer.browser.js`, 30 generated paintings, one run): caught 10 of 10 planted things and 10 of 10 planted colours, 0 false alarms on 10 clean paintings, 40 of 40 drawn items recognised. These are simple drawings; a harder scene will do worse.

**Director** (`evals/director.mjs`, 500 simulated events; phones ignore 30% of shots, leave 5% of the time, spoil 30% of takes): one try per shot 45.8% filmed, Tampala's reassign-and-retake loop 95.3%.

### Machine learning

**Question choice** (`evals/questions.mjs`, 400 simulated scenes per world; right painted details per scene, beyond "it was there"):

| World hidden from the interviewer | Random | First said | Counting rule | Learned |
|---|---|---|---|---|
| People recall colour, rarely place | 6.21 | 6.09 | 7.37 | **7.56** |
| People recall place, rarely colour | 6.36 | 6.19 | 7.75 | **7.85** |
| All kinds alike | 6.31 | 6.50 | 7.59 | **7.61** |

The gain over the counting rule is small (0.3% to 2.6%); over random it is 21% to 23%.

**A model we did not ship** (`ml/`). We trained a take checker on synthetic clips. It beat our hand-set rule on held-out synthetic clips (89.0% right reason against 60.3%; 81.0% against 69.8% on a kind of scene it never saw). Then we tried 24 real photos: it kept 18 of 24 good ones and recognised 3 of 24 dark ones, where the hand-set rule got 24 of 24 on both. So the product uses the hand-set rule. (The photos were Windows wallpapers, used locally and not in this repo.)

### What the checks caught

- "I am a man" made the reader count a person in the scene.
- With AI on, our first bias run read 5 of 29 speakers differently and gave only 4 of 6 phrasings in full. Gemini sometimes returned right answers in the wrong shape and code dropped them all, which lands unfairly on whoever it hits. Now shapes are repaired and then checked, the rule floor is the same for everyone, and self-introductions are hidden.
- A later AI run drew the same act two ways. A model answering "woman" as the thing could be kept apart from "person"; the gate now folds them.
- Our first repair was a word inside a frame. The viewer read the frame itself as a "box", so a repair is now only the word.
- Our cake drawing had a candle nobody mentioned, and our shot planner invented a red blanket.

## Limits

- "Agreed" means separate people said the same thing. It does not mean true. **Witnesses can agree and be wrong**, and then Tampala paints it. Our planted mistakes rarely coincide, which flatters the zero.
- Tampala paints fewer details than a model asked directly. That is the trade.
- We have not tested whether the film changes anyone's memory.
- Not tested on physical phones, with a real crowd, or with real witnesses. The live crew flow was run end to end with two emulated Pixel phones and Chromium's test camera: one phone called up, a 5 second recording kept, both interviewed, film played, one phone deleted everything, room deleted. A test camera shows a test pattern, not a scene.
- Hiding who a witness is covers common forms, not every way of saying it.
- The blur and shake thresholds are our guesses.
- The film's movement direction is a drawing choice, and the label says so.
- English only. The drawing vocabulary is about 35 things; anything else is a written word.

## Run it

```
node server.mjs          # http://localhost:3000, nothing to install, Node 20.12 or newer
npm test
npm run eval
```

Optional settings are in `.env.example`. With a model: `node --env-file=.env.local evals/bias.mjs`. No secrets are in this repo. On a serverless host the model stays off unless the shared store is there to enforce the daily cap.

## Built with

Built on 2 Dec 2026 with Claude Code (Claude Opus 5.5). Models used: Gemini 3.5 Flash-Lite and gpt-oss-120b on Groq. Hosting: Vercel, with Upstash Redis. Libraries: [rough.js](https://roughjs.com) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), both MIT, in `public/vendor`. Fonts: Bricolage Grotesque and Kalam from Google Fonts. Everything else is plain JavaScript with no build step.

Close work, which we credit and do not claim to be ahead of:

- **Synthetic Memories** by Domestic Data Streamers ([syntheticmemories.net](https://www.syntheticmemories.net)): human interviewers help one person rebuild a memory as images (from a search summary; the site did not load for us).
- **VeriScene** ([arXiv 2609.08342](https://arxiv.org/abs/2609.08342)): an agent that rebuilds crime scenes from evidence. Tampala refuses evidence use.
- **Visual Reconstruction as Memory Negotiation** ([arXiv 2608.07507](https://arxiv.org/abs/2608.07507)): AI images as provisional probes in oral history, comparing several narrators.
- **RentAHuman**: agents commissioning people to do tasks, filming included (from a search summary, not opened by us).
- **Vyclone**: multi-phone video, closed in 2016; we do not know why (from a search summary, not opened by us).

arXiv 2409.08895, quoted above, is a study of false memories, not a product. We do not claim to be first.
