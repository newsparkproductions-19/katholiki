import { useState } from 'preact/hooks';
import { useSettings, useStored } from '../store';
import { verifyPasscode } from '../passcode';

export function Disguise({ onUnlock }: { onUnlock: () => void }) {
  const s = useSettings();
  return s.disguise === 'notepad' ? <Notepad onUnlock={onUnlock} /> : <Calculator onUnlock={onUnlock} />;
}

function Calculator({ onUnlock }: { onUnlock: () => void }) {
  const s = useSettings();
  const [expr, setExpr] = useState('');
  const [out, setOut] = useState('0');
  const press = async (k: string) => {
    if (k === 'C') { setExpr(''); setOut('0'); return; }
    if (k === '⌫') { setExpr(expr.slice(0, -1)); return; }
    if (k === '=') {
      if (/^\d{4,}$/.test(expr)) {
        if (s.disguise === 'calculator' && s.passcodeHash && (await verifyPasscode(expr, s.passcodeHash))) return onUnlock();
        if (s.disguise === 'none' && expr === s.calculatorPin) return onUnlock();
      }
      try {
        const js = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        if (!/^[\d+\-*/.() %]+$/.test(js)) throw 0;
        if (/\/0(?!\.)/.test(js)) { setOut("Can't divide by 0"); return; }
        // eslint-disable-next-line no-new-func
        const v = Function(`"use strict";return (${js.replace(/%/g, '/100')})`)();
        setOut(String(Math.round(v * 1e9) / 1e9));
        setExpr(String(Math.round(v * 1e9) / 1e9));
      } catch {
        setOut('Error');
      }
      return;
    }
    setExpr(expr + k);
  };
  const keys = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '%', '0', '.', '='];
  return (
    <div class="calc">
      <div class="calc-screen">
        <div class="calc-expr">{expr || ' '}</div>
        <div class="calc-out">{out}</div>
      </div>
      <div class="calc-keys">
        {keys.map((k) => (
          <button class={'calc-key' + (/[÷×−+=]/.test(k) ? ' op' : '') + (k === 'C' ? ' clear' : '')} onClick={() => press(k)}>{k}</button>
        ))}
        <button class="calc-key wide" onClick={() => press('⌫')}>⌫</button>
      </div>
    </div>
  );
}

function Notepad({ onUnlock }: { onUnlock: () => void }) {
  const s = useSettings();
  const [notes, setNotes] = useStored<{ id: string; text: string }[]>('disguiseNotes', []);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null);
  const search = async (e: Event) => {
    e.preventDefault();
    if (q.trim().length >= 4 && s.passcodeHash && (await verifyPasscode(q, s.passcodeHash))) onUnlock();
  };
  if (edit)
    return (
      <div class="notepad">
        <div class="np-bar"><button class="btn-text" onClick={() => { const rest = notes.filter((n) => n.id !== edit.id); setNotes(edit.text.trim() ? [{ ...edit }, ...rest] : rest); setEdit(null); }}>‹ Back</button></div>
        <textarea class="np-edit" autoFocus value={edit.text} onInput={(e) => setEdit({ ...edit, text: (e.target as HTMLTextAreaElement).value })} />
      </div>
    );
  const shown = notes.filter((n) => n.text.toLowerCase().includes(q.toLowerCase()));
  return (
    <div class="notepad">
      <div class="np-bar"><b>Notes</b></div>
      <form class="search-row" onSubmit={search}>
        <input type="search" placeholder="Search notes" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <button class="btn" type="submit">Search</button>
      </form>
      {shown.length === 0 && <p class="muted">{notes.length ? 'No matching notes.' : 'No notes yet. Tap + to write one.'}</p>}
      {shown.map((n) => (
        <button class="np-note" onClick={() => setEdit(n)}>{n.text.split('\n')[0].slice(0, 80) || 'Untitled'}</button>
      ))}
      <button class="np-fab" aria-label="New note" onClick={() => setEdit({ id: 'n' + Date.now(), text: '' })}>+</button>
    </div>
  );
}
