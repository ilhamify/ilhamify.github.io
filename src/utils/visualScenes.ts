import { VisualSceneId } from '../types/studio';

const STAR_SEEDS = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 67 + 13) % 97) / 100 + 0.015,
  y: ((i * 43 + 7) % 58) / 100 + 0.03,
  r: 0.9 + (i % 3) * 0.65,
  phase: (i * 1.37) % (Math.PI * 2),
  cycles: (i % 2) + 1,
}));

const RAIN_SEEDS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 59 + 11) % 100) / 100,
  y: ((i * 83 + 29) % 100) / 100,
  len: 0.045 + (i % 4) * 0.018,
  speed: (i % 2) + 1,
  alpha: 0.08 + (i % 3) * 0.05,
}));

const BOKEH_SEEDS = Array.from({ length: 12 }, (_, i) => ({
  x: ((i * 71 + 19) % 92) / 100 + 0.04,
  y: ((i * 47 + 23) % 86) / 100 + 0.07,
  r: 0.025 + (i % 4) * 0.016,
  phase: (i * 0.95) % (Math.PI * 2),
}));

function drawSoftCloudPuff(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  colorTop: string,
  colorBottom: string,
  opacity: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  const grad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  grad.addColorStop(0, colorTop);
  grad.addColorStop(1, colorBottom);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.ellipse(cx - rx * 0.42, cy + ry * 0.14, rx * 0.56, ry * 0.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + rx * 0.4, cy + ry * 0.16, rx * 0.52, ry * 0.46, 0, 0, Math.PI * 2);
  ctx.ellipse(cx - rx * 0.12, cy - ry * 0.28, rx * 0.48, ry * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTwinklingStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  p: number,
  color: string,
  maxAlpha = 0.72,
  maxYRatio = 0.62
) {
  const minDim = Math.min(width, height);
  ctx.save();
  ctx.fillStyle = color;
  for (const s of STAR_SEEDS) {
    if (s.y > maxYRatio) continue;
    const pulse = 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(p * Math.PI * 2 * s.cycles + s.phase));
    ctx.globalAlpha = maxAlpha * pulse;
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, Math.max(0.7, s.r * (minDim / 680)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  moonColor: string,
  glowColor: string,
  cutoutColor: string
) {
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 4.2);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 4.2, 0, Math.PI * 2);
  ctx.fill();

  // সূক্ষ্ম ক্রিসেন্ট তৈরি (গোল চাঁদের অংশ কেটে নেওয়া)
  const off = document.createElement('canvas');
  const box = Math.max(8, Math.ceil(radius * 3));
  off.width = box;
  off.height = box;
  const octx = off.getContext('2d');
  if (octx) {
    const ocx = box / 2;
    const ocy = box / 2;
    octx.fillStyle = moonColor;
    octx.beginPath();
    octx.arc(ocx, ocy, radius, 0, Math.PI * 2);
    octx.fill();

    octx.globalCompositeOperation = 'destination-out';
    octx.beginPath();
    octx.arc(ocx + radius * 0.42, ocy - radius * 0.22, radius * 0.86, 0, Math.PI * 2);
    octx.fill();

    ctx.drawImage(off, cx - box / 2, cy - box / 2);
  } else {
    ctx.fillStyle = cutoutColor;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawIslamicPointedArchPath(
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  topY: number,
  springY: number,
  bottomY: number
) {
  const midX = (left + right) / 2;
  const span = right - left;
  ctx.beginPath();
  ctx.moveTo(left, bottomY);
  ctx.lineTo(left, springY);
  ctx.bezierCurveTo(
    left,
    springY - (springY - topY) * 0.56,
    midX - span * 0.16,
    topY + (springY - topY) * 0.18,
    midX,
    topY
  );
  ctx.bezierCurveTo(
    midX + span * 0.16,
    topY + (springY - topY) * 0.18,
    right,
    springY - (springY - topY) * 0.56,
    right,
    springY
  );
  ctx.lineTo(right, bottomY);
}

function drawHangingLantern(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  cordLen: number,
  size: number,
  swayRad: number,
  frameColor: string,
  glowColor: string
) {
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(swayRad);

  // সূক্ষ্ম ঝুলন্ত চেইন
  ctx.strokeStyle = frameColor;
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, cordLen);
  ctx.stroke();

  const bodyTop = cordLen;
  const bodyH = size * 1.45;
  const bodyW = size * 0.76;

  // উষ্ণ ভেতরের আলো
  const glow = ctx.createRadialGradient(
    0,
    bodyTop + bodyH * 0.55,
    size * 0.08,
    0,
    bodyTop + bodyH * 0.55,
    size * 2.9
  );
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, bodyTop + bodyH * 0.55, size * 2.9, 0, Math.PI * 2);
  ctx.fill();

  // ফানুসের অবয়ব
  ctx.fillStyle = frameColor;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, bodyTop);
  ctx.lineTo(bodyW * 0.45, bodyTop + bodyH * 0.22);
  ctx.lineTo(bodyW * 0.5, bodyTop + bodyH * 0.76);
  ctx.lineTo(0, bodyTop + bodyH);
  ctx.lineTo(-bodyW * 0.5, bodyTop + bodyH * 0.76);
  ctx.lineTo(-bodyW * 0.45, bodyTop + bodyH * 0.22);
  ctx.closePath();
  ctx.fill();

  // ভেতরের আলোর কাচ
  ctx.fillStyle = '#FEF3C7';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, bodyTop + bodyH * 0.52, bodyW * 0.24, bodyH * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMosqueSilhouetteBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseY: number,
  fillColor: string,
  alpha: number,
  finialColor?: string
) {
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.globalAlpha = alpha;

  const minDim = Math.min(width, height);
  const domeR = minDim * 0.14;
  const cx = width * 0.5;

  // নিচের মূল ভিত্তি
  ctx.fillRect(0, baseY, width, height - baseY + 4);

  // প্রধান গম্বুজ (ওগি আকৃতি)
  const domeBaseY = baseY - minDim * 0.045;
  ctx.fillRect(cx - domeR * 1.45, domeBaseY, domeR * 2.9, baseY - domeBaseY + 2);

  ctx.beginPath();
  ctx.moveTo(cx - domeR, domeBaseY);
  ctx.bezierCurveTo(
    cx - domeR * 1.02,
    domeBaseY - domeR * 0.78,
    cx - domeR * 0.3,
    domeBaseY - domeR * 1.15,
    cx,
    domeBaseY - domeR * 1.38
  );
  ctx.bezierCurveTo(
    cx + domeR * 0.3,
    domeBaseY - domeR * 1.15,
    cx + domeR * 1.02,
    domeBaseY - domeR * 0.78,
    cx + domeR,
    domeBaseY
  );
  ctx.closePath();
  ctx.fill();

  // পাশের ছোট দুটি গম্বুজ
  const sideOffset = domeR * 1.55;
  const sideR = domeR * 0.48;
  for (const dir of [-1, 1]) {
    const sx = cx + dir * sideOffset;
    ctx.beginPath();
    ctx.arc(sx, domeBaseY, sideR, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // দুটি সরু মিনার
  const minaretOffsets = [-domeR * 2.25, domeR * 2.25];
  const minW = Math.max(8, minDim * 0.024);
  const minH = minDim * 0.24;
  for (const offset of minaretOffsets) {
    const mx = cx + offset;
    const myTop = baseY - minH;
    ctx.fillRect(mx - minW / 2, myTop, minW, minH + 2);
    // মিনারের ব্যালকনি
    ctx.fillRect(mx - minW * 0.82, myTop + minH * 0.28, minW * 1.64, minW * 0.36);
    // মিনারের চূড়া
    ctx.beginPath();
    ctx.moveTo(mx - minW * 0.56, myTop);
    ctx.lineTo(mx, myTop - minW * 1.35);
    ctx.lineTo(mx + minW * 0.56, myTop);
    ctx.closePath();
    ctx.fill();
  }

  // মূল গম্বুজের সূক্ষ্ম দণ্ড ও চাঁদ
  if (finialColor) {
    ctx.strokeStyle = finialColor;
    ctx.lineWidth = Math.max(1.5, minDim * 0.003);
    ctx.beginPath();
    ctx.moveTo(cx, domeBaseY - domeR * 1.38);
    ctx.lineTo(cx, domeBaseY - domeR * 1.64);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderVisualScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneId: VisualSceneId,
  progress: number,
  isAnimated: boolean
): void {
  const p = isAnimated ? ((progress % 1) + 1) % 1 : 0.25;
  const sin2 = Math.sin(p * Math.PI * 2);
  const cos2 = Math.cos(p * Math.PI * 2);
  const minDim = Math.min(width, height);

  switch (sceneId) {
    case 'sky-fajr-clouds': {
      const sunX = width * (0.72 + 0.04 * sin2);
      const sunY = height * (0.68 + 0.02 * cos2);
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, width * 0.72);
      sunGlow.addColorStop(0, 'rgba(255, 224, 184, 0.55)');
      sunGlow.addColorStop(0.5, 'rgba(248, 206, 178, 0.22)');
      sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      // মৃদু চলমান ভোরের মেঘ
      const shift1 = sin2 * width * 0.07;
      const shift2 = -cos2 * width * 0.06;
      drawSoftCloudPuff(
        ctx,
        width * 0.22 + shift1,
        height * 0.24,
        width * 0.28,
        height * 0.09,
        'rgba(255, 252, 248, 0.85)',
        'rgba(235, 224, 218, 0.35)',
        0.72
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.76 + shift2,
        height * 0.34,
        width * 0.32,
        height * 0.1,
        'rgba(255, 250, 244, 0.85)',
        'rgba(244, 219, 204, 0.35)',
        0.68
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.5 + shift1 * 0.7,
        height * 0.82,
        width * 0.48,
        height * 0.13,
        'rgba(255, 245, 236, 0.82)',
        'rgba(244, 205, 182, 0.35)',
        0.78
      );
      break;
    }

    case 'sky-daylight-breeze': {
      // ডান-ওপর থেকে নরম রোদের আভা
      const sunBeam = ctx.createRadialGradient(
        width * (0.8 + 0.03 * sin2),
        height * 0.16,
        0,
        width * 0.78,
        height * 0.2,
        width * 0.85
      );
      sunBeam.addColorStop(0, 'rgba(255, 252, 238, 0.38)');
      sunBeam.addColorStop(0.55, 'rgba(186, 230, 253, 0.12)');
      sunBeam.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sunBeam;
      ctx.fillRect(0, 0, width, height);

      const d1 = sin2 * width * 0.08;
      const d2 = cos2 * width * 0.065;
      drawSoftCloudPuff(
        ctx,
        width * 0.24 + d1,
        height * 0.2,
        width * 0.3,
        height * 0.09,
        'rgba(255, 255, 255, 0.78)',
        'rgba(219, 240, 252, 0.25)',
        0.65
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.74 - d2,
        height * 0.28,
        width * 0.26,
        height * 0.08,
        'rgba(255, 255, 255, 0.72)',
        'rgba(210, 235, 249, 0.22)',
        0.55
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.46 + d2 * 0.8,
        height * 0.86,
        width * 0.56,
        height * 0.14,
        'rgba(255, 255, 255, 0.75)',
        'rgba(191, 227, 246, 0.28)',
        0.72
      );
      break;
    }

    case 'sky-twilight-horizon': {
      drawTwinklingStars(ctx, width, height, p, '#FDE6D2', 0.46, 0.42);

      const horizonGlow = ctx.createRadialGradient(
        width * (0.5 + 0.06 * sin2),
        height * 0.88,
        0,
        width * 0.5,
        height * 0.88,
        width * 0.82
      );
      horizonGlow.addColorStop(0, 'rgba(251, 181, 116, 0.45)');
      horizonGlow.addColorStop(0.55, 'rgba(186, 92, 92, 0.22)');
      horizonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, 0, width, height);

      drawSoftCloudPuff(
        ctx,
        width * 0.28 + sin2 * width * 0.07,
        height * 0.72,
        width * 0.36,
        height * 0.09,
        'rgba(249, 174, 132, 0.44)',
        'rgba(74, 42, 74, 0.32)',
        0.72
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.74 - cos2 * width * 0.06,
        height * 0.8,
        width * 0.34,
        height * 0.08,
        'rgba(253, 200, 146, 0.45)',
        'rgba(96, 48, 72, 0.3)',
        0.68
      );
      break;
    }

    case 'sky-night-crescent': {
      drawTwinklingStars(ctx, width, height, p, '#F8FAFC', 0.85, 0.84);
      drawCrescentMoon(
        ctx,
        width * 0.8,
        height * (0.16 + 0.008 * sin2),
        minDim * 0.055,
        '#FEF3C7',
        'rgba(253, 230, 138, 0.28)',
        '#0C1E35'
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.3 + sin2 * width * 0.06,
        height * 0.84,
        width * 0.42,
        height * 0.1,
        'rgba(45, 86, 122, 0.4)',
        'rgba(10, 22, 42, 0.35)',
        0.62
      );
      break;
    }

    case 'nature-misty-hills': {
      const aura = ctx.createRadialGradient(
        width * (0.5 + 0.06 * sin2),
        height * 0.25,
        0,
        width * 0.5,
        height * 0.28,
        width * 0.72
      );
      aura.addColorStop(0, 'rgba(110, 231, 183, 0.16)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      const layers = [
        { base: 0.66, amp: 0.065, freq: 1.5, color: '#1A3E3E', alpha: 0.72, drift: 0.015 },
        { base: 0.75, amp: 0.055, freq: 2.1, color: '#133131', alpha: 0.84, drift: -0.02 },
        { base: 0.84, amp: 0.045, freq: 1.8, color: '#0B2122', alpha: 0.94, drift: 0.025 },
      ];

      layers.forEach((layer, idx) => {
        ctx.save();
        ctx.fillStyle = layer.color;
        ctx.globalAlpha = layer.alpha;
        ctx.beginPath();
        ctx.moveTo(0, height);
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const ridgeY =
            height * layer.base -
            Math.sin(t * Math.PI * layer.freq + idx * 1.4 + sin2 * layer.drift * 8) *
              height *
              layer.amp -
            Math.cos(t * Math.PI * 3.1 + idx) * height * (layer.amp * 0.38);
          ctx.lineTo(t * width, ridgeY);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // উপত্যকার কুয়াশা
        if (idx < 2) {
          const mistShift = (idx === 0 ? sin2 : -cos2) * width * 0.06;
          drawSoftCloudPuff(
            ctx,
            width * (0.35 + idx * 0.28) + mistShift,
            height * (layer.base + 0.025),
            width * 0.5,
            height * 0.06,
            'rgba(210, 240, 236, 0.20)',
            'rgba(140, 200, 195, 0.02)',
            0.55
          );
        }
      });
      break;
    }

    case 'nature-calm-lake': {
      drawTwinklingStars(ctx, width, height, p, '#E0F2FE', 0.55, 0.45);
      drawCrescentMoon(
        ctx,
        width * 0.78,
        height * 0.16,
        minDim * 0.042,
        '#F0FDF9',
        'rgba(94, 234, 212, 0.22)',
        '#0A2230'
      );

      const horizonY = height * 0.66;
      // দূরের তীরের পাহাড়
      ctx.save();
      ctx.fillStyle = '#071821';
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.quadraticCurveTo(width * 0.28, horizonY - height * 0.06, width * 0.58, horizonY - height * 0.02);
      ctx.quadraticCurveTo(width * 0.82, horizonY - height * 0.05, width, horizonY - height * 0.015);
      ctx.lineTo(width, horizonY + 2);
      ctx.lineTo(0, horizonY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // হ্রদের শান্ত জলতল
      const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      waterGrad.addColorStop(0, '#0D2A38');
      waterGrad.addColorStop(1, '#051219');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      // চাঁদের প্রতিফলন ও মৃদু ঢেউ
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const frac = i / 15;
        const ry = horizonY + frac * (height - horizonY) * 0.88 + height * 0.02;
        const rippleW = width * (0.14 + frac * 0.28) * (0.85 + 0.15 * Math.sin(p * Math.PI * 2 + i));
        const rx = width * 0.76 + Math.sin(p * Math.PI * 2 + i * 0.9) * width * 0.025;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 234, 212, 0.24)' : 'rgba(224, 242, 254, 0.18)';
        ctx.fillRect(rx - rippleW / 2, ry, rippleW, Math.max(1.5, minDim * 0.0028));
      }
      ctx.restore();
      break;
    }

    case 'nature-botanical-sage': {
      // রোদের বোকেহ বিন্দু
      ctx.save();
      for (const b of BOKEH_SEEDS) {
        const bx = b.x * width + Math.sin(p * Math.PI * 2 + b.phase) * width * 0.015;
        const by = b.y * height + Math.cos(p * Math.PI * 2 + b.phase) * height * 0.012;
        const br = b.r * minDim;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // কোণায় হালকা দোদুল্যমান পাতার শাখা (টেক্সট এরিয়ার বাইরে)
      const drawLeafBranch = (
        ox: number,
        oy: number,
        baseAngle: number,
        branchLen: number,
        swayOffset: number
      ) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(baseAngle + Math.sin(p * Math.PI * 2 + swayOffset) * 0.035);
        ctx.strokeStyle = 'rgba(45, 106, 79, 0.26)';
        ctx.fillStyle = 'rgba(45, 106, 79, 0.22)';
        ctx.lineWidth = Math.max(1.5, minDim * 0.004);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(branchLen * 0.45, -branchLen * 0.12, branchLen, 0);
        ctx.stroke();

        const leafCount = 7;
        for (let i = 1; i <= leafCount; i++) {
          const t = i / (leafCount + 0.5);
          const lx = branchLen * t;
          const ly = -Math.sin(t * Math.PI) * branchLen * 0.06;
          const lSize = branchLen * 0.14 * (1 - t * 0.35);
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(side * 0.72);
            ctx.beginPath();
            ctx.ellipse(lSize * 0.55, 0, lSize * 0.55, lSize * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
      };

      drawLeafBranch(width * 1.02, height * 0.12, Math.PI * 0.82, minDim * 0.34, 0);
      drawLeafBranch(-width * 0.02, height * 0.88, -Math.PI * 0.18, minDim * 0.32, Math.PI * 0.6);
      break;
    }

    case 'nature-rain-forest': {
      // দূরের অরণ্য ছায়া
      ctx.save();
      ctx.fillStyle = '#04120E';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(0, height);
      const peaks = 14;
      for (let i = 0; i <= peaks; i++) {
        const tx = (i / peaks) * width;
        const ty = height * (i % 2 === 0 ? 0.74 : 0.81);
        ctx.lineTo(tx, ty);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // মৃদু বৃষ্টির ধারা
      ctx.save();
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = Math.max(1, minDim * 0.002);
      for (const drop of RAIN_SEEDS) {
        const progY = (drop.y + p * drop.speed) % 1;
        const x1 = drop.x * width;
        const y1 = progY * height;
        const dy = drop.len * height;
        const dx = -dy * 0.16;
        ctx.globalAlpha = drop.alpha;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + dx, y1 + dy);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'mosque-fajr-dome': {
      drawTwinklingStars(ctx, width, height, p, '#F8FAFC', 0.42, 0.36);

      // ভোরের সোনালি আভা মসজিদের পেছনে
      const dawnGlow = ctx.createRadialGradient(
        width * 0.5,
        height * (0.78 + 0.015 * sin2),
        0,
        width * 0.5,
        height * 0.78,
        width * 0.75
      );
      dawnGlow.addColorStop(0, 'rgba(245, 208, 138, 0.34)');
      dawnGlow.addColorStop(0.5, 'rgba(130, 178, 178, 0.16)');
      dawnGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = dawnGlow;
      ctx.fillRect(0, 0, width, height);

      drawMosqueSilhouetteBand(
        ctx,
        width,
        height,
        height * 0.87,
        '#061321',
        0.92,
        'rgba(245, 208, 138, 0.7)'
      );
      break;
    }

    case 'mosque-golden-arch': {
      // সূক্ষ্ম জ্যামিতিক রোসেট ওয়াটারমার্ক (কেন্দ্রে মৃদু)
      ctx.save();
      ctx.translate(width / 2, height * 0.34);
      ctx.rotate(p * Math.PI * 0.25);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.09)';
      ctx.lineWidth = Math.max(1, minDim * 0.0022);
      const rOuter = minDim * 0.22;
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.strokeRect(-rOuter * 0.5, -rOuter * 0.5, rOuter, rOuter);
        ctx.restore();
      }
      ctx.restore();

      // সোনালি মেহরাব আর্চ ফ্রেম
      const marginX = width * 0.075;
      const topY = height * 0.07;
      const springY = height * 0.24;
      const bottomY = height * 0.93;

      ctx.save();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
      ctx.lineWidth = Math.max(1.5, minDim * 0.003);
      drawIslamicPointedArchPath(ctx, marginX, width - marginX, topY, springY, bottomY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
      ctx.lineWidth = Math.max(1, minDim * 0.0018);
      drawIslamicPointedArchPath(
        ctx,
        marginX + minDim * 0.016,
        width - marginX - minDim * 0.016,
        topY + minDim * 0.018,
        springY + minDim * 0.012,
        bottomY - minDim * 0.014
      );
      ctx.stroke();
      ctx.restore();

      // কোণায় দুটি দোদুল্যমান সোনালি ফানুস
      drawHangingLantern(
        ctx,
        width * 0.2,
        topY + minDim * 0.055,
        minDim * 0.05,
        minDim * 0.032,
        sin2 * 0.06,
        '#D4AF37',
        'rgba(250, 204, 21, 0.28)'
      );
      drawHangingLantern(
        ctx,
        width * 0.8,
        topY + minDim * 0.055,
        minDim * 0.065,
        minDim * 0.03,
        -cos2 * 0.05,
        '#D4AF37',
        'rgba(250, 204, 21, 0.26)'
      );
      break;
    }

    case 'mosque-midnight-crescent': {
      drawTwinklingStars(ctx, width, height, p, '#E2F8F5', 0.78, 0.72);
      drawCrescentMoon(
        ctx,
        width * 0.78,
        height * (0.17 + 0.006 * sin2),
        minDim * 0.052,
        '#F0FDFA',
        'rgba(94, 234, 212, 0.28)',
        '#0A2529'
      );

      drawSoftCloudPuff(
        ctx,
        width * 0.28 + sin2 * width * 0.05,
        height * 0.76,
        width * 0.36,
        height * 0.065,
        'rgba(94, 234, 212, 0.14)',
        'rgba(10, 37, 41, 0.02)',
        0.55
      );

      drawMosqueSilhouetteBand(
        ctx,
        width,
        height,
        height * 0.88,
        '#031012',
        0.94,
        'rgba(94, 234, 212, 0.75)'
      );
      break;
    }

    case 'mosque-ivory-arch': {
      // মার্বেল জুড়ে মৃদু সূর্যালোক
      const beamX = width * (0.28 + 0.14 * sin2);
      const sunWash = ctx.createLinearGradient(beamX, 0, beamX + width * 0.45, height);
      sunWash.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      sunWash.addColorStop(0.5, 'rgba(255, 250, 240, 0.16)');
      sunWash.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sunWash;
      ctx.fillRect(0, 0, width, height);

      // মার্বেল খিলান ফ্রেম
      const marginX = width * 0.08;
      const topY = height * 0.075;
      const springY = height * 0.24;
      const bottomY = height * 0.925;

      ctx.save();
      ctx.strokeStyle = 'rgba(78, 114, 114, 0.30)';
      ctx.lineWidth = Math.max(1.5, minDim * 0.0028);
      drawIslamicPointedArchPath(ctx, marginX, width - marginX, topY, springY, bottomY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(180, 146, 90, 0.28)';
      ctx.lineWidth = Math.max(1, minDim * 0.0016);
      drawIslamicPointedArchPath(
        ctx,
        marginX + minDim * 0.015,
        width - marginX - minDim * 0.015,
        topY + minDim * 0.016,
        springY + minDim * 0.01,
        bottomY - minDim * 0.012
      );
      ctx.stroke();

      // নিচে মৃদু মসজিদ ছায়া-রেখা
      drawMosqueSilhouetteBand(
        ctx,
        width,
        height,
        height * 0.91,
        'rgba(78, 114, 114, 0.14)',
        1
      );
      ctx.restore();
      break;
    }

    // ==================== নতুন ১৬টি ব্যাকগ্রাউন্ড সিন ====================
    case 'sky-golden-dawn-clouds': {
      const sunGlow = ctx.createRadialGradient(
        width * (0.5 + 0.04 * sin2),
        height * 0.86,
        0,
        width * 0.5,
        height * 0.86,
        width * 0.82
      );
      sunGlow.addColorStop(0, 'rgba(254, 215, 138, 0.52)');
      sunGlow.addColorStop(0.45, 'rgba(229, 148, 102, 0.24)');
      sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      drawSoftCloudPuff(
        ctx,
        width * 0.24 + sin2 * width * 0.06,
        height * 0.22,
        width * 0.3,
        height * 0.08,
        'rgba(255, 232, 198, 0.42)',
        'rgba(140, 108, 128, 0.16)',
        0.72
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.74 - cos2 * width * 0.06,
        height * 0.74,
        width * 0.36,
        height * 0.085,
        'rgba(255, 224, 174, 0.54)',
        'rgba(176, 108, 92, 0.22)',
        0.75
      );
      break;
    }

    case 'sky-soft-dusk-drift': {
      drawTwinklingStars(ctx, width, height, p, '#FDE7F3', 0.48, 0.38);

      const duskBloom = ctx.createRadialGradient(
        width * (0.35 + 0.08 * sin2),
        height * 0.84,
        0,
        width * 0.4,
        height * 0.84,
        width * 0.85
      );
      duskBloom.addColorStop(0, 'rgba(244, 152, 172, 0.36)');
      duskBloom.addColorStop(0.55, 'rgba(138, 76, 114, 0.18)');
      duskBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = duskBloom;
      ctx.fillRect(0, 0, width, height);

      drawSoftCloudPuff(
        ctx,
        width * 0.28 + sin2 * width * 0.07,
        height * 0.28,
        width * 0.34,
        height * 0.08,
        'rgba(244, 186, 206, 0.30)',
        'rgba(62, 42, 84, 0.20)',
        0.66
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.72 - sin2 * width * 0.065,
        height * 0.78,
        width * 0.38,
        height * 0.09,
        'rgba(246, 170, 176, 0.34)',
        'rgba(82, 46, 86, 0.25)',
        0.72
      );
      break;
    }

    case 'sky-serene-white-clouds': {
      const skySheen = ctx.createRadialGradient(
        width * (0.25 + 0.05 * sin2),
        height * 0.18,
        0,
        width * 0.25,
        height * 0.18,
        width * 0.75
      );
      skySheen.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      skySheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = skySheen;
      ctx.fillRect(0, 0, width, height);

      const s1 = sin2 * width * 0.08;
      const s2 = cos2 * width * 0.07;
      drawSoftCloudPuff(
        ctx,
        width * 0.24 + s1,
        height * 0.2,
        width * 0.32,
        height * 0.095,
        'rgba(255, 255, 255, 0.94)',
        'rgba(218, 238, 252, 0.48)',
        0.85
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.78 - s2,
        height * 0.28,
        width * 0.28,
        height * 0.08,
        'rgba(255, 255, 255, 0.90)',
        'rgba(212, 235, 250, 0.42)',
        0.78
      );
      drawSoftCloudPuff(
        ctx,
        width * 0.52 + s2 * 0.85,
        height * 0.86,
        width * 0.52,
        height * 0.13,
        'rgba(255, 255, 255, 0.92)',
        'rgba(205, 232, 248, 0.46)',
        0.86
      );
      break;
    }

    case 'sky-deep-starry-night': {
      // হালকা ছায়াপথ (Milky Way) নেবুলা ব্যান্ড
      ctx.save();
      const nebula = ctx.createLinearGradient(0, height * 0.15, width, height * 0.85);
      nebula.addColorStop(0, 'rgba(59, 130, 246, 0.02)');
      nebula.addColorStop(0.5, 'rgba(147, 197, 253, 0.11)');
      nebula.addColorStop(1, 'rgba(59, 130, 246, 0.02)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      drawTwinklingStars(ctx, width, height, p, '#F8FAFC', 0.92, 0.9);

      // দ্বিতীয় স্তরের মিহি তারা ও লুপিং উল্কাপাত ঝলক
      ctx.save();
      ctx.fillStyle = '#BFDBFE';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 53 + 17) % 94) / 100 + 0.03;
        const sy = ((i * 71 + 11) % 88) / 100 + 0.05;
        const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.cos(p * Math.PI * 2 + i * 1.1));
        ctx.globalAlpha = 0.65 * twinkle;
        ctx.beginPath();
        ctx.arc(sx * width, sy * height, Math.max(0.6, minDim * 0.0016), 0, Math.PI * 2);
        ctx.fill();
      }

      // মৃদু চলমান তারা (Shooting star loop)
      const shootPhase = p;
      if (shootPhase >= 0.15 && shootPhase < 0.5) {
        const t = (shootPhase - 0.15) / 0.35;
        const startX = width * (0.78 - t * 0.28);
        const startY = height * (0.14 + t * 0.18);
        const grad = ctx.createLinearGradient(
          startX,
          startY,
          startX + minDim * 0.09,
          startY - minDim * 0.055
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${(0.75 * Math.sin(t * Math.PI)).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.2, minDim * 0.0024);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + minDim * 0.09, startY - minDim * 0.055);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'nature-raindrops-leaf': {
      // কোণায় বড় সবুজ পাতার সিলুয়েট
      const drawCornerLeaf = (ox: number, oy: number, rot: number, len: number) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot + sin2 * 0.025);
        ctx.fillStyle = 'rgba(16, 86, 62, 0.52)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.45, -len * 0.36, len, 0);
        ctx.quadraticCurveTo(len * 0.45, len * 0.36, 0, 0);
        ctx.fill();

        ctx.strokeStyle = 'rgba(110, 231, 183, 0.26)';
        ctx.lineWidth = Math.max(1, minDim * 0.0025);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len * 0.92, 0);
        ctx.stroke();
        ctx.restore();
      };

      drawCornerLeaf(-width * 0.04, height * 0.14, 0.32, minDim * 0.42);
      drawCornerLeaf(width * 1.04, height * 0.86, Math.PI + 0.35, minDim * 0.44);

      // পাতার ওপর জলবিন্দুর ঝিলিক ও মৃদু বৃষ্টির ধারা
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.34)';
      ctx.lineWidth = Math.max(1, minDim * 0.002);
      for (const drop of RAIN_SEEDS) {
        const py = ((drop.y + p * drop.speed) % 1) * height;
        const px = drop.x * width;
        const dy = drop.len * height * 0.85;
        ctx.globalAlpha = drop.alpha * 1.1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - dy * 0.14, py + dy);
        ctx.stroke();
      }

      // জলকণা
      const droplets = [
        { x: 0.14, y: 0.17, r: 0.009 },
        { x: 0.2, y: 0.21, r: 0.0065 },
        { x: 0.82, y: 0.8, r: 0.01 },
        { x: 0.88, y: 0.76, r: 0.007 },
      ];
      droplets.forEach((d, idx) => {
        const pulse = 0.55 + 0.45 * Math.sin(p * Math.PI * 2 + idx * 1.5);
        ctx.fillStyle = `rgba(209, 250, 229, ${(0.42 * pulse).toFixed(3)})`;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(d.x * width, d.y * height, d.r * minDim, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      break;
    }

    case 'nature-misty-valley': {
      const valleyLayers = [
        { y: 0.65, amp: 0.05, color: 'rgba(130, 164, 160, 0.36)', drift: 0.03 },
        { y: 0.74, amp: 0.048, color: 'rgba(98, 138, 134, 0.44)', drift: -0.025 },
        { y: 0.84, amp: 0.04, color: 'rgba(68, 108, 104, 0.52)', drift: 0.02 },
      ];
      valleyLayers.forEach((layer, idx) => {
        ctx.save();
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const ry =
            height * layer.y -
            Math.cos((t - 0.5) * Math.PI * 1.6 + idx * 0.9) * height * layer.amp -
            Math.sin(t * Math.PI * 2.4 + idx) * height * (layer.amp * 0.35);
          ctx.lineTo(t * width, ry);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawSoftCloudPuff(
          ctx,
          width * (0.3 + idx * 0.25) + sin2 * width * layer.drift * 2,
          height * (layer.y + 0.03),
          width * 0.52,
          height * 0.055,
          'rgba(255, 255, 255, 0.72)',
          'rgba(240, 247, 246, 0.06)',
          0.68
        );
      });
      break;
    }

    case 'nature-river-shore': {
      const sunX = width * 0.66;
      const horizonY = height * 0.64;

      const glow = ctx.createRadialGradient(
        sunX,
        horizonY - height * 0.04,
        0,
        sunX,
        horizonY - height * 0.04,
        width * 0.65
      );
      glow.addColorStop(0, 'rgba(252, 211, 77, 0.30)');
      glow.addColorStop(0.55, 'rgba(94, 234, 212, 0.12)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // দূরের তীর ও ঘাসের রেখা
      ctx.save();
      ctx.fillStyle = '#081A22';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.quadraticCurveTo(width * 0.35, horizonY - height * 0.045, width, horizonY - height * 0.01);
      ctx.lineTo(width, horizonY + 2);
      ctx.lineTo(0, horizonY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // নদীর জল ও ঢেউয়ের লুপ
      const riverGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      riverGrad.addColorStop(0, '#123642');
      riverGrad.addColorStop(1, '#07171E');
      ctx.fillStyle = riverGrad;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      ctx.save();
      for (let i = 0; i < 12; i++) {
        const frac = i / 11;
        const wy = horizonY + height * 0.03 + frac * (height - horizonY) * 0.85;
        const wx =
          width * (0.2 + ((i * 31) % 55) / 100) +
          Math.sin(p * Math.PI * 2 + i * 0.8) * width * 0.04;
        const ww = width * (0.16 + frac * 0.22);
        ctx.fillStyle =
          i % 3 === 0 ? 'rgba(252, 211, 77, 0.24)' : 'rgba(186, 230, 253, 0.18)';
        ctx.fillRect(wx - ww / 2, wy, ww, Math.max(1.5, minDim * 0.0026));
      }
      ctx.restore();
      break;
    }

    case 'nature-desert-dunes': {
      const sun = ctx.createRadialGradient(
        width * (0.72 + 0.03 * sin2),
        height * 0.56,
        0,
        width * 0.72,
        height * 0.56,
        width * 0.72
      );
      sun.addColorStop(0, 'rgba(251, 191, 119, 0.34)');
      sun.addColorStop(0.55, 'rgba(180, 108, 62, 0.14)');
      sun.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, width, height);

      // মরুভূমির বালিয়াড়ি ঢেউ
      const dunes = [
        { y: 0.7, peak: 0.62, color: '#6E4229', rim: 'rgba(245, 196, 123, 0.34)' },
        { y: 0.8, peak: 0.73, color: '#4F2D1B', rim: 'rgba(245, 196, 123, 0.24)' },
        { y: 0.89, peak: 0.83, color: '#311A10', rim: 'rgba(245, 196, 123, 0.16)' },
      ];
      dunes.forEach((d, idx) => {
        const shift = (idx % 2 === 0 ? sin2 : -cos2) * width * 0.018;
        ctx.save();
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * d.y);
        ctx.bezierCurveTo(
          width * 0.32 + shift,
          height * d.peak,
          width * 0.66 + shift,
          height * (d.y + 0.04),
          width,
          height * (d.peak + 0.02)
        );
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = d.rim;
        ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
        ctx.beginPath();
        ctx.moveTo(0, height * d.y);
        ctx.bezierCurveTo(
          width * 0.32 + shift,
          height * d.peak,
          width * 0.66 + shift,
          height * (d.y + 0.04),
          width,
          height * (d.peak + 0.02)
        );
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'mosque-minimal-silhouette': {
      drawTwinklingStars(ctx, width, height, p, '#E0F2FE', 0.45, 0.45);
      const halo = ctx.createRadialGradient(
        width * 0.5,
        height * 0.79,
        0,
        width * 0.5,
        height * 0.79,
        width * (0.62 + 0.04 * sin2)
      );
      halo.addColorStop(0, 'rgba(125, 211, 252, 0.26)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      drawMosqueSilhouetteBand(
        ctx,
        width,
        height,
        height * 0.88,
        '#040F13',
        0.95,
        'rgba(125, 211, 252, 0.78)'
      );
      break;
    }

    case 'mosque-fajr-courtyard': {
      const washX = width * (0.35 + 0.14 * sin2);
      const dawnWash = ctx.createRadialGradient(
        washX,
        height * 0.26,
        0,
        washX,
        height * 0.26,
        width * 0.78
      );
      dawnWash.addColorStop(0, 'rgba(255, 246, 224, 0.65)');
      dawnWash.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = dawnWash;
      ctx.fillRect(0, 0, width, height);

      // নিচে মসজিদ প্রাঙ্গণের সারি সারি খিলানের ছায়া
      const archCount = 5;
      const archW = width / archCount;
      const baseBottom = height;
      const springY = height * 0.87;
      const topY = height * 0.79;
      ctx.save();
      ctx.fillStyle = 'rgba(78, 114, 114, 0.15)';
      ctx.strokeStyle = 'rgba(78, 114, 114, 0.28)';
      ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
      for (let i = 0; i < archCount; i++) {
        const left = i * archW + archW * 0.08;
        const right = (i + 1) * archW - archW * 0.08;
        drawIslamicPointedArchPath(ctx, left, right, topY, springY, baseBottom);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'mosque-evening-lamp': {
      // কোণায় অর্ধ-খিলান ও নিচে শান্ত মসজিদ ছায়া
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.26)';
      ctx.lineWidth = Math.max(1.5, minDim * 0.0026);
      drawIslamicPointedArchPath(
        ctx,
        width * 0.08,
        width * 0.92,
        height * 0.075,
        height * 0.24,
        height * 0.9
      );
      ctx.stroke();
      ctx.restore();

      drawHangingLantern(
        ctx,
        width * 0.8,
        height * 0.075,
        minDim * 0.075,
        minDim * 0.036,
        sin2 * 0.055,
        '#F59E0B',
        'rgba(245, 158, 11, 0.34)'
      );

      drawMosqueSilhouetteBand(
        ctx,
        width,
        height,
        height * 0.9,
        '#0A0710',
        0.92,
        'rgba(245, 158, 11, 0.65)'
      );
      break;
    }

    case 'pattern-islamic-geometry': {
      // সূক্ষ্ম ৮-কোণা ইসলামিক জ্যামিতিক টালি (মিনিমাল)
      const cell = Math.max(54, minDim * 0.18);
      const cols = Math.ceil(width / cell) + 1;
      const rows = Math.ceil(height / cell) + 1;
      const breathAlpha = 0.09 + 0.04 * (0.5 + 0.5 * sin2);

      ctx.save();
      ctx.strokeStyle = `rgba(148, 226, 218, ${breathAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1, minDim * 0.0018);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = c * cell;
          const cy = r * cell;
          const s = cell * 0.34;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeRect(-s, -s, s * 2, s * 2);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-s, -s, s * 2, s * 2);
          ctx.restore();
        }
      }

      // কেন্দ্রের দিকে নরম আভা
      const centerGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        0,
        width * 0.5,
        height * 0.5,
        width * 0.65
      );
      centerGlow.addColorStop(0, 'rgba(100, 182, 172, 0.12)');
      centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    case 'pattern-crescent-star-frame': {
      // ডাবল সোনালি হেয়ারলাইন ফ্রেম
      const pad = minDim * 0.065;
      const innerPad = pad + minDim * 0.016;
      ctx.save();
      ctx.strokeStyle = 'rgba(140, 109, 63, 0.34)';
      ctx.lineWidth = Math.max(1.2, minDim * 0.0024);
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

      ctx.strokeStyle = 'rgba(140, 109, 63, 0.20)';
      ctx.lineWidth = Math.max(1, minDim * 0.0015);
      ctx.strokeRect(innerPad, innerPad, width - innerPad * 2, height - innerPad * 2);

      // ওপরের কেন্দ্রে সূক্ষ্ম ক্রিসেন্ট ও তারা
      drawCrescentMoon(
        ctx,
        width * 0.5,
        innerPad + minDim * 0.055,
        minDim * 0.028,
        '#8C6D3F',
        'rgba(180, 142, 82, 0.18)',
        '#FBF9F4'
      );

      // নরম আলোর ঝলক
      const sweepX = width * (0.25 + 0.5 * (0.5 + 0.5 * sin2));
      const shimmer = ctx.createRadialGradient(sweepX, height * 0.25, 0, sweepX, height * 0.25, width * 0.55);
      shimmer.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      shimmer.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = shimmer;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    case 'wisdom-open-book-glow': {
      // নিচে খোলা কিতাবের মিনিমাল অবয়ব ও ওপরের দিকে আলো
      const bx = width * 0.5;
      const by = height * 0.87;
      const bw = minDim * 0.26;
      const bh = minDim * 0.075;

      const bookGlow = ctx.createRadialGradient(
        bx,
        by - bh * 0.5,
        0,
        bx,
        by - bh * 1.4,
        width * 0.58
      );
      bookGlow.addColorStop(0, `rgba(252, 211, 77, ${(0.28 + 0.06 * sin2).toFixed(3)})`);
      bookGlow.addColorStop(0.55, 'rgba(147, 197, 253, 0.10)');
      bookGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bookGlow;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.strokeStyle = 'rgba(252, 211, 77, 0.65)';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.12)';
      ctx.lineWidth = Math.max(1.5, minDim * 0.0028);

      // বাম ও ডান পাতা
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx - bw * 0.48, by - bh * 0.85, bx - bw, by - bh * 0.35);
      ctx.lineTo(bx - bw * 0.92, by + bh * 0.45);
      ctx.quadraticCurveTo(bx - bw * 0.45, by + bh * 0.15, bx, by + bh * 0.55);
      ctx.quadraticCurveTo(bx + bw * 0.45, by + bh * 0.15, bx + bw * 0.92, by + bh * 0.45);
      ctx.lineTo(bx + bw, by - bh * 0.35);
      ctx.quadraticCurveTo(bx + bw * 0.48, by - bh * 0.85, bx, by);
      ctx.fill();
      ctx.stroke();

      // জ্ঞানের ভাসমান আলোর কণা
      for (let i = 0; i < 10; i++) {
        const lift = ((i * 0.13 + p) % 1);
        const px = bx + Math.sin(i * 2.1 + p * Math.PI * 2) * bw * 0.72;
        const py = by - bh * 0.5 - lift * height * 0.34;
        ctx.fillStyle = `rgba(253, 230, 138, ${(0.45 * (1 - lift)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.2, minDim * 0.003), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'wisdom-first-sunrise': {
      const sunX = width * 0.5;
      const sunY = height * (0.88 - 0.015 * (0.5 + 0.5 * sin2));

      const rays = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, width * 0.88);
      rays.addColorStop(0, 'rgba(255, 237, 200, 0.72)');
      rays.addColorStop(0.32, 'rgba(253, 186, 116, 0.34)');
      rays.addColorStop(0.68, 'rgba(181, 110, 88, 0.12)');
      rays.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rays;
      ctx.fillRect(0, 0, width, height);

      // উদীয়মান সূর্যবৃত্ত
      ctx.save();
      ctx.fillStyle = 'rgba(255, 244, 214, 0.82)';
      ctx.beginPath();
      ctx.arc(sunX, sunY, minDim * 0.095, 0, Math.PI * 2);
      ctx.fill();

      // দিগন্তের পাহাড় রেখা
      ctx.fillStyle = '#181C28';
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height * 0.88);
      ctx.quadraticCurveTo(width * 0.25, height * 0.84, width * 0.52, height * 0.885);
      ctx.quadraticCurveTo(width * 0.78, height * 0.845, width, height * 0.875);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'wisdom-horizon-path': {
      const horizonY = height * 0.74;
      const horizonGlow = ctx.createRadialGradient(
        width * 0.5,
        horizonY,
        0,
        width * 0.5,
        horizonY,
        width * (0.62 + 0.05 * sin2)
      );
      horizonGlow.addColorStop(0, 'rgba(94, 234, 212, 0.32)');
      horizonGlow.addColorStop(0.55, 'rgba(45, 212, 191, 0.10)');
      horizonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, 0, width, height);

      // দিগন্তের রেখা ও বাঁকানো দীর্ঘ পথ
      ctx.save();
      ctx.fillStyle = '#091416';
      ctx.fillRect(0, horizonY, width, height - horizonY);

      ctx.fillStyle = 'rgba(94, 234, 212, 0.22)';
      ctx.beginPath();
      ctx.moveTo(width * 0.5, horizonY);
      ctx.quadraticCurveTo(width * 0.62, height * 0.86, width * 0.74, height);
      ctx.lineTo(width * 0.26, height);
      ctx.quadraticCurveTo(width * 0.44, height * 0.86, width * 0.5, horizonY);
      ctx.closePath();
      ctx.fill();

      // দিগন্তে মিনিমাল পথিক সিলুয়েট
      const walkerX = width * 0.5;
      const walkerY = horizonY + height * 0.045;
      const figH = minDim * 0.042;
      ctx.fillStyle = '#040B0D';
      ctx.beginPath();
      ctx.arc(walkerX, walkerY - figH * 0.82, figH * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(walkerX - figH * 0.12, walkerY - figH * 0.66, figH * 0.24, figH * 0.66);
      ctx.restore();
      break;
    }
  }
}
