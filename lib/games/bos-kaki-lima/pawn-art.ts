import type { BosPawnId } from '../types';

const bosPawnArtCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 96;

function normalizeHex(hex: string | undefined, fallback = '#F59E0B'): string {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
}

function adjustHex(hex: string, delta: number): string {
  const safe = normalizeHex(hex);
  const r = Math.max(0, Math.min(255, parseInt(safe.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(safe.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(safe.slice(5, 7), 16) + delta));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function fillStroke(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  stroke = '#090D16',
  lineWidth = 4.5,
) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawCheeryFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  skin = '#FCD9B6',
  browOffset = 0,
) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  fillStroke(ctx, skin, '#090D16', 4);

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.5, cy + r * 0.18, r * 0.16, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.5, cy + r * 0.18, r * 0.16, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(cx - r * 0.34, cy - r * 0.08 + browOffset, r * 0.13, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.34, cy - r * 0.08 + browOffset, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  // Sparkle dot in eyes
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx - r * 0.37, cy - r * 0.12 + browOffset, r * 0.05, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.31, cy - r * 0.12 + browOffset, r * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Happy open smile
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.15, r * 0.34, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.closePath();
  fillStroke(ctx, '#991B1B', '#090D16', 2.8);
}

function drawAbangBakso(
  ctx: CanvasRenderingContext2D,
  accent: string,
  accentDark: string,
  accentLight: string,
) {
  // Raised ladle (centong) in right hand
  ctx.save();
  ctx.translate(182, 118);
  ctx.rotate(0.28);
  ctx.beginPath();
  ctx.roundRect(-4, -36, 8, 92, 4);
  fillStroke(ctx, '#CBD5E1', '#090D16', 3.5);
  ctx.beginPath();
  ctx.ellipse(0, -40, 14, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#E2E8F0', '#090D16', 3.5);
  ctx.restore();

  // Torso shirt & apron
  const bodyGrad = ctx.createLinearGradient(74, 134, 182, 222);
  bodyGrad.addColorStop(0, accentLight);
  bodyGrad.addColorStop(0.5, accent);
  bodyGrad.addColorStop(1, accentDark);
  ctx.beginPath();
  ctx.moveTo(64, 214);
  ctx.quadraticCurveTo(72, 140, 124, 136);
  ctx.quadraticCurveTo(176, 140, 184, 214);
  ctx.closePath();
  fillStroke(ctx, bodyGrad);

  // White street-vendor apron front
  ctx.beginPath();
  ctx.roundRect(92, 148, 64, 66, 10);
  fillStroke(ctx, '#F8FAFC', '#090D16', 3.5);

  // Head & headband
  drawCheeryFace(ctx, 124, 102, 34);
  ctx.beginPath();
  ctx.roundRect(88, 68, 72, 16, 7);
  fillStroke(ctx, accent);
  // Headband knot
  ctx.beginPath();
  ctx.ellipse(164, 72, 10, 5, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, accentLight, '#090D16', 3);

  // Steaming bakso bowl held up front-left
  ctx.beginPath();
  ctx.moveTo(52, 166);
  ctx.lineTo(124, 166);
  ctx.quadraticCurveTo(116, 204, 88, 204);
  ctx.quadraticCurveTo(60, 204, 52, 166);
  ctx.closePath();
  fillStroke(ctx, '#E2E8F0', '#090D16', 4);
  // Blue bowl stripe
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(62, 174, 52, 6);

  // Meatballs inside bowl
  for (const [bx, by] of [
    [74, 163],
    [88, 160],
    [102, 163],
  ] as const) {
    ctx.beginPath();
    ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
    fillStroke(ctx, '#A16207', '#090D16', 3);
  }
}

function drawBosKopi(
  ctx: CanvasRenderingContext2D,
  accent: string,
  accentDark: string,
  accentLight: string,
) {
  // Espresso backpack / thermos bottle behind left shoulder
  ctx.beginPath();
  ctx.roundRect(60, 108, 26, 54, 8);
  fillStroke(ctx, '#94A3B8', '#090D16', 3.5);
  ctx.beginPath();
  ctx.roundRect(66, 98, 14, 12, 3);
  fillStroke(ctx, '#F59E0B', '#090D16', 3);

  // Jacket torso
  const jacketGrad = ctx.createLinearGradient(72, 134, 180, 222);
  jacketGrad.addColorStop(0, '#334155');
  jacketGrad.addColorStop(1, '#0F172A');
  ctx.beginPath();
  ctx.moveTo(64, 214);
  ctx.quadraticCurveTo(72, 138, 128, 134);
  ctx.quadraticCurveTo(184, 138, 192, 214);
  ctx.closePath();
  fillStroke(ctx, jacketGrad);

  // Barista scarf / strap in accent
  const strapGrad = ctx.createLinearGradient(88, 136, 168, 208);
  strapGrad.addColorStop(0, accentLight);
  strapGrad.addColorStop(0.5, accent);
  strapGrad.addColorStop(1, accentDark);
  ctx.beginPath();
  ctx.moveTo(94, 142);
  ctx.lineTo(118, 138);
  ctx.lineTo(166, 214);
  ctx.lineTo(140, 214);
  ctx.closePath();
  fillStroke(ctx, strapGrad, '#090D16', 3.5);

  // Head + round glasses + barista beret
  drawCheeryFace(ctx, 128, 102, 33);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(116, 99, 9, 0, Math.PI * 2);
  ctx.moveTo(125, 99);
  ctx.lineTo(131, 99);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(140, 99, 9, 0, Math.PI * 2);
  ctx.stroke();

  // Beret cap
  ctx.beginPath();
  ctx.ellipse(126, 72, 42, 16, -0.12, 0, Math.PI * 2);
  fillStroke(ctx, accent);
  ctx.beginPath();
  ctx.roundRect(120, 52, 10, 10, 4);
  fillStroke(ctx, accentDark, '#090D16', 3);

  // Giant iced coffee cup with straw in right hand
  ctx.beginPath();
  ctx.moveTo(156, 152);
  ctx.lineTo(196, 152);
  ctx.lineTo(189, 208);
  ctx.lineTo(163, 208);
  ctx.closePath();
  fillStroke(ctx, '#D97706', '#090D16', 3.5);
  // Lid & straw
  ctx.beginPath();
  ctx.ellipse(176, 152, 22, 6, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#F8FAFC', '#090D16', 3);
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(178, 150);
  ctx.lineTo(186, 124);
  ctx.stroke();
}

function drawIbuPadang(
  ctx: CanvasRenderingContext2D,
  accent: string,
  accentDark: string,
  accentLight: string,
) {
  // Dress/kebaya torso
  const dressGrad = ctx.createLinearGradient(70, 134, 186, 220);
  dressGrad.addColorStop(0, accentLight);
  dressGrad.addColorStop(0.55, accent);
  dressGrad.addColorStop(1, accentDark);
  ctx.beginPath();
  ctx.moveTo(64, 214);
  ctx.quadraticCurveTo(72, 138, 128, 134);
  ctx.quadraticCurveTo(184, 138, 192, 214);
  ctx.closePath();
  fillStroke(ctx, dressGrad);

  // Gold embroidered kerudung / headwrap
  ctx.beginPath();
  ctx.arc(128, 100, 40, Math.PI * 0.85, Math.PI * 2.15);
  ctx.closePath();
  fillStroke(ctx, '#F59E0B');

  drawCheeryFace(ctx, 128, 102, 31);

  // Gold selendang wrap over hair edge
  ctx.beginPath();
  ctx.arc(128, 86, 33, Math.PI * 1.1, Math.PI * 1.9);
  ctx.lineWidth = 8;
  ctx.strokeStyle = accentDark;
  ctx.stroke();

  // Iconic stacked Nasi Padang plates balanced on left hand
  const plates = [
    [68, 180],
    [76, 158],
    [84, 136],
  ] as const;
  for (const [px, py] of plates) {
    ctx.beginPath();
    ctx.ellipse(px, py, 24, 9, -0.06, 0, Math.PI * 2);
    fillStroke(ctx, '#F8FAFC', '#090D16', 3.5);
    // Curry/rendang scoop
    ctx.beginPath();
    ctx.arc(px - 2, py - 4, 8, Math.PI, Math.PI * 2);
    fillStroke(ctx, '#B45309', '#090D16', 2.5);
  }
}

function drawJuraganMartabak(
  ctx: CanvasRenderingContext2D,
  accent: string,
  accentDark: string,
  accentLight: string,
) {
  // Spatula raised on left
  ctx.save();
  ctx.translate(64, 126);
  ctx.rotate(-0.32);
  ctx.beginPath();
  ctx.roundRect(-4, -18, 8, 76, 4);
  fillStroke(ctx, '#92400E', '#090D16', 3);
  ctx.beginPath();
  ctx.roundRect(-14, -46, 28, 30, 5);
  fillStroke(ctx, '#CBD5E1', '#090D16', 3.5);
  ctx.restore();

  // Chef jacket + accent kerchief
  ctx.beginPath();
  ctx.moveTo(64, 214);
  ctx.quadraticCurveTo(72, 138, 128, 134);
  ctx.quadraticCurveTo(184, 138, 192, 214);
  ctx.closePath();
  fillStroke(ctx, '#F1F5F9');

  const tieGrad = ctx.createLinearGradient(104, 134, 152, 176);
  tieGrad.addColorStop(0, accentLight);
  tieGrad.addColorStop(0.5, accent);
  tieGrad.addColorStop(1, accentDark);
  ctx.beginPath();
  ctx.moveTo(106, 138);
  ctx.lineTo(150, 138);
  ctx.lineTo(128, 174);
  ctx.closePath();
  fillStroke(ctx, tieGrad, '#090D16', 3.5);

  drawCheeryFace(ctx, 128, 104, 33);

  // Tall puffy chef toque hat
  ctx.beginPath();
  ctx.arc(110, 48, 18, 0, Math.PI * 2);
  ctx.arc(128, 42, 21, 0, Math.PI * 2);
  ctx.arc(146, 48, 18, 0, Math.PI * 2);
  fillStroke(ctx, '#FFFFFF', '#090D16', 4);
  ctx.beginPath();
  ctx.roundRect(92, 58, 72, 20, 6);
  fillStroke(ctx, accent);

  // Golden Martabak Manis pan on right
  ctx.beginPath();
  ctx.ellipse(174, 186, 30, 16, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#1E293B', '#090D16', 4);
  ctx.beginPath();
  ctx.ellipse(174, 183, 22, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#FBBF24', '#090D16', 3);
  // Chocolate sprinkles (meises)
  ctx.fillStyle = '#451A03';
  ctx.fillRect(164, 180, 6, 3);
  ctx.fillRect(175, 184, 6, 3);
  ctx.fillRect(179, 178, 5, 3);
}

function drawMbakJamu(
  ctx: CanvasRenderingContext2D,
  accent: string,
  accentDark: string,
  accentLight: string,
) {
  // Kebaya & traditional selendang sash
  const kebayaGrad = ctx.createLinearGradient(74, 136, 182, 220);
  kebayaGrad.addColorStop(0, accentLight);
  kebayaGrad.addColorStop(0.55, accent);
  kebayaGrad.addColorStop(1, accentDark);
  ctx.beginPath();
  ctx.moveTo(64, 214);
  ctx.quadraticCurveTo(72, 138, 128, 134);
  ctx.quadraticCurveTo(184, 138, 192, 214);
  ctx.closePath();
  fillStroke(ctx, kebayaGrad);

  // Gold batik wrap sash
  ctx.beginPath();
  ctx.moveTo(80, 150);
  ctx.lineTo(106, 140);
  ctx.lineTo(176, 214);
  ctx.lineTo(148, 214);
  ctx.closePath();
  fillStroke(ctx, '#FBBF24', '#090D16', 3.5);

  // Traditional hair bun (konde)
  ctx.beginPath();
  ctx.arc(162, 74, 16, 0, Math.PI * 2);
  fillStroke(ctx, '#1E293B');
  ctx.beginPath();
  ctx.arc(126, 86, 36, Math.PI, Math.PI * 2);
  fillStroke(ctx, '#1E293B');

  drawCheeryFace(ctx, 126, 102, 32);

  // Woven Bakul Jamu basket + colorful bottles on right side
  ctx.beginPath();
  ctx.roundRect(150, 146, 46, 56, 10);
  fillStroke(ctx, '#B45309', '#090D16', 4);
  // Glass jamu bottles poking out
  for (const [bx, col] of [
    [164, '#F59E0B'],
    [182, '#10B981'],
  ] as const) {
    ctx.beginPath();
    ctx.roundRect(bx - 6, 122, 12, 28, 4);
    fillStroke(ctx, col, '#090D16', 3);
  }
}

function drawBangSate(
  ctx: CanvasRenderingContext2D,
  accent: string,
  accentDark: string,
  accentLight: string,
) {
  // Iconic red-white striped Madura inner shirt + vest in accent
  ctx.beginPath();
  ctx.moveTo(64, 214);
  ctx.quadraticCurveTo(72, 138, 128, 134);
  ctx.quadraticCurveTo(184, 138, 192, 214);
  ctx.closePath();
  fillStroke(ctx, '#FFFFFF');

  // Red stripes
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(88, 148, 80, 12);
  ctx.fillRect(80, 174, 96, 12);
  ctx.fillRect(72, 198, 112, 12);

  // Open vest in accent color
  const vestGrad = ctx.createLinearGradient(74, 136, 184, 214);
  vestGrad.addColorStop(0, accentLight);
  vestGrad.addColorStop(0.5, accent);
  vestGrad.addColorStop(1, accentDark);
  ctx.beginPath();
  ctx.moveTo(68, 214);
  ctx.lineTo(84, 140);
  ctx.lineTo(108, 138);
  ctx.lineTo(98, 214);
  ctx.closePath();
  fillStroke(ctx, vestGrad, '#090D16', 3.5);
  ctx.beginPath();
  ctx.moveTo(188, 214);
  ctx.lineTo(172, 140);
  ctx.lineTo(148, 138);
  ctx.lineTo(158, 214);
  ctx.closePath();
  fillStroke(ctx, vestGrad, '#090D16', 3.5);

  drawCheeryFace(ctx, 128, 102, 33);

  // Bandana headband + cheerful mustache
  ctx.beginPath();
  ctx.roundRect(92, 66, 72, 18, 8);
  fillStroke(ctx, accent);
  ctx.beginPath();
  ctx.ellipse(128, 112, 16, 5, 0, Math.PI, Math.PI * 2);
  fillStroke(ctx, '#1E293B', '#090D16', 2.5);

  // Bamboo fan (kipas sate) in left hand
  ctx.save();
  ctx.translate(68, 164);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.roundRect(-22, -24, 44, 38, 6);
  fillStroke(ctx, '#D97706', '#090D16', 3.5);
  ctx.beginPath();
  ctx.roundRect(-4, 12, 8, 28, 3);
  fillStroke(ctx, '#78350F', '#090D16', 3);
  ctx.restore();

  // Skewered satay sticks on right
  ctx.save();
  ctx.translate(184, 152);
  ctx.rotate(0.24);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 42);
  ctx.lineTo(0, -34);
  ctx.stroke();
  for (const sy of [-24, -10, 4]) {
    ctx.beginPath();
    ctx.roundRect(-9, sy - 6, 18, 11, 4);
    fillStroke(ctx, '#92400E', '#090D16', 2.5);
  }
  ctx.restore();
}

export function getBosPawnArtworkUrl(
  pawnId: BosPawnId,
  avatarColor: string,
): string {
  const safeColor = normalizeHex(avatarColor);
  const key = `${pawnId}:${safeColor}`;
  const cached = bosPawnArtCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Subtle ambient warm halo behind character standee
  const bgHalo = ctx.createRadialGradient(128, 134, 16, 128, 134, 104);
  bgHalo.addColorStop(0, `${safeColor}44`);
  bgHalo.addColorStop(0.6, '#FBBF2418');
  bgHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bgHalo;
  ctx.fillRect(0, 0, 256, 256);

  const accentDark = adjustHex(safeColor, -48);
  const accentLight = adjustHex(safeColor, 48);

  switch (pawnId) {
    case 'bakso':
      drawAbangBakso(ctx, safeColor, accentDark, accentLight);
      break;
    case 'kopi':
      drawBosKopi(ctx, safeColor, accentDark, accentLight);
      break;
    case 'padang':
      drawIbuPadang(ctx, safeColor, accentDark, accentLight);
      break;
    case 'martabak':
      drawJuraganMartabak(ctx, safeColor, accentDark, accentLight);
      break;
    case 'jamu':
      drawMbakJamu(ctx, safeColor, accentDark, accentLight);
      break;
    case 'sate':
    default:
      drawBangSate(ctx, safeColor, accentDark, accentLight);
      break;
  }

  const dataUrl = canvas.toDataURL('image/png');
  if (bosPawnArtCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = bosPawnArtCache.keys().next().value;
    if (firstKey) bosPawnArtCache.delete(firstKey);
  }
  bosPawnArtCache.set(key, dataUrl);
  return dataUrl;
}
