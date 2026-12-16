import {
  BackgroundTheme,
  BrandKitState,
  CardSettings,
  OverlayMode,
  ReelSettings,
  TextShadowStrength,
  TypographyPreset,
  WatermarkPosition,
} from '../types/studio';
import { getCachedVisualSceneEngine } from './sceneLoader';

export interface RenderCardInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  caption: string;
  attribution: string;
  theme: BackgroundTheme;
  typography: TypographyPreset;
  settings: CardSettings;
  brandKit: BrandKitState;
  logoImage: HTMLImageElement | null;
  backgroundImage?: HTMLImageElement | null;
}

export interface RenderReelFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  caption: string;
  attribution: string;
  theme: BackgroundTheme;
  typography: TypographyPreset;
  settings: ReelSettings;
  brandKit: BrandKitState;
  logoImage: HTMLImageElement | null;
  backgroundImage?: HTMLImageElement | null;
  progress: number;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  img: HTMLImageElement,
  zoomScale = 1,
  panOffsetX = 0
) {
  const imgW = img.naturalWidth || width;
  const imgH = img.naturalHeight || height;
  const baseScale = Math.max(width / imgW, height / imgH) * zoomScale;
  const drawW = imgW * baseScale;
  const drawH = imgH * baseScale;
  const drawX = (width - drawW) / 2 + panOffsetX;
  const drawY = (height - drawH) / 2;

  ctx.save();
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: BackgroundTheme,
  progress = 0.25,
  isAnimated = false,
  backgroundImage: HTMLImageElement | null = null
) {
  if (backgroundImage && backgroundImage.naturalWidth > 0) {
    const p = isAnimated ? ((progress % 1) + 1) % 1 : 0;
    const zoom = isAnimated ? 1.03 + 0.035 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2)) : 1;
    const panX = isAnimated ? Math.sin(p * Math.PI * 2) * width * 0.015 : 0;
    drawCoverImage(ctx, width, height, backgroundImage, zoom, panX);
    return;
  }

  if (theme.kind === 'solid' || theme.colors.length === 1) {
    ctx.fillStyle = theme.colors[0];
    ctx.fillRect(0, 0, width, height);
  } else if (theme.kind === 'radial') {
    const cx = width * (theme.ambientHighlight?.x ?? 0.35);
    const cy = height * (theme.ambientHighlight?.y ?? 0.3);
    const outerRadius = Math.hypot(width, height) * 0.88;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerRadius);
    const count = theme.colors.length;
    theme.colors.forEach((col, i) => {
      const stop =
        theme.stops && theme.stops[i] !== undefined
          ? theme.stops[i]
          : i / Math.max(1, count - 1);
      grad.addColorStop(Math.max(0, Math.min(1, stop)), col);
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    const angleRad = ((theme.angle ?? 145) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.hypot(width, height) / 2;
    const x0 = cx - Math.cos(angleRad) * radius;
    const y0 = cy - Math.sin(angleRad) * radius;
    const x1 = cx + Math.cos(angleRad) * radius;
    const y1 = cy + Math.sin(angleRad) * radius;

    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    const count = theme.colors.length;
    theme.colors.forEach((col, i) => {
      const stop =
        theme.stops && theme.stops[i] !== undefined
          ? theme.stops[i]
          : i / Math.max(1, count - 1);
      grad.addColorStop(Math.max(0, Math.min(1, stop)), col);
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  if (theme.ambientHighlight) {
    const hx = width * theme.ambientHighlight.x;
    const hy = height * theme.ambientHighlight.y;
    const hr = Math.max(width, height) * (theme.ambientHighlight.radius ?? 0.72);
    const highlight = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
    highlight.addColorStop(0, theme.ambientHighlight.color);
    highlight.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = highlight;
    ctx.fillRect(0, 0, width, height);
  }

  // ভিজ্যুয়াল/লুপ সিন লেজি ইঞ্জিন থেকে ড্র করা
  if (theme.scenePresetId) {
    const engine = getCachedVisualSceneEngine();
    if (engine) {
      engine.renderVisualScene(ctx, width, height, theme.scenePresetId, progress, isAnimated);
    }
  }

  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    width * 0.15,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.85
  );
  vignette.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  vignette.addColorStop(1, theme.isDark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(15, 23, 42, 0.04)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function drawContrastScrim(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: BackgroundTheme,
  overlayMode: OverlayMode,
  overlayOpacity: number,
  hasVisualOrImage: boolean
) {
  if (overlayMode === 'none') return;

  let resolvedTone: 'dark' | 'light' | null = null;
  let resolvedAlpha = Math.max(0, Math.min(0.82, overlayOpacity));

  if (overlayMode === 'dark' || overlayMode === 'light') {
    resolvedTone = overlayMode;
  } else if (hasVisualOrImage) {
    if (theme.defaultOverlay) {
      resolvedTone = theme.defaultOverlay.mode;
    } else {
      resolvedTone = 'dark';
    }
  }

  if (!resolvedTone || resolvedAlpha <= 0.005) return;

  ctx.save();
  if (resolvedTone === 'dark') {
    // মধ্যভাগের টেক্সট অঞ্চলে একটু বেশি স্পষ্টতা ও ওপরে-নিচে নরম ডার্ক স্ক্রিম
    const centerScrim = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    centerScrim.addColorStop(0, `rgba(6, 13, 15, ${(resolvedAlpha * 1.15).toFixed(3)})`);
    centerScrim.addColorStop(0.65, `rgba(6, 13, 15, ${(resolvedAlpha * 0.82).toFixed(3)})`);
    centerScrim.addColorStop(1, `rgba(6, 13, 15, ${(resolvedAlpha * 0.55).toFixed(3)})`);
    ctx.fillStyle = centerScrim;
    ctx.fillRect(0, 0, width, height);
  } else {
    const centerScrim = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    centerScrim.addColorStop(0, `rgba(252, 252, 250, ${(resolvedAlpha * 1.18).toFixed(3)})`);
    centerScrim.addColorStop(0.65, `rgba(250, 251, 251, ${(resolvedAlpha * 0.8).toFixed(3)})`);
    centerScrim.addColorStop(1, `rgba(248, 250, 250, ${(resolvedAlpha * 0.45).toFixed(3)})`);
    ctx.fillStyle = centerScrim;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function applyTextShadow(
  ctx: CanvasRenderingContext2D,
  strength: TextShadowStrength,
  textColor: string,
  scale: number
) {
  if (strength === 'none') {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    return;
  }

  const isLightInk = isLightColorHex(textColor);
  if (strength === 'soft') {
    ctx.shadowColor = isLightInk ? 'rgba(0, 0, 0, 0.36)' : 'rgba(255, 255, 255, 0.48)';
    ctx.shadowBlur = Math.max(4, 12 * scale);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, 2 * scale);
  } else {
    ctx.shadowColor = isLightInk ? 'rgba(0, 0, 0, 0.68)' : 'rgba(255, 255, 255, 0.78)';
    ctx.shadowBlur = Math.max(8, 24 * scale);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(2, 4 * scale);
  }
}

function isLightColorHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6 && clean.length !== 3) return true;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return true;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}

// বাংলা যুক্তবর্ণ ও মাত্রা ঠিক রাখতে Grapheme-সচেতন লাইন র‍্যাপিং
function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const SegmenterCtor = (Intl as unknown as {
      Segmenter: new (locale: string, opts: { granularity: string }) => {
        segment: (s: string) => Iterable<{ segment: string }>;
      };
    }).Segmenter;
    const segmenter = new SegmenterCtor('bn', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = word;
        } else {
          let chunk = '';
          for (const g of splitGraphemes(word)) {
            if (ctx.measureText(chunk + g).width <= maxWidth) {
              chunk += g;
            } else {
              if (chunk) lines.push(chunk);
              chunk = g;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

function drawWatermarks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: BackgroundTheme,
  brandKit: BrandKitState,
  logoImage: HTMLImageElement | null,
  textColorOverride?: string | null,
  textShadow: TextShadowStrength = 'none'
) {
  const scale = width / 1080;
  const marginX = 76 * scale;
  const marginY = 68 * scale;
  const activeColor = textColorOverride || theme.textColor;

  let logoRect: { x: number; y: number; w: number; h: number; pos: WatermarkPosition } | null =
    null;

  if (brandKit.showLogo && logoImage && logoImage.naturalWidth > 0) {
    const targetSize = brandKit.logoSize * scale;
    const aspect = logoImage.naturalWidth / logoImage.naturalHeight;
    let drawW = targetSize;
    let drawH = targetSize;
    if (aspect >= 1) {
      drawH = targetSize / aspect;
    } else {
      drawW = targetSize * aspect;
    }

    let x = marginX;
    let y = marginY;

    if (brandKit.logoPosition.endsWith('center')) {
      x = (width - drawW) / 2;
    } else if (brandKit.logoPosition.endsWith('right')) {
      x = width - marginX - drawW;
    }

    if (brandKit.logoPosition.startsWith('bottom')) {
      y = height - marginY - drawH;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0.1, Math.min(1, brandKit.logoOpacity));
    ctx.drawImage(logoImage, x, y, drawW, drawH);
    ctx.restore();

    logoRect = { x, y, w: drawW, h: drawH, pos: brandKit.logoPosition };
  }

  const cleanHandle = brandKit.handleText.trim();
  if (brandKit.showHandle && cleanHandle) {
    ctx.save();
    const handleFontSize = Math.round(28 * scale);
    ctx.font = `500 ${handleFontSize}px "Anek Bangla", "Noto Sans Bengali", sans-serif`;
    ctx.fillStyle = activeColor;
    ctx.globalAlpha = Math.max(0.15, Math.min(1, brandKit.handleOpacity));
    if (textShadow !== 'none') {
      applyTextShadow(ctx, 'soft', activeColor, scale);
    }

    let x = marginX;
    let y = marginY + handleFontSize * 0.8;

    if (brandKit.handlePosition.endsWith('center')) {
      ctx.textAlign = 'center';
      x = width / 2;
    } else if (brandKit.handlePosition.endsWith('right')) {
      ctx.textAlign = 'right';
      x = width - marginX;
    } else {
      ctx.textAlign = 'left';
    }

    if (brandKit.handlePosition.startsWith('bottom')) {
      ctx.textBaseline = 'bottom';
      y = height - marginY;
    } else {
      ctx.textBaseline = 'top';
      y = marginY;
    }

    if (logoRect && logoRect.pos === brandKit.handlePosition) {
      const gap = 16 * scale;
      if (brandKit.handlePosition.startsWith('bottom')) {
        y = logoRect.y - gap;
      } else {
        y = logoRect.y + logoRect.h + gap;
      }
    }

    ctx.fillText(cleanHandle, x, y);
    ctx.restore();
  }
}

export function renderQuoteCard({
  ctx,
  width,
  height,
  caption,
  attribution,
  theme,
  typography,
  settings,
  brandKit,
  logoImage,
  backgroundImage = null,
}: RenderCardInput) {
  ctx.clearRect(0, 0, width, height);
  const hasCustomImage = Boolean(backgroundImage && backgroundImage.naturalWidth > 0);
  const hasVisualOrImage = hasCustomImage || Boolean(theme.scenePresetId);

  drawBackground(ctx, width, height, theme, 0.25, false, backgroundImage);
  drawContrastScrim(
    ctx,
    width,
    height,
    theme,
    settings.overlayMode,
    settings.overlayOpacity,
    hasVisualOrImage
  );

  const scale = width / 1080;
  const paddingX = 112 * scale;
  const maxTextWidth = width - paddingX * 2;
  const maxContentHeight = height * 0.62;
  const primaryTextColor =
    settings.customTextColor || (hasCustomImage ? '#FFFFFF' : theme.textColor);
  const accentResolved = settings.customTextColor
    ? isLightColorHex(settings.customTextColor)
      ? '#5EEAD4'
      : '#385454'
    : theme.accentColor;

  const displayCaption =
    caption.trim() || 'আপনার কোট কার্ড দেখতে এখানে একটি বাংলা ক্যাপশন লিখুন বা নির্বাচন করুন।';

  let fontSize = settings.fontSize * scale;
  let lines: string[] = [];
  let lineHeight = fontSize * typography.lineHeightRatio;

  for (let attempt = 0; attempt < 18; attempt++) {
    ctx.font = `${typography.fontWeight} ${fontSize}px ${typography.fontFamily}`;
    lines = wrapLines(ctx, displayCaption, maxTextWidth);
    lineHeight = fontSize * typography.lineHeightRatio;
    const totalHeight = lines.length * lineHeight;
    if (totalHeight <= maxContentHeight || fontSize <= 24 * scale) {
      break;
    }
    fontSize *= 0.92;
  }

  const blockHeight = lines.length * lineHeight;
  const hasAttribution = attribution.trim().length > 0;
  const attrFontSize = Math.max(22 * scale, fontSize * 0.54);
  const dividerGap = settings.showDivider ? 36 * scale : 0;
  const attrHeight = hasAttribution
    ? attrFontSize * 1.6 + dividerGap
    : settings.showDivider
      ? 32 * scale
      : 0;

  const totalVerticalSpan = blockHeight + attrHeight;
  const startY = (height - totalVerticalSpan) / 2;

  if (settings.showQuoteMark) {
    ctx.save();
    const qSize = Math.round(92 * scale);
    ctx.font = `600 ${qSize}px "Noto Serif Bengali", Georgia, serif`;
    ctx.fillStyle = accentResolved;
    ctx.globalAlpha = 0.48;
    ctx.textBaseline = 'alphabetic';
    if (settings.textAlign === 'center') {
      ctx.textAlign = 'center';
      ctx.fillText('“', width / 2, startY - 22 * scale);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('“', paddingX, startY - 22 * scale);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.font = `${typography.fontWeight} ${fontSize}px ${typography.fontFamily}`;
  ctx.fillStyle = primaryTextColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = settings.textAlign === 'center' ? 'center' : 'left';
  applyTextShadow(ctx, settings.textShadow, primaryTextColor, scale);
  const textX = settings.textAlign === 'center' ? width / 2 : paddingX;

  lines.forEach((line, idx) => {
    ctx.fillText(line, textX, startY + idx * lineHeight);
  });
  ctx.restore();

  let cursorY = startY + blockHeight;

  if (settings.showDivider) {
    cursorY += 28 * scale;
    const lineW = 84 * scale;
    const lineX = settings.textAlign === 'center' ? (width - lineW) / 2 : paddingX;
    ctx.save();
    ctx.fillStyle = accentResolved;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(lineX, cursorY, lineW, Math.max(2, 3 * scale));
    ctx.restore();
    cursorY += 26 * scale;
  } else if (hasAttribution) {
    cursorY += 26 * scale;
  }

  if (hasAttribution) {
    ctx.save();
    ctx.font = `500 ${attrFontSize}px "Anek Bangla", "Noto Sans Bengali", sans-serif`;
    ctx.fillStyle = settings.customTextColor
      ? primaryTextColor
      : hasCustomImage
        ? '#E2E8F0'
        : theme.mutedColor;
    ctx.globalAlpha = 0.92;
    ctx.textBaseline = 'top';
    ctx.textAlign = settings.textAlign === 'center' ? 'center' : 'left';
    applyTextShadow(ctx, settings.textShadow, primaryTextColor, scale);
    ctx.fillText(attribution.trim(), textX, cursorY);
    ctx.restore();
  }

  drawWatermarks(
    ctx,
    width,
    height,
    theme,
    brandKit,
    logoImage,
    primaryTextColor,
    settings.textShadow
  );
}

const PARTICLE_SEEDS = Array.from({ length: 18 }, (_, i) => ({
  x: ((i * 73 + 19) % 100) / 100,
  y: ((i * 41 + 37) % 100) / 100,
  r: 1.8 + (i % 4) * 1.1,
  speed: 0.4 + (i % 5) * 0.18,
  alpha: 0.14 + (i % 3) * 0.09,
}));

export function renderReelFrame({
  ctx,
  width,
  height,
  caption,
  attribution,
  theme,
  typography,
  settings,
  brandKit,
  logoImage,
  backgroundImage = null,
  progress,
}: RenderReelFrameInput) {
  ctx.clearRect(0, 0, width, height);
  const hasCustomImage = Boolean(backgroundImage && backgroundImage.naturalWidth > 0);
  const hasVisualOrImage = hasCustomImage || Boolean(theme.scenePresetId);

  drawBackground(ctx, width, height, theme, progress, true, backgroundImage);
  drawContrastScrim(
    ctx,
    width,
    height,
    theme,
    settings.overlayMode,
    settings.overlayOpacity,
    hasVisualOrImage
  );

  const scale = width / 1080;
  const clampedP = Math.max(0, Math.min(1, progress));
  const wave = Math.sin(clampedP * Math.PI * 2);
  const cosWave = Math.cos(clampedP * Math.PI * 2);

  const primaryTextColor =
    settings.customTextColor || (hasCustomImage ? '#FFFFFF' : theme.textColor);
  const isLightInk = isLightColorHex(primaryTextColor);
  const accentResolved = settings.customTextColor
    ? isLightInk
      ? '#5EEAD4'
      : '#385454'
    : theme.accentColor;

  ctx.save();
  if (settings.motionStyle === 'drift') {
    const gx = width * (0.5 + 0.24 * wave);
    const gy = height * (0.42 + 0.16 * cosWave);
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, width * 0.72);
    grad.addColorStop(0, theme.glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (settings.motionStyle === 'breathing') {
    const pulse = 0.58 + 0.2 * Math.sin(clampedP * Math.PI * 2);
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      0,
      width * 0.5,
      height * 0.48,
      width * pulse
    );
    grad.addColorStop(0, theme.glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (settings.motionStyle === 'horizon') {
    const sweepPos = -0.3 + clampedP * 1.6;
    const sx = width * sweepPos;
    const sy = height * (0.25 + clampedP * 0.5);
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, width * 0.85);
    grad.addColorStop(0, theme.glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    const gx = width * (0.5 + 0.16 * wave);
    const gy = height * (0.38 + 0.1 * cosWave);
    const glowRadius = width * (0.72 + 0.08 * Math.sin(clampedP * Math.PI * 2));
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowRadius);
    grad.addColorStop(0, theme.glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // পুরো সময়কাল জুড়ে হালকা শ্বাস-প্রশ্বাসের মতো অ্যাম্বিয়েন্ট আলো
  const ambientAlpha = 0.025 + 0.02 * (0.5 + 0.5 * Math.sin(clampedP * Math.PI * 4));
  const ambientGrad = ctx.createRadialGradient(
    width * (0.5 - 0.12 * cosWave),
    height * (0.52 + 0.08 * wave),
    0,
    width * 0.5,
    height * 0.5,
    width * 0.9
  );
  ambientGrad.addColorStop(
    0,
    theme.isDark
      ? `rgba(255, 255, 255, ${ambientAlpha.toFixed(4)})`
      : `rgba(78, 114, 114, ${ambientAlpha.toFixed(4)})`
  );
  ambientGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ambientGrad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  if (settings.showParticles) {
    ctx.save();
    ctx.fillStyle = accentResolved;
    for (const p of PARTICLE_SEEDS) {
      const py = ((p.y - clampedP * p.speed * 0.25 + 1) % 1) * height;
      const px = (p.x + Math.sin(clampedP * Math.PI * 2 + p.y * 6) * 0.025) * width;
      ctx.globalAlpha = p.alpha * (0.7 + 0.3 * Math.sin(clampedP * Math.PI * 4 + p.x * 10));
      ctx.beginPath();
      ctx.arc(px, py, p.r * scale * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const paddingX = 110 * scale;
  const maxTextWidth = width - paddingX * 2;
  const maxContentHeight = height * 0.54;
  const displayCaption =
    caption.trim() || 'আপনার রিল প্রিভিউ দেখতে এখানে একটি বাংলা ক্যাপশন লিখুন বা নির্বাচন করুন।';

  let fontSize = settings.fontSize * scale;
  let lines: string[] = [];
  let lineHeight = fontSize * typography.lineHeightRatio;

  for (let attempt = 0; attempt < 18; attempt++) {
    ctx.font = `${typography.fontWeight} ${fontSize}px ${typography.fontFamily}`;
    lines = wrapLines(ctx, displayCaption, maxTextWidth);
    lineHeight = fontSize * typography.lineHeightRatio;
    if (lines.length * lineHeight <= maxContentHeight || fontSize <= 26 * scale) {
      break;
    }
    fontSize *= 0.92;
  }

  const blockHeight = lines.length * lineHeight;
  const hasAttribution = attribution.trim().length > 0;
  const attrFontSize = Math.max(24 * scale, fontSize * 0.52);
  const totalVerticalSpan =
    blockHeight + (hasAttribution ? attrFontSize * 2.2 + 34 * scale : 24 * scale);

  const textScale =
    settings.motionStyle === 'breathing'
      ? 1 + 0.016 * Math.sin(clampedP * Math.PI * 2)
      : 1;

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(textScale, textScale);
  ctx.translate(-width / 2, -height / 2);

  const startY = (height - totalVerticalSpan) / 2;
  const textX = settings.textAlign === 'center' ? width / 2 : paddingX;

  ctx.font = `${typography.fontWeight} ${fontSize}px ${typography.fontFamily}`;
  ctx.fillStyle = primaryTextColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = settings.textAlign === 'center' ? 'center' : 'left';
  applyTextShadow(ctx, settings.textShadow, primaryTextColor, scale);

  lines.forEach((line, idx) => {
    let lineAlpha = 1;
    let offsetY = 0;

    if (settings.motionStyle === 'kinetic') {
      const staggerStart = idx * 0.05;
      const fadeSpan = 0.18;
      const t = Math.max(0, Math.min(1, (clampedP - staggerStart) / fadeSpan));
      const eased = 1 - Math.pow(1 - t, 3);
      lineAlpha = eased;
      offsetY = (1 - eased) * 26 * scale;
    } else {
      const intro = Math.min(1, clampedP / 0.08);
      lineAlpha = intro;
      offsetY = (1 - intro) * 14 * scale;
    }

    ctx.save();
    ctx.globalAlpha = lineAlpha;
    ctx.fillText(line, textX, startY + idx * lineHeight + offsetY);
    ctx.restore();
  });

  const attrAlpha =
    settings.motionStyle === 'kinetic'
      ? Math.max(0, Math.min(1, (clampedP - lines.length * 0.05) / 0.2))
      : Math.min(1, clampedP / 0.12);

  if (hasAttribution) {
    const divY = startY + blockHeight + 28 * scale;
    const divW = 72 * scale;
    const divX = settings.textAlign === 'center' ? (width - divW) / 2 : paddingX;

    ctx.save();
    ctx.globalAlpha = attrAlpha * 0.78;
    ctx.fillStyle = accentResolved;
    ctx.fillRect(divX, divY, divW, Math.max(2, 3 * scale));

    ctx.globalAlpha = attrAlpha * 0.92;
    ctx.font = `500 ${attrFontSize}px "Anek Bangla", "Noto Sans Bengali", sans-serif`;
    ctx.fillStyle = settings.customTextColor
      ? primaryTextColor
      : hasCustomImage
        ? '#E2E8F0'
        : theme.mutedColor;
    ctx.textBaseline = 'top';
    ctx.textAlign = settings.textAlign === 'center' ? 'center' : 'left';
    applyTextShadow(ctx, settings.textShadow, primaryTextColor, scale);
    ctx.fillText(attribution.trim(), textX, divY + 24 * scale);
    ctx.restore();
  }

  ctx.restore();

  drawWatermarks(
    ctx,
    width,
    height,
    theme,
    brandKit,
    logoImage,
    primaryTextColor,
    settings.textShadow
  );

  // নিচে মসৃণ প্রগ্রেস বার: ক্যাপশন অ্যানিমেশন শেষ হলেও পুরো দৈর্ঘ্য জুড়ে ফ্রেম পরিবর্তন নিশ্চিত করে
  const barHeight = Math.max(4, Math.round(6 * scale));
  const barY = height - barHeight;
  const fillWidth = Math.max(2 * scale, width * clampedP);

  ctx.save();
  ctx.fillStyle = isLightInk ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(0, barY, width, barHeight);

  ctx.globalAlpha = 0.92;
  ctx.fillStyle = accentResolved;
  ctx.fillRect(0, barY, fillWidth, barHeight);

  ctx.globalAlpha = 0.75;
  ctx.fillStyle = primaryTextColor;
  ctx.beginPath();
  ctx.arc(
    Math.min(width - barHeight * 0.6, fillWidth),
    barY + barHeight / 2,
    barHeight * 0.65,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();
}
