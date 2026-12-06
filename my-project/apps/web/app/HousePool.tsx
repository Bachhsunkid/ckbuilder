import { Paper } from './Board';

/** Placeholder for the shared house pool: not built yet, only the idea. */
export function HousePool() {
  return (
    <Paper title="House pool · coming soon" sub="Today one operator wallet backs every table. The plan is to let anyone back the house with their own CKB.">
      <div className="pool-soon">
        <p>
          <b>The idea</b>
        </p>
        <ol>
          <li>You deposit CKB into a shared pool cell and get pool shares in return.</li>
          <li>Every session's house deposit comes from the pool, so more CKB in the pool means more tables and higher bet limits.</li>
          <li>When players lose, the pool grows; when they win, it shrinks. Your shares rise and fall with it, in proportion to what you put in.</li>
          <li>You can withdraw your shares at any time, minus whatever is locked in live sessions; that part comes back as those sessions close.</li>
        </ol>
        <p className="note">
          Backing the house is a risk, not a yield: a lucky streak of players can leave the pool smaller than you found it. Testnet only, tokens have no value.
        </p>
        <p className="note">
          Want this, or have thoughts on how it should work? Say so in <a href="#feedback">Feedback</a>.
        </p>
      </div>
    </Paper>
  );
}
