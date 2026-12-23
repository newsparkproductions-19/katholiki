// Disguise passcode, exactly as KATHOLIKI 0.1.0 stores it (see MECHANICS.md §6):
//   Ld/j1;->onClick  — set: trim + lower-case, 4..64 chars (digits only for the calculator),
//                      16 random salt bytes, PBKDF2WithHmacSHA1, 20000 rounds, 256-bit key,
//                      saved as "20000:<salt hex>:<hash hex>" under "passcodeHash".
//   La/b;->k0        — check: split on ":", parse rounds, hex-decode salt and hash (La/b;->j0),
//                      derive with the same rounds and compare.
//   La/b;->k         — the PBKDF2 call itself (key length 0x100 bits).

const ROUNDS = 20000;

const toHex = (b: Uint8Array) => Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
function fromHex(s: string): Uint8Array | null {
  if (s.length % 2) return null;
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) {
    const v = parseInt(s.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(v)) return null;
    out[i] = v;
  }
  return out;
}

export const normalise = (p: string) => p.trim().toLowerCase();

/** Ld/j1;->onClick @0068..0088 — returns an error message, or '' when the passcode is acceptable. */
export function checkNewPasscode(p: string, digitsOnly: boolean): string {
  const n = normalise(p);
  if (n.length < 4 || n.length > 64 || (digitsOnly && !/^\d+$/.test(n))) return digitsOnly ? 'Use at least 4 digits.' : 'Use at least 4 characters.';
  return '';
}

async function derive(pass: string, salt: Uint8Array, rounds: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-1', salt: salt as BufferSource, iterations: rounds }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPasscode(p: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(normalise(p), salt, ROUNDS);
  return `${ROUNDS}:${toHex(salt)}:${toHex(hash)}`;
}

export async function verifyPasscode(p: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 3) return false;
  const rounds = parseInt(parts[0], 10);
  const salt = fromHex(parts[1]);
  const want = fromHex(parts[2]);
  if (!rounds || !salt || !want) return false;
  const got = await derive(normalise(p), salt, rounds);
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}
