import type React from 'react';

type AlignX = 'left' | 'center' | 'right';
type AlignY = 'top' | 'middle' | 'bottom';

const JUSTIFY_MAP: Record<AlignX, string> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
};
const ALIGN_ITEMS_MAP: Record<AlignY, string> = {
  top: 'flex-start',
  middle: 'center',
  bottom: 'flex-end',
};

export interface ImageBlockProps {
  url?: string;
  alt?: string;
  aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '3/4';
  objectFit?: 'cover' | 'contain' | 'fill';
  filter?: 'none' | 'grayscale' | 'sepia' | 'blur';
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  alignX?: AlignX;
  alignY?: AlignY;
  textColor?: string;
  backgroundColor?: string;
  sectionId?: string;
  [key: string]: unknown;
}

export const ASPECT_RATIO_MAP: Record<string, string> = {
  auto: 'auto',
  '16/9': '16 / 9',
  '4/3': '4 / 3',
  '1/1': '1 / 1',
  '3/4': '3 / 4',
};

export const RADIUS_MAP: Record<string, string> = {
  none: '',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
};

const FILTER_MAP: Record<string, string> = {
  none: '',
  grayscale: 'grayscale hover:grayscale-0 transition-all duration-300',
  sepia: 'sepia hover:sepia-0 transition-all duration-300',
  blur: 'blur-sm hover:blur-0 transition-all duration-300',
};

export const ImageBlock: React.FC<ImageBlockProps> = ({
  url = '',
  alt = 'Image',
  aspectRatio = 'auto',
  objectFit = 'cover',
  filter = 'none',
  borderRadius = 'md',
  alignX = 'center',
  alignY = 'middle',
  textColor,
  backgroundColor,
  sectionId,
}) => {
  if (!url) return null;
  const radiusClass = RADIUS_MAP[borderRadius] ?? 'rounded-md';
  const ratioStyle = ASPECT_RATIO_MAP[aspectRatio] ?? 'auto';
  const filterClass = FILTER_MAP[filter] ?? '';

  const outerStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    display: 'flex',
    justifyContent: JUSTIFY_MAP[alignX] ?? 'center',
    alignItems: ALIGN_ITEMS_MAP[alignY] ?? 'center',
    backgroundColor: backgroundColor,
    color: textColor,
  };

  // ── Image ────────────────────────────────────────────────────────────────
  return (
    <div id={sectionId} className="cms-block-wrapper relative group" style={outerStyle}>
      <div className="w-full flex relative" style={{ justifyContent: JUSTIFY_MAP[alignX] ?? 'center' }}>
        <img
          data-cms-field="url"
          src={url}
          alt={alt}
          className={`max-w-full ${radiusClass} ${filterClass}`}
          style={{
            aspectRatio: ratioStyle !== 'auto' ? ratioStyle : undefined,
            objectFit,
            width: '100%',
            height: ratioStyle !== 'auto' ? '100%' : 'auto',
          }}
        />
      </div>
    </div>
  );
};
