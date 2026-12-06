# How to play CKB Mines (testnet)

CKB Mines is a 3×3 mines game on the CKB **testnet**. The CKB you play with is free and has no value.

## 1. Get a wallet and testnet CKB

1. Open the site and press **Connect wallet**. [JoyID](https://joy.id) works in the browser with a passkey (Face ID, Touch ID or a security key), nothing to install. Other CKB wallets in the list work too.
2. Open the wallet menu (your address, top right), press **Copy address**, and paste it into the [Nervos testnet faucet](https://faucet.nervos.org).
3. Wait for the faucet transaction. Your balance in the header updates by itself. A 150 CKB session needs about 212 CKB in the wallet (deposit, 61 CKB change, or 63 CKB for JoyID, fee).

## 2. Open a session

- Pick a **deposit** (100–2000 CKB, what you bring to the table) and a **max bet** (up to 5 CKB: the largest stake for one round, for the whole session).
- The operator locks twice your best possible win at that max bet (250 × max bet), so a few wins do not lower the stakes you can play. The setup panel shows how many tables are free.
- Press **Open session** and sign once in your wallet. You have 15 minutes to sign; a passkey wallet like JoyID can take a while. The deposit lands in about 30–60 s.
- If you sign too late, the page says so and nothing is sent: open the session again.

## 3. Play rounds

- Choose a difficulty: Easy (2 mines), Medium (3), Hard (4).
- Choose a stake and press **Start round**. Open tiles one by one; every safe tile raises the multiplier.
- **Bank** whenever you like, or hit a mine and lose the stake. Rounds are instant and need no wallet popup.
- Tick **Start the next round right away** to skip the controls: **Next round** then starts at once with the same difficulty and stake (lowered if your balance no longer covers it).
- The operator keeps 5% of your profit on a win. No cash-out strategy beats the game: you only choose how much risk to take.
- After each round, five checks run in your browser: the layout was fixed before your seed existed, it has the right number of mines, your picks match, the receipts are valid, and the payout follows the rules.

## 4. Withdraw

- Press **Withdraw** any time between rounds. Your balance comes back to your wallet in one transaction, with no wallet popup. It lands in the next block, usually 30 to 60 seconds; the panel links the payout transaction while you wait.
- If you stop playing, the operator closes the session for you after 15 minutes of inactivity and pays your balance.
- If the operator stops answering, the page offers **Close alone**: it posts your latest signed state on chain and collects after the challenge window (1 hour in this playtest).

## Good to know

- Your session key and signed states live in this browser. Use the same browser to resume a session; **Download session backup** keeps a copy.
- One live session per wallet.
- **Leaderboard name:** open **Leaderboard name** in the session panel and save a name (3–20 letters, digits, `_` or `-`). It replaces your address on the leaderboard. Your session key signs it, so there is no wallet popup.
- A round never leaves your balance between 0 and the smallest cell your wallet can receive (61 CKB, or 63 CKB for JoyID), so every balance can be paid out.
- If all tables are taken, try again in a minute: each session reserves operator capacity.
- Found a bug or something confusing? Tell me in the **Feedback** tab (https://ckb-mines.vercel.app/#feedback). No account needed; if a wallet is connected, its address is attached so I can find your sessions.
