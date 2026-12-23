// The paper arrow of the aiming stick: folded chevrons that wander towards the goal. Bright when the shot will hit something.
/** `a` = screen angle, from `r0` to `r1` px in front of the figure. */
export function drawAim(g: CanvasRenderingContext2D, x: number, y: number, a: number, r0: number, r1: number, ready: boolean, t: number): void {
  const n = 5, step = (r1 - r0) / n, w = step * 0.62; g.save(); g.translate(x, y); g.rotate(a);
  for (let i = 0; i < n; i++) {
    const q = r0 + step * (i + ((t * 1.1) % 1)), k = (q - r0) / (r1 - r0), al = Math.min(1, k * 5) * Math.min(1, (1 - k) * 4) * (ready ? 1 : 0.5); if (al <= 0.02) continue;
    const s = w * (0.75 + k * 0.45); g.globalAlpha = al; g.lineJoin = 'round'; g.strokeStyle = 'rgba(74,52,48,.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(q - s * 0.55, -s); g.lineTo(q + s * 0.55, 0); g.lineTo(q - s * 0.55, s); g.lineTo(q - s * 0.05, 0); g.closePath(); g.stroke();
    g.fillStyle = ready ? '#FFD95E' : '#FFF6E6'; g.beginPath(); g.moveTo(q - s * 0.55, -s); g.lineTo(q + s * 0.55, 0); g.lineTo(q - s * 0.05, 0); g.closePath(); g.fill();
    g.fillStyle = ready ? '#F0B534' : '#E6D3B4'; g.beginPath(); g.moveTo(q - s * 0.55, s); g.lineTo(q + s * 0.55, 0); g.lineTo(q - s * 0.05, 0); g.closePath(); g.fill();
  }
  g.restore();
}
