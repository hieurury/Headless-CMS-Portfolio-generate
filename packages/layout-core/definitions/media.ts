import type { BlockDefinition, FieldSchema } from '../types';

const media = { childRule: 'none', generate: false, category: 'media' } as const;
const title: FieldSchema = { type: 'string', label: 'Title', group: 'content', bindable: true };
const url: FieldSchema = {
  type: 'string',
  label: 'Media URL',
  placeholder: 'https://…',
  bindable: true,
};
const aspectRatio: FieldSchema = {
  type: 'select',
  label: 'Aspect Ratio',
  options: ['16/9', '4/3', '1/1', '3/4', '9/16'],
  responsive: true,
};
const player = {
  url,
  title,
  loop: { type: 'boolean', label: 'Loop' },
} satisfies Record<string, FieldSchema>;
const collection = {
  items: {
    type: 'array',
    label: 'Images',
    group: 'content',
    itemLabel: 'Image',
    itemSchema: {
      // Staged uploads address top-level fields only, not individual array entries.
      url: { type: 'string', label: 'Image URL', placeholder: 'https://…' },
      alt: { type: 'string', label: 'Alt Text' },
      caption: { type: 'string', label: 'Caption' },
    },
  },
  perView: {
    type: 'select',
    label: 'Images per row',
    group: 'layout',
    options: ['1', '2', '3', '4', '5', '6'],
    responsive: true,
  },
  gap: {
    type: 'select',
    label: 'Gap',
    options: ['0px', '4px', '8px', '12px', '16px', '24px', '32px'],
    responsive: true,
  },
  aspectRatio,
  objectFit: {
    type: 'select',
    label: 'Object Fit',
    options: ['cover', 'contain'],
    responsive: true,
  },
} satisfies Record<string, FieldSchema>;

export const mediaDefinitions = {
  video: {
    ...media,
    displayName: 'Video',
    description: 'Play a video file with native controls and a poster image.',
    keywords: ['mp4', 'webm', 'phim'],
    defaultProps: { url: '', title: '', poster: '', loop: false, aspectRatio: '16/9' },
    schema: { ...player, poster: { type: 'image', label: 'Poster', group: 'content' }, aspectRatio },
  },
  audio: {
    ...media,
    displayName: 'Audio',
    description: 'Play an audio file with native controls.',
    keywords: ['mp3', 'podcast', 'âm thanh'],
    defaultProps: { url: '', title: '', loop: false },
    schema: player,
  },
  gallery: {
    ...media,
    displayName: 'Gallery',
    description: 'Arrange images and captions in a responsive grid.',
    keywords: ['photos', 'grid', 'thư viện ảnh'],
    defaultProps: { items: [], perView: '3', gap: '12px', aspectRatio: '4/3', objectFit: 'cover' },
    schema: collection,
  },
  carousel: {
    ...media,
    displayName: 'Carousel',
    description: 'Browse images with arrows, pagination, swipe and optional autoplay.',
    keywords: ['slideshow', 'slider', 'trình chiếu'],
    defaultProps: {
      items: [],
      title: '',
      perView: '1',
      gap: '12px',
      aspectRatio: '16/9',
      objectFit: 'cover',
      autoplay: false,
      interval: 5,
    },
    schema: {
      ...collection,
      title,
      autoplay: { type: 'boolean', label: 'Autoplay' },
      interval: { type: 'number', label: 'Seconds per slide', min: 3, max: 60 },
    },
  },
  youtube: {
    ...media,
    displayName: 'YouTube',
    description: 'Embed a YouTube video using a watch, Shorts, embed or share URL.',
    keywords: ['video', 'youtube', 'nhúng'],
    defaultProps: { url: '', title: '', aspectRatio: '16/9' },
    schema: {
      url: { ...url, label: 'YouTube URL', placeholder: 'https://youtu.be/…' },
      title,
      aspectRatio,
    },
  },
  map: {
    ...media,
    displayName: 'Map',
    description: 'Embed a map using the src URL from Google Maps Share → Embed a map.',
    keywords: ['google maps', 'location', 'bản đồ'],
    defaultProps: { url: '', title: '', aspectRatio: '16/9' },
    schema: {
      url: { ...url, label: 'Google Maps embed URL', placeholder: 'https://www.google.com/maps/embed?pb=…' },
      title,
      aspectRatio,
    },
  },
} satisfies Record<string, BlockDefinition>;
