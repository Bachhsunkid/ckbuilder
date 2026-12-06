# Architecture (C4 model)

CKB Mines from the outside in, following the [C4 model](https://c4model.com): system context, containers, components, then the code-level flows that matter. Each level zooms into one box of the level above.

Read this for orientation. The rules themselves live in [SPEC.md](../SPEC.md) (single game) and [ADR 0001](adr/0001-multi-round-sessions.md) (sessions). If this page and the code disagree, the code wins: fix this page.

Diagrams use mermaid flowcharts with C4 conventions: rounded boxes are people, `[[ ]]` are external systems, cylinders hold data.

## Level 1: System context

Who uses CKB Mines and what it depends on.

```mermaid
flowchart TB
  player([Player<br/><i>plays rounds with testnet CKB</i>])
  operator([Operator<br/><i>runs the house, funds collateral</i>])

  mines[CKB Mines<br/><i>3×3 mines game on a state channel;<br/>the operator cannot rig a board or keep a win</i>]

  wallet[[Wallet<br/><i>JoyID or another CCC wallet</i>]]
  ckb[[CKB testnet<br/><i>public RPC; holds deposits,<br/>session cells and payouts</i>]]
  faucet[[Nervos faucet]]
  explorer[[CKB explorer]]

  player -- "plays, verifies, withdraws (HTTPS)" --> mines
  player -- "gets testnet CKB" --> faucet
  operator -- "deploys, configures, splits house cells" --> mines
  mines -- "asks for one deposit signature" --> wallet
  mines -- "reads cells, sends transactions" --> ckb
  mines -. "links each transaction" .-> explorer
```

| Element | Role |
|---|---|
| Player | Connects a wallet, deposits once, plays off-chain rounds, withdraws. Can close a session alone if the operator disappears. |
| Operator | Holds the house key, keeps enough free house cells for collateral (250 × max bet + 61 CKB per session). |
| Wallet | Signs exactly one transaction per session: the deposit. Rounds and the cooperative withdraw are signed by a browser-held session key. |
| CKB testnet | The only place money moves. The `mines-session` lock decides who gets paid, so the operator's database is never the source of truth for balances. |

## Level 2: Containers

What runs where inside CKB Mines.

```mermaid
flowchart TB
  player([Player])
  wallet[[Wallet]]
  ckb[[CKB testnet RPC]]

  subgraph system [CKB Mines]
    web[Web app<br/><i>Next.js 16, React 19, CCC connector</i><br/>Play, Leaderboard, Stats, Verify, Feedback]
    store[(Browser storage<br/><i>localStorage</i><br/>session key, signed states, receipts)]
    api[Game server<br/><i>Node, Fastify 5, CCC</i><br/>seals boards, co-signs states,<br/>watches and defends sessions]
    db[(Database<br/><i>PostgreSQL</i><br/>sessions, rounds, reveals,<br/>house cell reservations)]
    scripts[On-chain scripts<br/><i>TypeScript on ckb-js-vm</i><br/>mines-session, mines-lock]
  end

  player -- HTTPS --> web
  web -- "JSON over HTTPS /api/*" --> api
  web -- "reads and writes" --> store
  web -- "deposit to sign" --> wallet
  web -- "reads cells; sends a close alone" --> ckb
  api -- SQL/TLS --> db
  api -- "co-signed deposit, close, settle" --> ckb
  ckb -- "runs the lock on every spend" --> scripts
```

| Container | Tech | Hosted on (playtest) | Responsibility |
|---|---|---|---|
| Web app | Next.js, React, `@ckb-ccc/connector-react` | Vercel Hobby | UI; runs `SessionPlayer`, which checks every state the operator signs and can close alone |
| Browser storage | `localStorage` | Player's browser | Everything the player needs to close alone: session key, latest co-signed state, round receipts. A backup URL exports it. |
| Game server | Fastify, `pg`, CCC `SignerCkbPrivateKey` | Render free, Docker, Singapore | API, house wallet, two watchers that move sessions and single bets forward from what the chain says |
| Database | PostgreSQL | Neon free | Operator's records. Safe to restart from: watchers resume from rows. |
| On-chain scripts | ckb-js-vm, `@ckb-js-std` | CKB testnet cells (code hashes in `packages/chain/src/*.testnet.json`) | `mines-session`: the state channel lock. `mines-lock`: one bet cell (single game, hidden from the menu). |

Two npm packages are not containers but are compiled into several of them, so they appear at level 3: `packages/protocol` (pure rules) and `packages/chain` (transactions and player SDKs).

### Trust boundaries

- **The operator's server is untrusted by design.** The web app re-checks every board commitment, signature and payout (`P.check*`, `checkSession`) before the player signs anything.
- **The database is not trusted for money.** Payouts follow the latest state both sides signed, enforced by `mines-session` on chain.
- **Secrets:** the house key is only in the server's environment (`PRIVATE_KEY`). The session key is generated in the browser and never leaves it.

## Level 3: Components

### Game server (`apps/server`)

```mermaid
flowchart TB
  web[Web app]
  ckb[[CKB testnet]]
  db[(PostgreSQL)]

  subgraph api [Game server]
    http[HTTP API<br/><code>http.ts</code><br/>routes, CORS, rate limit, errors]
    sessions[Sessions<br/><code>sessions.ts</code><br/>create, open, rounds, ack, withdraw, name]
    game[Game<br/><code>bets.ts</code><br/>single on-chain bets]
    stats[Stats<br/><code>stats.ts</code><br/>summary, leaderboard, 15 s cache]
    feedback[Feedback<br/><code>feedback.ts</code><br/>store playtest feedback]
    house[House<br/><code>house.ts</code><br/>operator wallet, cell reservation]
    sw[SessionWatcher<br/><code>session-watcher.ts</code><br/>expire, confirm, idle close,<br/>answer stale close, settle]
    bw[Watcher<br/><code>watcher.ts</code><br/>single bets: loss, forfeit]
    dbm[db<br/><code>db.ts</code>, <code>sql/schema.sql</code><br/>pool, migrate, row updates]
    chain[[packages/chain<br/>tx builders, state signing]]
  end

  web -- "/api/sessions/*, /api/config,<br/>/api/stats, /api/leaderboard, /api/feedback" --> http
  http --> sessions & game & stats & feedback
  sessions --> house
  game --> house
  stats --> house
  sw --> sessions
  bw --> game
  sessions & sw & game & bw --> chain
  dbm --> db
  house -- "live cells, send tx" --> ckb
  sw -- "follow session cell" --> ckb
```

Every component reads and writes PostgreSQL through `db.ts`; those edges are left out to keep the diagram readable.

| Component | Key behaviour |
|---|---|
| HTTP API | Fastify; `trustProxy` for per-IP limits behind Render; 600 req/min per IP, 6 session creates/min; `ApiError` → 4xx, `HouseBusyError` → 503 |
| Sessions | Builds and checks the deposit, co-signs it, signs each round state, keeps one live session per wallet. `publicConfig()` is the session part of `/api/config`. |
| House | Picks the smallest free house cell that is large enough, or merges several, and reserves each in `house_reservations` (insert-or-skip), so two sessions never spend the same cell |
| SessionWatcher | Ticks every `WATCH_INTERVAL_MS` (4 s). Expires `committed` sessions after `SESSION_COMMIT_TIMEOUT` (900 s), confirms deposits, closes idle sessions after `SESSION_IDLE`, answers a stale `CLOSE` with a newer state, posts the loss proof, settles after `D_CHALLENGE` |
| Stats | Reads settled rounds only; the chain holds the deposits and payouts behind them |
| Feedback | `POST /api/feedback`: message (5–2,000 chars), optional contact and wallet address, into the `feedback` table. 5 per 10 min per IP. Read by the operator in the database console; nothing is shown back on the site |
| Watcher, Game | The single-game paths A–D from SPEC 7.3. Still served at `#single`, hidden from the menu. |

`main.ts` wires them up, starts both watchers and, on Render, pings its own `/api/health` every 10 minutes so the free instance rarely sleeps.

### Web app (`apps/web/app`)

```mermaid
flowchart TB
  api[Game server]
  wallet[[Wallet]]
  ckb[[CKB testnet]]
  store[(localStorage)]

  subgraph web [Web app]
    shell[MinesApp<br/><code>MinesApp.tsx</code><br/>CCC provider, wallet menu, hash tabs]
    session[Session<br/><code>Session.tsx</code><br/>setup, opening steps, board,<br/>bank, withdraw, close alone]
    board[Leaderboard, Stats<br/><code>Board.tsx</code>]
    fb[Feedback<br/><code>Feedback.tsx</code>]
    verify[Verify, SessionVerify<br/><code>Verify.tsx</code>, <code>SessionVerify.tsx</code>]
    play[Play<br/><code>Play.tsx</code><br/>single game, #single]
    lib[lib<br/><code>lib.ts</code><br/>API base, config, saved sessions,<br/>friendly errors]
    sdk[[SessionPlayer, MinesPlayer<br/>packages/chain]]
  end

  shell --> session & board & verify & play & fb
  session --> sdk
  play --> sdk
  session & board & verify --> lib
  sdk -- "fetch /api/*" --> api
  board -- "fetch /api/stats, /api/leaderboard" --> api
  fb -- "POST /api/feedback" --> api
  sdk -- "deposit" --> wallet
  sdk -- "close alone" --> ckb
  lib --> store
```

`Session.tsx` is the UI; the money logic is in `SessionPlayer`, so the E2E scripts in `apps/server/scripts` drive the same code path without a browser.

### Shared packages and scripts

```mermaid
flowchart LR
  protocol[packages/protocol<br/>layout, Merkle receipts, payouts,<br/>encoding, checkSession<br/><i>no dependencies, hash injected</i>]
  chain[packages/chain<br/>CCC tx builders, state signing,<br/>SessionPlayer, MinesPlayer,<br/>deployment records]
  script[packages/script<br/>mines-session, mines-lock<br/><i>bundled for ckb-js-vm</i>]
  server[apps/server]
  web[apps/web]

  chain --> protocol
  script --> protocol
  server --> chain
  web --> chain
```

One rule implementation runs in three places: the lock script on chain, the server, and the browser. A rule change in `packages/protocol` changes the on-chain lock, so it needs a redeploy of the script and a new code hash in `packages/chain/src/*.testnet.json`.

## Level 4: Code (key flows)

Only the flows needed to reason about money and failure. Full detail: [ADR 0001](adr/0001-multi-round-sessions.md).

### Opening a session

```mermaid
sequenceDiagram
  participant W as Web (SessionPlayer)
  participant J as Wallet
  participant S as Game server
  participant C as CKB testnet
  W->>W: new session key, saved before anything irreversible
  W->>S: POST /api/sessions (playerLock, keyHash, deposit, maxBet)
  S->>S: reserve house cells (250 × maxBet + 61 CKB), status committed
  S-->>W: args, deposit tx with the house inputs, sigH(state 0)
  W->>W: check args, tx and sigH, then sign state 0 with the session key
  W->>J: add player inputs and fee, sign deposit (the only wallet popup)
  J-->>W: signed tx
  W->>S: POST /api/sessions/:id/open (tx, sigP)
  S->>S: check sigP and tx, reserved cells still live
  S->>C: co-sign and send, status opening
  S-->>W: tx hash
  C-->>S: committed (SessionWatcher), status open
```

If the wallet takes longer than `SESSION_COMMIT_TIMEOUT` (900 s), the watcher expires the session and releases the house cell. A late `/open` then gets 409, `SessionPlayer` marks the record `failed`, and the page returns to setup. Nothing can reach the chain without the operator's co-signature, so no CKB moves.

### A round

Off-chain, signed by the browser session key and the operator: see [ADR 0001 §5](adr/0001-multi-round-sessions.md#5-a-round-off-chain). Each round costs a few HTTP round trips and database writes; about 1.2 s on the public deployment.

### Session lifecycle

Server record (`sessions.status`) and session cell on chain:

```mermaid
stateDiagram-v2
  [*] --> committed: POST /api/sessions
  committed --> expired: not opened within 900 s, or the wallet starts a new session
  committed --> opening: POST /open, deposit sent
  committed --> failed: node rejects the deposit
  opening --> open: deposit committed
  opening --> failed: deposit dropped or rejected
  open --> withdrawing: POST /withdraw (COOP_CLOSE)
  open --> closing: idle close, or a CLOSE seen on chain
  withdrawing --> closed: payout committed
  withdrawing --> closing: a CLOSE seen on chain
  closing --> closed: SETTLE after D_CHALLENGE, or COOP_CLOSE
  expired --> [*]
  failed --> [*]
  closed --> [*]
```

On chain the cell goes `Open → Closing → Paid` or straight `Open → Paid`; the modes and their checks are in [ADR 0001 §6](adr/0001-multi-round-sessions.md#6-on-chain-transitions).

### Data model

```mermaid
erDiagram
  sessions ||--o{ session_rounds : has
  session_rounds ||--o{ session_reveals : has
  bets ||--o{ reveals : has
  sessions }o--o{ house_reservations : "reserves cells"
  bets }o--o{ house_reservations : "reserves cells"
  sessions {
    uuid id PK
    text status
    text player_lock_hash
    jsonb args
    bigint deposit
    bigint house_deposit
    jsonb state "newest state both signed"
    text close_tx
    bigint paid_player
  }
  house_reservations {
    text out_point PK
    uuid bet_id "bet or session id"
    text purpose
    boolean released
  }
```

Schema: [`apps/server/sql/schema.sql`](../apps/server/sql/schema.sql), applied on start by `migrate()`.

## Deployment

```mermaid
flowchart LR
  subgraph browser [Player's browser]
    webrt[Web app bundle]
    ls[(localStorage)]
  end
  subgraph vercel [Vercel Hobby]
    static[Next.js build<br/>ckb-mines.vercel.app]
  end
  subgraph render [Render free, Singapore]
    docker[Docker: game server<br/>ckb-mines-api.onrender.com]
  end
  subgraph neon [Neon free, Singapore]
    pg[(PostgreSQL)]
  end
  rpc[[CKB public testnet RPC]]

  static -- serves --> webrt
  webrt --- ls
  webrt -- HTTPS --> docker
  webrt -- RPC --> rpc
  docker -- TLS --> pg
  docker -- RPC --> rpc
```

| Concern | Setting |
|---|---|
| Server build | `render.yaml` at the repo root; branch `ckb-mines-launch`; manual deploy |
| Web build | `npx vercel deploy --prod` from `my-project`; `NEXT_PUBLIC_API` points at Render |
| Secrets | `PRIVATE_KEY`, `DATABASE_URL` in the Render dashboard only |
| Cold start | Free Render sleeps after 15 min idle; the web app retries `/api/config` and says it is waking the server |
| Capacity | Concurrent sessions = free house cells ÷ (250 × max bet + 61 CKB); about 6 at a 5 CKB max bet |

Step-by-step setup: [README, Deploy](../README.md#deploy-public-testnet).
