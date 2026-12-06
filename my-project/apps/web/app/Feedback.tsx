'use client';
import { useState } from 'react';
import { Paper } from './Board';
import { API } from './lib';

/** Playtest feedback: plain text to the operator, no account needed. */
export function Feedback({ address }: { address?: string }) {
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string>();
  const ok = message.trim().length >= 5;

  const send = async () => {
    setState('sending');
    setError(undefined);
    try {
      const r = await fetch(`${API}/api/feedback`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message, contact: contact || undefined, address, page: 'feedback' }),
      });
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `server answered ${r.status}`);
      setState('sent');
      setMessage('');
    } catch (e) {
      setError(String((e as Error).message ?? e));
      setState('idle');
    }
  };

  return (
    <Paper title="Feedback" sub="Something confusing, broken or fun? Tell me. Bugs, ideas and first impressions all help.">
      {state === 'sent' ? (
        <>
          <p className="note" role="status">
            Thanks, it reached me.
          </p>
          <button className="btn ghost" style={{ width: 'auto', alignSelf: 'flex-start' }} onClick={() => setState('idle')}>
            Send more
          </button>
        </>
      ) : (
        <form
          className="feedback-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) void send();
          }}
        >
          <label htmlFor="fb-message">What happened, or what would you change?</label>
          <textarea id="fb-message" rows={6} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} disabled={state === 'sending'} />
          <label htmlFor="fb-contact">
            How can I reply? <span className="note">(optional: Telegram, Discord or email)</span>
          </label>
          <input id="fb-contact" maxLength={200} value={contact} onChange={(e) => setContact(e.target.value)} disabled={state === 'sending'} />
          {address && <p className="note">Your connected address is attached, so I can look up your sessions.</p>}
          {error && <p className="err">Not sent: {error}</p>}
          <button className="btn" type="submit" disabled={!ok || state === 'sending'}>
            {state === 'sending' ? 'Sending…' : 'Send feedback'}
          </button>
        </form>
      )}
    </Paper>
  );
}
