'use client';

// Deterministic Printable SVG QR-Style Bench Sticker Matrix
export default function QrMatrixSvg({ seed = 'lab-note', size = 144 }) {
  const N = 21;
  const cells = [];

  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  function isFinder(r, c) {
    const inTL = r < 7 && c < 7;
    const inTR = r < 7 && c >= N - 7;
    const inBL = r >= N - 7 && c < 7;
    if (!inTL && !inTR && !inBL) return null;
    const lr = inBL ? r - (N - 7) : r;
    const lc = inTR ? c - (N - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const f = isFinder(r, c);
      if (f !== null) {
        if (f) cells.push([r, c]);
        continue;
      }
      if ((r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8)) continue;
      h ^= (r * 31 + c * 17) & 0xff;
      h = Math.imul(h, 16777619);
      if ((h >>> 3) & 1) cells.push([r, c]);
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${N + 4} ${N + 4}`}
      role="img"
      aria-label={`Printable bench QR sticker for ${seed}`}
      style={{ background: '#fff', borderRadius: 10, border: '1px solid var(--border)', display: 'block' }}
    >
      <rect width={N + 4} height={N + 4} fill="#fff" />
      {cells.map(([r, c]) => (
        <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" fill="#111827" />
      ))}
    </svg>
  );
}
