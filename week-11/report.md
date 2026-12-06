# Week 11 — week ending 2026-12-06

**Name:** Trinh Bach · **Track:** CKBuilders
**Focus:** Getting CKB Mines ready to share with the community: deploy last week's fixes, measure payout time, run the two missing failure drills, add a feedback channel
**Time spent:** 8h

## TL;DR

- **Last week's fixes are live:** PR [#4](https://github.com/Bachhsunkid/ckbuilder/pull/4) (JoyID withdraw, max bet, auto-start, names) merged on 2026-11-30 and deployed.
- **The two missing drills pass:** `killed` (the operator dies mid-round) and `stale-house` (the operator posts an old state). In both, the player recovered the exact balance on chain without the operator.
- **"Slow cashout" is block time, not the server:** withdraw answers in 0.6–0.8 s; the payout lands 32–45 s later. The page now links the payout tx right away and says how long to wait.
- **New on the site:** a Feedback tab, a "How to play" popup, and a "House pool · coming soon" tab with the idea.
- **Leaderboard reset** before the public post: closed test sessions' rounds deleted, names kept.

## 1. Covered this week

| Item | Status |
|---|---|
| PR #4 merged, Render manual deploy | Done (2026-11-30, [`418c107`](https://github.com/Bachhsunkid/ckbuilder/commit/418c107)) |
| Public E2E run with payout timing | Done, 4/4 sessions paid exactly |
| `killed` and `stale-house` session drills | Done, both PASS |
| Feedback tab, payout tx link during withdraw | Done, deployed ([`6faf5a4`](https://github.com/Bachhsunkid/ckbuilder/commit/6faf5a4)) |
| How to play popup, House pool coming-soon tab | Done, pushed ([`d7784e8`](https://github.com/Bachhsunkid/ckbuilder/commit/d7784e8)) |
| Leaderboard reset on the live database | Done |
| Post the playtest in the community group | Not yet |

## 2. Key learnings

**Measure before fixing**

- Players said cashout felt slow. My guess was lock contention: the per-session lock is shared by the chain watcher and the HTTP handlers. I added timings to the E2E script before changing anything.
- Result on the public deployment: the withdraw request returns in 620–794 ms, and the payout is committed 32–45 s later. That is one or two testnet blocks, so there was nothing to fix on the server. The real problem was that the page showed nothing during those 30–60 s. The fix was UX only: show the payout tx hash immediately and say "usually 30–60 s".

**The player's safety does not depend on the operator being up**

- `killed`: I stopped the operator server with a round live and two receipts signed. The player's browser closed the session alone, posted the receipts, and collected after the challenge window. When the server came back it recorded the close from the chain.
- `stale-house`: with the server down, an old state that favoured the house was posted on chain (n=0). The player's watcher saw it, posted its newer signed state (n=2), and settled. The newer state wins because the lock only accepts an update with a higher nonce.
- Both drills check the payout to the shannon against what the signed states say.

```mermaid
sequenceDiagram
    participant H as Operator (stale)
    participant C as CKB
    participant P as Player browser
    H->>C: close with state n=0
    P->>C: update with signed state n=2
    Note over C: challenge window
    P->>C: settle
    C-->>P: 151.357 CKB (expected 151.357)
```

## 3. Practical progress

### Payout timing on the public site (2026-12-06)

- `session-e2e.ts` now records `withdrawMs` and `payoutMs`, and respects the 5 CKB max bet.
- Run: 4 sessions, 12 rounds, round median 489 ms (p95 991 ms), withdraw `[794, 651, 620, 627]` ms, payout `[41.6, 45.5, 32.3, 32.5]` s.

### Failure drills (local server against testnet, challenge window 120 s)

| Drill | Session | Expected = paid | Transactions |
|---|---|---|---|
| `killed` | `ee11b753` | 153.39285714 CKB | close `0x84732be1…`, receipts `0xfa2ede82…`, settle `0xced84c7b…` |
| `stale-house` | `9e14195f` | 151.35714284 CKB | stale close `0xa7624ec9…`, update `0x9c6580f1…`, settle `0xa9ff4c0c…` |

### Ready for players

- **Feedback tab** (`#feedback`): free text plus optional contact, stored in a `feedback` table, rate limited to 5 per 10 minutes. The connected address is attached so I can find the player's sessions. Checked on the live site after deploy.
  ![Feedback sent on the live site](assets/feedback-sent.jpg)
- **How to play** opens as a popup from the header and footer instead of sending players to GitHub.
  ![How to play popup](assets/how-to-play.jpg)
- **House pool · coming soon:** today one operator wallet backs every table. The idea is a shared pool cell where anyone deposits CKB for shares, session house deposits come from the pool, and shares rise or fall with player results.
  ![House pool coming-soon tab](assets/house-pool.jpg)
- **Leaderboard reset:** deleted 87 rounds and 160 reveals of closed sessions in one statement, scoped so live sessions keep the rounds the watcher needs for proofs.
- Docs updated: PLAN (drill results, payout timing), PLAY, architecture, launch announcement.
- Tests 120/120 pass, typecheck clean.

## 4. Blockers / questions

1. **Post the playtest** in the community group and collect feedback.
2. **Mermaid diagrams in `architecture.md`** were edited (Feedback added) but not re-rendered this week.
3. **Neon / DevRel:** not contacted yet. I'll reach out after the first round of playtest feedback, with two questions: is a shared house pool a reasonable next step, and would it fit the Spark programme?
