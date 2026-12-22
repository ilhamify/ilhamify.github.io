export type StudioTab = 'captions' | 'card' | 'reel';

export type CaptionCategory = 'islamic' | 'motivational';

export type CategoryFilter = 'all' | CaptionCategory | 'saved';

export type IslamicSubTopic =
  | 'sabr'
  | 'shukr'
  | 'tawakkul'
  | 'tawbah'
  | 'quran_salah'
  | 'life_akhirah';

export type MotivationalSubTopic =
  | 'confidence'
  | 'hardwork'
  | 'resilience'
  | 'goals'
  | 'discipline'
  | 'positivity';

export type CaptionSubTopic = 'all' | IslamicSubTopic | MotivationalSubTopic;

export interface CaptionItem {
  id: string;
  category: CaptionCategory;
  subTopic: IslamicSubTopic | MotivationalSubTopic;
  text: string;
  attribution: string;
  hashtags?: string[];
}

export type AspectRatioId = '1:1' | '4:5' | '9:16';

export interface AspectRatioSpec {
  id: AspectRatioId;
  label: string;
  sublabel: string;
  width: number;
  height: number;
}

export type TypographyPresetId = 'hind' | 'serif' | 'baloo' | 'anek';

export interface TypographyPreset {
  id: TypographyPresetId;
  name: string;
  fontFamily: string;
  fontWeight: number;
  lineHeightRatio: number;
}

export type BackgroundCategory =
  | 'solid'
  | 'gradient'
  | 'sky'
  | 'nature'
  | 'mosque'
  | 'pattern'
  | 'wisdom';

export type VisualSceneId =
  | 'sky-fajr-clouds'
  | 'sky-daylight-breeze'
  | 'sky-twilight-horizon'
  | 'sky-night-crescent'
  | 'sky-golden-dawn-clouds'
  | 'sky-soft-dusk-drift'
  | 'sky-serene-white-clouds'
  | 'sky-deep-starry-night'
  | 'nature-misty-hills'
  | 'nature-calm-lake'
  | 'nature-botanical-sage'
  | 'nature-rain-forest'
  | 'nature-raindrops-leaf'
  | 'nature-misty-valley'
  | 'nature-river-shore'
  | 'nature-desert-dunes'
  | 'mosque-fajr-dome'
  | 'mosque-golden-arch'
  | 'mosque-midnight-crescent'
  | 'mosque-ivory-arch'
  | 'mosque-minimal-silhouette'
  | 'mosque-fajr-courtyard'
  | 'mosque-evening-lamp'
  | 'pattern-islamic-geometry'
  | 'pattern-crescent-star-frame'
  | 'wisdom-open-book-glow'
  | 'wisdom-first-sunrise'
  | 'wisdom-horizon-path';

export type OverlayMode = 'auto' | 'dark' | 'light' | 'none';

export type TextShadowStrength = 'none' | 'soft' | 'strong';

export interface BackgroundTheme {
  id: string;
  name: string;
  category: BackgroundCategory;
  kind: 'solid' | 'gradient' | 'radial';
  colors: string[];
  stops?: number[];
  angle?: number;
  ambientHighlight?: {
    color: string;
    x: number;
    y: number;
    radius?: number;
  };
  scenePresetId?: VisualSceneId;
  assetUrl?: string;
  defaultOverlay?: {
    mode: 'dark' | 'light';
    opacity: number;
  };
  textColor: string;
  mutedColor: string;
  accentColor: string;
  glowColor: string;
  isDark: boolean;
  isPremium?: boolean;
  isNew?: boolean;
}

export type WatermarkPosition =
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'top-left'
  | 'top-right';

export interface BrandKitState {
  handleText: string;
  showHandle: boolean;
  handlePosition: WatermarkPosition;
  handleOpacity: number;
  logoDataUrl: string | null;
  showLogo: boolean;
  logoPosition: WatermarkPosition;
  logoSize: number;
  logoOpacity: number;
}

export interface CardSettings {
  aspectRatio: AspectRatioId;
  themeId: string;
  typographyId: TypographyPresetId;
  fontSize: number;
  textAlign: 'center' | 'left';
  showQuoteMark: boolean;
  showDivider: boolean;
  customTextColor: string | null;
  customBgUrl: string | null;
  overlayMode: OverlayMode;
  overlayOpacity: number;
  textShadow: TextShadowStrength;
}

export type ReelMotionStyle = 'drift' | 'breathing' | 'kinetic' | 'horizon';

export type ReelDuration = 5 | 10 | 15;

export interface ReelSettings {
  themeId: string;
  typographyId: TypographyPresetId;
  motionStyle: ReelMotionStyle;
  duration: ReelDuration;
  fontSize: number;
  textAlign: 'center' | 'left';
  showParticles: boolean;
  resolution: '720p' | '1080p';
  customTextColor: string | null;
  customBgUrl: string | null;
  overlayMode: OverlayMode;
  overlayOpacity: number;
  textShadow: TextShadowStrength;
}
