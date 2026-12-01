// Pixel token: two halves with a red seam (same drawing as the Jira card).
const SEAM = [4, 3, 4, 5, 4, 3, 4, 5, 4];
const CORNERS = new Set(['0,0', '8,0', '0,8', '8,8']);

export function Token({ size = 220 }: { size?: number }) {
  const l: string[] = [];
  const r: string[] = [];
  const s: string[] = [];
  SEAM.forEach((sx, y) => {
    for (let x = 0; x < 9; x++) {
      if (CORNERS.has(`${x},${y}`)) continue;
      const cell = `M${x} ${y}h1v1h-1z`;
      (x < sx ? l : x > sx ? r : s).push(cell);
    }
  });
  return (
    <svg className="token" viewBox="-1 0 11 9" width={size} height={(size * 9) / 11} shapeRendering="crispEdges" role="img" aria-label="Tessra token: two halves with a red seam">
      <path className="l" d={l.join('')} fill="#0E1238" />
      <path d={s.join('')} fill="#E0442E" />
      <path className="r" d={r.join('')} fill="#0E1238" />
    </svg>
  );
}
