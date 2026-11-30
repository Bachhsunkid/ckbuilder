# Week 10 — week ending 2026-11-29

**Name:** Trinh Bach · **Track:** CKBuilders
**Focus:** CKB Mines public testnet playtest: JoyID end to end, merge and deploy, then fixes from my own play-through
**Time spent:** [fill in]h

## TL;DR

- **JoyID works end to end on the public site** (2026-11-28): passkey-signed deposit, a round, and a cooperative withdraw that paid 152.71 CKB, exact to the shannon.
- **The launch is on `main`:** PR [#3](https://github.com/Bachhsunkid/ckbuilder/pull/3) merged on 2026-11-29. The web app now deploys from `main` on every push. The API on Render still needs a manual deploy.
- **New architecture doc:** a C4 model with 9 mermaid diagrams ([docs/architecture.md](../my-project/docs/architecture.md)). The README, SPEC, PLAN, ADR 0001 and player guide were synced with the code.
- **A real bug found by playing:** a JoyID session could not withdraw a 61.14 CKB balance, and its session cell got stuck. Root cause: a JoyID cell needs 63 CKB, but the round rules assumed 61. It is fixed without changing the on-chain lock, along with four UX items from the same play-through.
- **Not done:** the fix branch [`playtest-feedback`](https://github.com/Bachhsunkid/ckbuilder/tree/playtest-feedback) is pushed but not merged yet, so it is not deployed. The stuck session still has to be withdrawn from the browser that opened it.

## 1. Covered this week

| Item | Status |
|---|---|
| JoyID with sessions on the public site | Done (2026-11-28) |
| Passkey signing window for the session deposit (5 → 15 min) | Done, deployed ([`e6377be`](https://github.com/Bachhsunkid/ckbuilder/commit/e6377be)) |
| C4 architecture doc, docs synced with the code | Done ([`d66d78c`](https://github.com/Bachhsunkid/ckbuilder/commit/d66d78c)) |
| PR #3 merged into `main`, Vercel deploys from `main` | Done ([`c74cdee`](https://github.com/Bachhsunkid/ckbuilder/commit/c74cdee)) |
| Playtest feedback: JoyID withdraw bug, max bet, auto-start, names, transitions | Done on branch, not merged ([`a1f331e`](https://github.com/Bachhsunkid/ckbuilder/commit/a1f331e)) |
| JoyID with single games, `stale-house` and `killed` session drills | Not started |

## 2. Key learnings

**The smallest cell depends on the lock, not on CKB**

- "61 CKB" is the occupied capacity of a cell with the default secp256k1 lock: 8 (capacity) + 32 (code hash) + 1 (hash type) + 20 (args). A JoyID lock has 22 bytes of args, so its smallest cell is **63 CKB**. I had hardcoded 61 everywhere, in both the on-chain dust rule and the off-chain signing rules.
- What happened: a round left my JoyID session with 61.14 CKB. The session lock requires the player to receive exactly that. But a 61.14 CKB output with a JoyID lock is below its occupied capacity, so the node refuses the transaction. The cooperative withdraw failed, the operator's retry loop failed every time, and closing alone would have failed the same way. The session cell (1,550 CKB, both deposits) was stuck.
- Confirmed with `test_tx_pool_accept` on the testnet node. Paying 61.14 CKB was rejected with `InsufficientCellCapacity ... expected occupied capacity 63 CKB`. Paying 64 CKB passed the capacity check and failed only on the (dummy) signature.
- The fix needs no new lock. The lock checks only that both sides signed a state and that the outputs match that state's shares. So:
  - the signing rules use `minCellFor(playerLock)`, the real occupied capacity of the player's lock, so a balance is either 0 or at least that;
  - a session that is already stuck is unblocked by signing a **later** final state in which the operator tops the balance up to 63 CKB (1.86 CKB from the operator).

```mermaid
flowchart LR
    A["balance 61.14 CKB<br/>final state n"] -->|coop close| X["output 61.14 CKB<br/>to JoyID lock"]
    X -->|node| R["rejected:<br/>JoyID cell needs 63 CKB"]
    A -->|retry withdraw| B["final state n+1<br/>operator tops up to 63"]
    B -->|coop close| OK["paid"]
```

**Collateral headroom decides whether the max bet holds**

- The operator deposit was exactly the best case of one max bet on Hard (125 × max bet). Every win moved CKB from the operator side to the player side, so the next round's largest stake dropped. To a player it looked like the game punished winning.
- The operator now deposits 250 × max bet, and the server enforces the max bet agreed at opening on every difficulty. Before, Easy allowed a stake above it. The stake stays at the max bet until the operator has lost about one full best case.
- The trade-off is capacity: each table holds twice as much operator CKB, so about 6 tables fit instead of 13 at a 5 CKB max bet. On CKB, operator liquidity is a set of cells, and this is the number a new player hits first.

**A key the player already holds can sign more than states**

- Leaderboard names needed proof that the request comes from the wallet's owner. Asking JoyID to sign a message means another passkey popup. The session key is already bound to the wallet in the session's lock args (`playerKeyHash`), so it signs the name instead, with no popup. The name is off-chain only and unique, ignoring case.

## 3. Practical progress

### JoyID end to end (2026-11-28)

- Deposit signed with a passkey, one round, cooperative withdraw paid 152.71 CKB, exact to the shannon. Transactions: deposit `0xb0807351…4f98`, close `0xb08b935c…da6b`.
- The first attempt expired because the operator held the table for only 5 minutes while the passkey wallet signed. Sessions now get 15 minutes (`SESSION_COMMIT_TIMEOUT`). A refused open returns the page to setup with a clear message.

### Merge, deploy, docs (2026-11-29)

- PR #3 merged. `render.yaml` asks Render to deploy on push, but the Render account has no GitHub deployment credential, so the API still needs **Manual Deploy**. The README says so.
- [docs/architecture.md](../my-project/docs/architecture.md): C4 context, containers, components, the session sequence and state machine, and deployment. All 9 diagrams render with mermaid-cli.

### Fixes from my play-through (2026-11-30)

| Feedback | Change |
|---|---|
| Withdrawing 61.14 CKB failed with a JoyID wallet | `minCellFor(playerLock)` in the round rules (client and server). A stuck withdrawal can be signed again with a topped-up balance |
| The max stake dropped after wins; the per-round bet needed a firm limit | Operator deposit 250 × max bet; the max bet is stored per session and enforced |
| Most people keep the same bet | "Start the next round right away" checkbox: **Next round** starts at once with the same difficulty and stake |
| Leaderboard shows only addresses | Leaderboard names (3–20 characters), signed by the session key |
| Panel steps and tab changes jump | 0.2 s fade and lift on step and tab changes, off under `prefers-reduced-motion` |

- **Results:**

  | Check | Result |
  |---|---|
  | Unit and mock tests | 120/120 pass (4 new), typecheck clean |
  | Local server against testnet, dev wallet | Open 150 CKB → round → bank → auto-started round → bank → withdraw 150 CKB on chain |
  | API checks | 6 CKB stake on a 5 CKB session refused; bad name signature and invalid name refused |
  | Not checked live | Top-up of the stuck JoyID session: it needs the browser that holds that session's key. Unit tests run the topped-up close against the lock rules |

  ![Round settled: the five checks and the auto-start checkbox](assets/auto-start.jpg)

  ![Leaderboard with a player name](assets/leaderboard-name.jpg)

## 4. Blockers / questions

1. **Merge and deploy the fix.** Branch `playtest-feedback` needs a PR and a merge into `main`, then a Render **Manual Deploy**. The database migration is additive and runs when the server starts.
2. **Rescue the stuck JoyID session** (cell `0x7664e69f…00a9`, 1,550 CKB). After the deploy, open the site in the browser that played it and press **Retry withdraw**. The player gets 63 CKB and the operator the rest.
3. **Neon / DevRel review of the SPEC:** status unknown. [fill in]
