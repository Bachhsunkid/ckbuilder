# Week 12 — week ending 2026-12-13

**Name:** Trinh Bach · **Track:** CKBuilders
**Focus:** Wrap-up: playtest post, programme metrics, retrospective
**Time spent:** ~8h

## TL;DR

- Posted the playtest in the community group; 4 new wallets played after it.
- Not done: contacting Neon / DevRel.

## 1. Covered this week

| Item | Status |
|---|---|
| Playtest post in the community group | Done (2026-12-12) |
| Neon / DevRel contact | Not done |
| Metrics snapshot (2026-12-13) and test run (2026-12-12) | Done |

## 2. Retrospective: 12 weeks

**What I learned**

- The part that stayed with me the most is how UTXO-style Cells work. Coming from an account model, I had to get used to the idea that nothing is updated in place: a transaction consumes Cells and creates new ones.
- That model made the game design possible: one session Cell holds both sides' money, and each round is just a newer state that both sides sign off-chain ([week 8](../week-08/report.md)).

**What went wrong**

- I assumed the smallest Cell is always 61 CKB. It depends on the lock: a JoyID Cell needs 63 CKB, and a real session got stuck because of it ([week 10](../week-10/report.md)).
- My first lock script did not constrain the outputs, so funds could be redirected. I fixed it in [week 6](../week-06/report.md).

**What I would do differently**

- Share the playtest earlier, and contact Neon / DevRel before building instead of leaving it open until the end.

## 3. Practical progress

### State of CKB Mines (2026-12-13)

- Live: https://ckb-mines.vercel.app
- Unit and mock tests: 120/120 pass (protocol 28, chain 26, lock scripts 62, server 4).

**Public deployment numbers** ([Stats](https://ckb-mines.vercel.app/#stats), since the leaderboard reset of 2026-12-06):

| Metric | Value |
|---|---|
| Wallets that played | 10 (including my own test wallets) |
| Sessions | 26 |
| Rounds (signed off-chain) | 128, of which 24 banked |
| Wagered / paid back in rounds | 575 CKB / 332.45 CKB |
| Withdrawn on chain | 9,550.02 CKB |
| Since the playtest post (2026-12-12) | 4 new wallets, 8 more sessions, 27 more rounds, of which 2 banked |

![Stats tab](assets/stats.png)

![Leaderboard, all time](assets/leaderboard.png)

### Against the targets in the SPEC (section 14)

| Target | Result |
|---|---|
| At least 15 distinct players from the cohort | Not met: 10 wallets in total, including my own tests |
| At least 100 games settled on testnet, with tx hashes | 72 single games and 60 sessions settled in E2E runs ([PLAN](../my-project/PLAN.md) 2.1, 2.2) |
| Paths A–D exercised on testnet | Done |
| "Server killed" drill pays the earned winnings | Passed, for single games and for sessions |
| Rigged layout rejected in the mock suite | Passed (`mines-lock.test.ts`) |
| Verify page matches the chain | 72/72 single games passed all five checks |
| Time from cash-out to confirmed payout | 32.3–45.5 s on the public site (4 session withdrawals) |

### Failure drills on testnet (sessions, run 2026-12-06)

| Drill | What it shows | Settle transaction |
|---|---|---|
| `killed` | Operator down mid-round, player collects 153.39285714 CKB alone | [`0xced84c7b…2049`](https://testnet.explorer.nervos.org/transaction/0xced84c7bde7db9a92fea03419998156b48fcb91c84c1a2c49449d435224d2049) |
| `stale-house` | An old state is posted, the player answers with a newer one and collects 151.35714284 CKB | [`0xa9ff4c0c…031e`](https://testnet.explorer.nervos.org/transaction/0xa9ff4c0c98b50f77b5e0ac68def4f7f2bc0d0dc71feba74685562c28d4c5031e) |

## 4. Blockers / questions

1. **Neon / DevRel:** not contacted yet.
