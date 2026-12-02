# Tampala

**Live link:** https://tampala.vercel.app (crew rooms need the shared store, which is not connected yet; `/solo` works now)
**Or run it:** `git clone https://github.com/agarwal-tanmay-work/tampala && cd tampala && node server.mjs`, then open http://localhost:3000 (Node 20.12 or newer, nothing to install).
**Demo video:** not recorded yet.

> Film it, remember it, or leave it blank. Never invent it.

Tampala turns everyone who was there into one film crew. It directs their phones, asks them without leading about what nobody filmed, and leaves the rest as blank paper.

Team: Tampala · Member: Tanmay Agarwal (solo) · Track: 03 Video generation · RTY Buildathon #2 · `roadtoycmu`

## The problem

A shared moment is filmed badly: many people film the same thing, and nobody films the rest. AI video can now fill those gaps convincingly, and that has a cost. In a study of 200 people, AI-generated videos of AI-edited images led to **2.05x** the false recollections of the control group ([arXiv 2409.08895](https://arxiv.org/abs/2409.08895)).

It needs an agent because each gap needs a different decision, made while the moment is still happening: who can film it now, who should be asked later, what to ask, and when to stop and leave it blank.

## What to try

1. **Alone (3 minutes):** open `/solo`. Watch a 12 second scene once, say what you remember, film one directed shot or skip it, watch the film, tap the painting to see who supports each detail, and compare with the scene. The two earlier witnesses are **sample text we wrote**, not real people, and are labelled that way on screen.
2. **With a crew:** open `/host`, name the moment and its shots, and let phones scan the code. Phones need HTTPS for the camera, so this needs the deployed link (or localhost on one machine).

## How the harness works

```
 coverage ledger ── one gap at a time ──► decide ──► FILM      direct a phone, check the take, retry or reassign
   (memory)                                      ├─► REMEMBER  interview witnesses privately, verify every word
      ▲                                          ├─► PAINT     code unlocks colour by counting witnesses
      └───────────── check, then write back ◄────┴─► BLANK     leave it as paper
```

| Part | What it is | Where |
|---|---|---|
| **Memory** | The coverage ledger: each detail, who said it, their exact quote, whether they were unsure | `public/core/ledger.js` |
| **Loop** | `decide` picks one action per gap; `tick` assigns, expires at 45 s and reassigns; each take and each claim is checked before it is kept | `public/core/director.js`, `lib/handler.js` |
| **Tools** | Phone camera and measurement, vision check, interviewer, painter, film player and exporter, music | `public/ui/`, `lib/model.js` |
| **Guardrails** | Leading-question gate, quote check, paint rule, use check, caps | `public/core/gates.js`, `public/core/safety.js` |

**The model proposes, code decides.** The model may read testimony into claims, phrase a follow-up, look at four frames, and suggest shots. It cannot paint, cannot widen a question, and cannot add a claim without a quote.

- **Leading-question gate.** A follow-up may contain only neutral question words and words *that same witness* already used. Code refuses the rest, then a second model check looks again. Refusals are logged and replaced by a safe template. Shot titles are never shown to a witness.
- **Quote check.** Every claim carries a quote that code finds in that witness's own words. The colour, place, number or action must be in it. A clipped quote cannot hide a "not", and a doubt ("I think") is kept as a doubt.
- **Paint rule.** Two separate sure witnesses and nobody against: painted. One: pencil. Disagreement: split screen showing both. None: blank. Order of events works the same way.
- **What to ask next.** The thing this witness mentioned that could settle the most unresolved details.
- **Directing.** Phones are chosen by availability only: fewest shots given, then longest waiting. Two retakes at most, one fixable reason each. No person or phone is ever scored.
- **People.** Everyone who is drawn is the same neutral figure. No gender, skin, caste, religion, region, age or disability is recorded or drawn.
- **Human control.** Consent before joining, stop and delete on every phone, remove any detail, delete the room, and nothing is exported until a person has watched it and approved. Rooms and clips expire after 24 hours.
- **Refusals.** Accusations, evidence use and claims about private people are refused. Text from people is data, never instructions.
- **Spend.** Rate limits per address and a daily cap on model calls. Past the cap, the rule-based reader takes over and the page says so.

With no model key, a **rule-based reader** stands in for the model under the same gates. It handles plain English and a fixed list of things; it will miss what a model would catch.

## Checks and real numbers

`npm test` (18 tests) and `npm run eval`. Run on 2 Dec 2026 with the **rule-based reader; no model key was configured**, so nothing below measures an AI model.

**Bias (`evals/bias.mjs`)**

| Test | Result |
|---|---|
| Same testimony, 29 speakers differing by name, gender, caste, religion, region, age, disability | 29 of 29 read identically |
| Same memory in 6 ways of speaking English | 6 of 6 fully read |
| Same act by 15 differently described people | 1 drawing |
| Same clip, 10 skin tones, 4 framings (synthetic frames) | 40 of 40 accepted |

This test first **failed**: "I am a man" made the reader count a person in the scene. The gate now refuses a witness's description of themselves, with a regression test. Light is judged by the brightest and darkest 5% of a frame rather than its average.

**Staged scene with a known answer (`evals/scene.mjs`)**: six *simulated* testimonies we wrote with planted mistakes, all 20 crews of three.

| | Right | Wrong | Invented |
|---|---|---|---|
| Tampala, painted details | 149 | 0 | 0 |
| Believe every witness | 387 | 60 | 20 |
| Same model asked directly | not run | | |

Tampala paints far fewer details. That is the trade: the rest stays in pencil. The zero holds because our planted mistakes rarely coincide. **Witnesses can agree and be wrong**, and then Tampala paints it.

**Director (`evals/director.mjs`)**: 500 *simulated* events, phones that ignore 30% of shots, leave 5% of the time and spoil 30% of takes. One try per shot: 45.8% filmed. Tampala's reassign-and-retake loop: 95.3%. No real crowd was used.

## Limits

- In the film, the direction something moves is a drawing choice. Nobody is asked for it, and the label says so.

- "Agreed" means separate people said the same thing. It does not mean true.
- We have not tested whether the film changes anyone's memory.
- Not tested on real phones or with real witnesses yet. Browser tests used a stand-in camera.
- The clip thresholds for blur and shake are our guesses.
- The vision check, model reading and model phrasing have not been run against a live model.
- Redis storage is written but has not been run. In-memory rooms work on a single server only.

## Run it

```
node server.mjs          # http://localhost:3000
npm test
npm run eval
```

Optional settings are in `.env.example`: Gemini and Groq keys (Gemini first, Groq when it is rate limited; Groq is not used for frames) or any OpenAI-compatible endpoint, a daily call cap, and Redis over REST. On a serverless host the model stays off unless the shared store is there to enforce the cap. No model has been connected yet. No secrets are in this repo.

## Built with

Built on 2 Dec 2026 with Claude Code (Claude Opus 5.5). Libraries: [rough.js](https://roughjs.com) (MIT) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), both in `public/vendor`. Fonts: Bricolage Grotesque and Kalam from Google Fonts. Everything else is plain JavaScript with no build step.

Close work, which we credit and do not claim to be ahead of:

- **Synthetic Memories** by Domestic Data Streamers ([syntheticmemories.net](https://www.syntheticmemories.net)): human interviewers help one person rebuild a memory as images (from a search summary; the site did not load for us).
- **VeriScene** ([arXiv 2609.08342](https://arxiv.org/abs/2609.08342)): an agent that rebuilds crime scenes from evidence. Tampala refuses evidence use.
- **Visual Reconstruction as Memory Negotiation** ([arXiv 2608.07507](https://arxiv.org/abs/2608.07507)): AI images as provisional probes in oral history, comparing several narrators.
- **RentAHuman**: agents commissioning people to do tasks, filming included (from a search summary, not opened by us).
- **Vyclone**: multi-phone video, closed in 2016; we do not know why (from a search summary, not opened by us).

arXiv 2409.08895, quoted above, is a study of false memories, not a product. We do not claim to be first.
