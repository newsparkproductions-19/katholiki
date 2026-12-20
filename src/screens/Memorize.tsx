import { useMemo, useState } from 'preact/hooks';
import { useSettings, useStored } from '../store';
import { toast } from '../ui';

/** Memorize a verse: type the first letter (or whole word) of each word, or rebuild it from scrambled words. */
export function Memorize({ text, reference, vkey, onDone }: { text: string; reference: string; vkey: string; onDone: () => void }) {
  const s = useSettings();
  const [memorized, setMemorized] = useStored<string[]>('memorized', []);
  const words = useMemo(() => {
    const w = text.split(/\s+/).filter(Boolean);
    return s.memorizeIncludeRef ? [...w, reference] : w;
  }, [text, reference, s.memorizeIncludeRef]);
  const [mode, setMode] = useState<'type' | 'scramble'>('type');
  const [pos, setPos] = useState(0);
  const [input, setInput] = useState('');
  const [errors, setErrors] = useState<number[]>(() => words.map(() => 0));
  const [used, setUsed] = useState<number[]>([]);
  const shuffled = useMemo(() => words.map((w, i) => ({ w, i })).sort(() => Math.random() - 0.5), [words, mode]);
  const done = pos >= words.length;

  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const finish = () => {
    if (s.autoMarkMemorized && !memorized.includes(vkey)) setMemorized([...memorized, vkey]);
    toast('Well done!');
  };
  const advance = () => {
    const n = pos + 1;
    setPos(n);
    setInput('');
    if (n >= words.length) finish();
  };
  const miss = (i: number) => setErrors((e) => e.map((x, j) => (j === i ? x + 1 : x)));

  const onType = (val: string) => {
    if (done) return;
    const target = norm(words[pos]);
    if (!s.memorizeFullWords) {
      const ch = norm(val.slice(-1));
      if (!ch) return;
      if (ch === target[0]) advance();
      else miss(pos);
      setInput('');
    } else {
      setInput(val);
      if (val.endsWith(' ')) {
        if (norm(val) === target) advance();
        else {
          miss(pos);
          setInput('');
        }
      }
    }
  };

  const heat = (i: number) => (s.memorizeHeatmap && errors[i] ? { color: `hsl(0, 70%, ${Math.max(30, 60 - errors[i] * 10)}%)` } : {});

  return (
    <div class="memorize">
      <div class="seg">
        <button class={mode === 'type' ? 'on' : ''} onClick={() => { setMode('type'); setPos(0); setUsed([]); }}>Type</button>
        <button class={mode === 'scramble' ? 'on' : ''} onClick={() => { setMode('scramble'); setPos(0); setUsed([]); }}>Word scramble</button>
      </div>
      <p class="mem-text">
        {words.map((w, i) => (
          <span class={'mw ' + (i < pos ? 'shown' : 'hidden-' + s.memorizeVisibility)} style={heat(i)}>{w} </span>
        ))}
      </p>
      {!done && mode === 'type' && (
        <input
          class="mem-input"
          autoFocus
          value={input}
          placeholder={s.memorizeFullWords ? 'Type each word, then a space' : 'Type the first letter of each word'}
          onInput={(e) => onType((e.target as HTMLInputElement).value)}
        />
      )}
      {!done && mode === 'scramble' && (
        <div class="chips">
          {shuffled.map(({ w, i }) =>
            s.memorizeHideUsed && used.includes(i) ? null : (
              <button
                class={'chip' + (used.includes(i) ? ' used' : '')}
                disabled={used.includes(i)}
                onClick={() => {
                  if (norm(w) === norm(words[pos])) {
                    setUsed([...used, i]);
                    advance();
                  } else miss(pos);
                }}
              >
                {w}
              </button>
            )
          )}
        </div>
      )}
      {done && (
        <div>
          <p><b>Finished.</b> {memorized.includes(vkey) ? 'Marked as memorized.' : ''}</p>
          <button class="btn" onClick={() => { setPos(0); setUsed([]); setErrors(words.map(() => 0)); }}>Again</button>{' '}
          <button class="btn-outline" onClick={onDone}>Close</button>
          {!s.autoMarkMemorized && !memorized.includes(vkey) && <button class="btn-text" onClick={() => setMemorized([...memorized, vkey])}>Mark as memorized</button>}
        </div>
      )}
    </div>
  );
}
