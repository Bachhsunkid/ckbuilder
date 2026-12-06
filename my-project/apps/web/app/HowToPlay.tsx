'use client';
import { useEffect, useRef } from 'react';
import { FAUCET } from './lib';

/** The short rules, in a modal. docs/PLAY.md is the long version; keep the two in step. */
export function HowToPlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="howto"
      aria-labelledby="howto-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="howto-body">
        <div className="howto-head">
          <h2 id="howto-title">How to play</h2>
          <button className="btn ghost" style={{ width: 'auto' }} onClick={onClose} aria-label="Close how to play">
            Close
          </button>
        </div>
        <p className="note">A 3×3 mines game on the CKB testnet. The CKB you play with is free and has no value.</p>

        <h3>1. Get a wallet and testnet CKB</h3>
        <ol>
          <li>
            Press <b>Connect wallet</b>. JoyID works in the browser with a passkey, nothing to install.
          </li>
          <li>
            Open the wallet menu (top right), press <b>Copy address</b> and paste it into the{' '}
            <a href={FAUCET} target="_blank" rel="noreferrer">
              testnet faucet
            </a>
            .
          </li>
          <li>A 150 CKB session needs about 212 CKB in the wallet.</li>
        </ol>

        <h3>2. Open a session</h3>
        <ul>
          <li>
            Pick a <b>deposit</b> (100–2000 CKB) and a <b>max bet</b> (up to 5 CKB per round).
          </li>
          <li>
            Press <b>Open session</b> and sign once. The deposit lands in about 30–60 s.
          </li>
        </ul>

        <h3>3. Play rounds</h3>
        <ul>
          <li>Choose a difficulty: Easy (2 mines), Medium (3), Hard (4), and a stake.</li>
          <li>
            Open tiles one by one; every safe tile raises the multiplier. <b>Bank</b> whenever you like, or hit a mine and lose the stake.
          </li>
          <li>Rounds are instant, with no wallet popup. The operator keeps 5% of your profit on a win.</li>
          <li>After each round your browser checks the layout was fixed in advance and the payout follows the rules.</li>
        </ul>

        <h3>4. Withdraw</h3>
        <ul>
          <li>
            Press <b>Withdraw</b> between rounds. Your balance lands in your wallet in the next block, usually 30–60 s.
          </li>
          <li>Stop playing and the operator closes the session for you after 15 minutes and pays your balance.</li>
          <li>
            If the operator stops answering, use <b>Close alone</b> to collect on chain yourself.
          </li>
        </ul>

        <h3>Good to know</h3>
        <ul>
          <li>Your session lives in this browser: resume it from the same browser, or download a backup.</li>
          <li>
            Set a <b>Leaderboard name</b> from the session panel.
          </li>
          <li>
            Bug or something confusing? Tell me in{' '}
            <a href="#feedback" onClick={onClose}>
              Feedback
            </a>
            .
          </li>
        </ul>
      </div>
    </dialog>
  );
}
