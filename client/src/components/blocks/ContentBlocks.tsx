import Markdown from 'react-markdown';
import { useUIStore } from '../../store/uiStore';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  ChevronDown,
  ChevronsUpDown,
  Code,
  Copy,
  FileText,
  Gauge,
  List,
  Quote,
  Star,
  User,
} from 'lucide-react';

export interface ContentBlockProps {
  isEditing?: boolean;
  sectionId?: string;
  [key: string]: unknown;
}

function readString(value: unknown, defaultValue = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return defaultValue;
}

function readBoolean(value: unknown, defaultValue = false): boolean {
  if (typeof value === 'boolean') return value;
  return defaultValue;
}

function readNumber(value: unknown, defaultValue: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return defaultValue;
}

function readOption<T extends string>(value: unknown, allowed: readonly T[], defaultValue: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : defaultValue;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildBoxStyle(
  padding: string,
  margin: string,
  backgroundColor?: string,
  textColor?: string,
): CSSProperties {
  const style: CSSProperties = {};
  if (padding) style.padding = padding;
  if (margin) style.margin = margin;
  if (backgroundColor) style.backgroundColor = backgroundColor;
  if (textColor) style.color = textColor;
  return style;
}

function EditorPlaceholder({ label }: { label: string }) {
  const vi = useUIStore((state) => state.language === 'vi');
  return (
    <div className="rounded-md border border-dashed border-current/25 px-4 py-3 text-sm opacity-60">
      {vi ? 'Nhập nội dung trong bảng thuộc tính' : label}
    </div>
  );
}

const RICH_TEXT_MAX_WIDTH: Record<string, string> = {
  none: 'max-w-none',
  sm: 'max-w-xl',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
};

const RICH_TEXT_FONT_SIZE: Record<string, string> = {
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
};

const RICH_TEXT_LINE_HEIGHT: Record<string, string> = {
  normal: 'leading-normal',
  relaxed: 'leading-relaxed',
  loose: 'leading-loose',
};

const TEXT_ALIGN_CLASS: Record<string, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function RichTextBlock(props: ContentBlockProps) {
  const isEditing = readBoolean(props.isEditing, false);
  const content = readString(props.content, '');
  const maxWidth = readOption(props.maxWidth, ['none', 'sm', 'md', 'lg', 'xl'] as const, 'none');
  const align = readOption(props.align, ['left', 'center', 'right'] as const, 'left');
  const fontSize = readOption(props.fontSize, ['sm', 'base', 'lg'] as const, 'base');
  const lineHeight = readOption(props.lineHeight, ['normal', 'relaxed', 'loose'] as const, 'relaxed');
  const textColor = readString(props.textColor);
  const linkColor = readString(props.linkColor);
  const backgroundColor = readString(props.backgroundColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const wrapperStyle = buildBoxStyle(padding, margin, backgroundColor, textColor);
  const widthMarginClass = align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : '';

  if (!content.trim()) {
    if (!isEditing) return null;
    return (
      <div style={wrapperStyle} className={`w-full ${RICH_TEXT_MAX_WIDTH[maxWidth]} ${widthMarginClass}`}>
        <EditorPlaceholder label="Rich text content" />
      </div>
    );
  }

  const rendered = (
    <Markdown
      skipHtml
      components={{
        a: ({ href, children }) => (
          <a
            href={isEditing ? undefined : href}
            className="underline"
            style={{ color: linkColor || undefined }}
          >
            {children}
          </a>
        ),
        img: ({ src, alt }) => (src ? <img src={src} alt={alt ?? ''} loading="lazy" /> : null),
      }}
    >
      {content}
    </Markdown>
  );

  return (
    <div
      style={wrapperStyle}
      className={`w-full space-y-4 break-words [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ms-5 [&_h1]:text-3xl [&_h2]:text-2xl [&_h3]:text-xl [&_pre]:overflow-auto [&_blockquote]:border-s-2 [&_blockquote]:ps-4 ${RICH_TEXT_MAX_WIDTH[maxWidth]} ${widthMarginClass} ${TEXT_ALIGN_CLASS[align]} ${RICH_TEXT_FONT_SIZE[fontSize]} ${RICH_TEXT_LINE_HEIGHT[lineHeight]}`}
    >
      {rendered}
    </div>
  );
}

interface ListItemData {
  text: string;
  description: string;
  checked: boolean;
}

function parseListItems(raw: unknown): ListItemData[] {
  if (!Array.isArray(raw)) return [];
  const result: ListItemData[] = [];
  for (const entry of raw) {
    if (isRecord(entry)) {
      result.push({
        text: readString(entry.text),
        description: readString(entry.description),
        checked: readBoolean(entry.checked, true),
      });
    } else if (typeof entry === 'string') {
      result.push({ text: entry, description: '', checked: true });
    }
  }
  return result;
}

const LIST_GAP_CLASS: Record<string, string> = {
  compact: 'gap-2',
  normal: 'gap-3',
  relaxed: 'gap-5',
};

const LIST_COLUMNS_CLASS: Record<string, string> = {
  '1': 'grid-cols-1',
  '2': 'grid-cols-1 sm:grid-cols-2',
  '3': 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
};

export function ListBlock(props: ContentBlockProps) {
  const isEditing = readBoolean(props.isEditing, false);
  const items = parseListItems(props.items);
  const variant = readOption(props.variant, ['bullet', 'numbered', 'check', 'none'] as const, 'bullet');
  const spacing = readOption(props.spacing, ['compact', 'normal', 'relaxed'] as const, 'normal');
  const columns = readOption(props.columns, ['1', '2', '3'] as const, '1');
  const dividers = readBoolean(props.dividers, false);
  const textColor = readString(props.textColor);
  const markerColor = readString(props.markerColor);
  const backgroundColor = readString(props.backgroundColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const wrapperStyle = buildBoxStyle(padding, margin, backgroundColor, textColor);

  if (items.length === 0) {
    if (!isEditing) return null;
    return (
      <div style={wrapperStyle}>
        <EditorPlaceholder label="List items" />
      </div>
    );
  }

  const ListTag = variant === 'numbered' ? 'ol' : 'ul';
  const showDividers = dividers && columns === '1';

  return (
    <div style={wrapperStyle} className="w-full">
      <ListTag
        className={`grid list-none p-0 ${LIST_COLUMNS_CLASS[columns]} ${showDividers ? 'gap-0 divide-y divide-current/10' : LIST_GAP_CLASS[spacing]}`}
      >
        {items.map((item, index) => (
          <li
            key={index}
            className={`flex items-start gap-3 ${showDividers ? (spacing === 'compact' ? 'py-2' : spacing === 'relaxed' ? 'py-4' : 'py-3') : ''}`}
          >
            {variant === 'bullet' && (
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-80"
                style={markerColor ? { backgroundColor: markerColor, opacity: 1 } : undefined}
              />
            )}

            {variant === 'numbered' && (
              <span
                aria-hidden="true"
                className="mt-0.5 min-w-[1.5rem] shrink-0 text-sm font-semibold tabular-nums opacity-80"
                style={markerColor ? { color: markerColor, opacity: 1 } : undefined}
              >
                {index + 1}.
              </span>
            )}

            {variant === 'check' && (
              <span
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  item.checked ? 'border-current/30 bg-current/10' : 'border-current/25 opacity-45'
                }`}
                style={
                  markerColor
                    ? {
                        borderColor: markerColor,
                        color: markerColor,
                        backgroundColor: item.checked ? `${markerColor}1A` : undefined,
                      }
                    : undefined
                }
              >
                {item.checked ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <span className="sr-only">Not completed</span>
                )}
              </span>
            )}

            <div className="min-w-0 flex-1">
              {item.text && <div className="text-base leading-snug">{item.text}</div>}
              {item.description && (
                <p className="mt-1 text-sm leading-relaxed opacity-75">{item.description}</p>
              )}
            </div>
          </li>
        ))}
      </ListTag>
    </div>
  );
}

const QUOTE_SIZE_CLASS: Record<string, string> = {
  sm: 'text-base leading-relaxed',
  md: 'text-lg leading-relaxed sm:text-xl',
  lg: 'text-xl leading-relaxed sm:text-2xl',
};

export function QuoteBlock(props: ContentBlockProps) {
  const isEditing = readBoolean(props.isEditing, false);
  const quote = readString(props.quote);
  const author = readString(props.author);
  const role = readString(props.role);
  const source = readString(props.source);
  const variant = readOption(props.variant, ['bordered', 'card', 'minimal'] as const, 'bordered');
  const align = readOption(props.align, ['left', 'center', 'right'] as const, 'left');
  const size = readOption(props.size, ['sm', 'md', 'lg'] as const, 'md');
  const showQuoteMark = readBoolean(props.showQuoteMark, true);
  const textColor = readString(props.textColor);
  const accentColor = readString(props.accentColor);
  const backgroundColor = readString(props.backgroundColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const hasAttribution = Boolean(author || role || source);

  const figureStyle: CSSProperties = {
    ...buildBoxStyle(padding, margin, backgroundColor, textColor),
  };

  if (variant === 'bordered' && accentColor) {
    if (align === 'right') {
      figureStyle.borderRightColor = accentColor;
    } else if (align === 'center') {
      figureStyle.borderTopColor = accentColor;
    } else {
      figureStyle.borderLeftColor = accentColor;
    }
  } else if (variant === 'card' && accentColor) {
    figureStyle.borderColor = accentColor;
  }

  if (!quote.trim() && !hasAttribution) {
    if (!isEditing) return null;
    return (
      <div style={figureStyle}>
        <EditorPlaceholder label="Quote content" />
      </div>
    );
  }

  const variantClass =
    variant === 'card'
      ? 'rounded-xl border border-current/15 bg-current/[0.03] p-6'
      : variant === 'bordered'
        ? align === 'right'
          ? 'border-r-4 border-current/30 pr-5 py-1'
          : align === 'center'
            ? 'border-t-2 border-current/30 pt-5'
            : 'border-l-4 border-current/30 pl-5 py-1'
        : 'py-2';

  const iconAlignClass = align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : '';

  return (
    <figure style={figureStyle} className={`w-full ${variantClass} ${TEXT_ALIGN_CLASS[align]}`}>
      {showQuoteMark && (
        <Quote
          aria-hidden="true"
          className={`mb-3 h-6 w-6 opacity-40 ${iconAlignClass}`}
          style={accentColor ? { color: accentColor, opacity: 0.85 } : undefined}
        />
      )}

      {quote && (
        <blockquote className={`whitespace-pre-line font-medium ${QUOTE_SIZE_CLASS[size]}`}>
          {quote}
        </blockquote>
      )}

      {hasAttribution && (
        <figcaption className="mt-4 text-sm opacity-80">
          {author && <span className="font-semibold opacity-100">{author}</span>}
          {role && (
            <span>
              {author ? ', ' : ''}
              {role}
            </span>
          )}
          {source && (
            <cite className="not-italic">
              {author || role ? ' — ' : ''}
              {source}
            </cite>
          )}
        </figcaption>
      )}
    </figure>
  );
}

export function CodeBlock(props: ContentBlockProps) {
  const isEditing = readBoolean(props.isEditing, false);
  const code = readString(props.code);
  const language = readString(props.language, 'text');
  const filename = readString(props.filename);
  const showLineNumbers = readBoolean(props.showLineNumbers, true);
  const showCopyButton = readBoolean(props.showCopyButton, true);
  const wrapLines = readBoolean(props.wrapLines, false);
  const theme = readOption(props.theme, ['dark', 'light'] as const, 'dark');
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const vi = useUIStore((state) => state.language === 'vi');
  const [copyError, setCopyError] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!code) return;
    try {
      setCopyError(false);
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    } catch {
      setCopyError(true);
    }
  };

  const outerStyle = buildBoxStyle(padding, margin);

  if (!code && !filename) {
    if (!isEditing) return null;
    return (
      <div style={outerStyle}>
        <EditorPlaceholder label="Code snippet" />
      </div>
    );
  }

  const isDark = theme === 'dark';
  const lines = code.replace(/\r\n?/g, '\n').split('\n');
  const showHeader = Boolean(filename || (language && language !== 'text') || showCopyButton);

  return (
    <div style={outerStyle} className="w-full">
      <div
        className={`overflow-hidden rounded-lg border text-sm ${
          isDark ? 'border-zinc-800 bg-zinc-950 text-zinc-100' : 'border-zinc-200 bg-zinc-50 text-zinc-900'
        }`}
      >
        {showHeader && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs ${
              isDark
                ? 'border-zinc-800 bg-zinc-900/80 text-zinc-300'
                : 'border-zinc-200 bg-zinc-100/80 text-zinc-600'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              {filename && <span className="truncate font-mono font-medium">{filename}</span>}
              {language && language !== 'text' && (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono uppercase tracking-wide ${
                    isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200 text-zinc-700'
                  }`}
                >
                  {language}
                </span>
              )}
            </div>

            {showCopyButton && (
              <button
                type="button"
                disabled={isEditing || !code}
                onClick={handleCopy}
                aria-label={copied ? (vi ? 'Đã sao chép' : 'Code copied') : vi ? 'Sao chép mã' : 'Copy code'}
                className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-40 ${
                  isDark
                    ? 'hover:bg-zinc-800 focus-visible:ring-zinc-400 focus-visible:ring-offset-zinc-900'
                    : 'hover:bg-zinc-200 focus-visible:ring-zinc-500 focus-visible:ring-offset-zinc-100'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{vi ? 'Đã sao chép' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{vi ? 'Sao chép' : 'Copy'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {copyError && <span role="alert">{vi ? 'Không thể sao chép' : 'Copy failed'}</span>}
        <pre
          className={`m-0 overflow-x-auto p-4 font-mono text-xs leading-6 sm:text-sm ${
            wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
          }`}
        >
          <code data-language={language}>
            {showLineNumbers ? (
              <span className="grid grid-cols-[auto_1fr] gap-x-4">
                {lines.map((lineText, idx) => (
                  <span key={idx} className="contents">
                    <span
                      aria-hidden="true"
                      className={`select-none text-right tabular-nums ${
                        isDark ? 'text-zinc-500' : 'text-zinc-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className={wrapLines ? 'min-w-0 break-words' : 'min-w-0'}>
                      {lineText || '\u00A0'}
                    </span>
                  </span>
                ))}
              </span>
            ) : (
              code
            )}
          </code>
        </pre>
        <span className="sr-only" aria-live="polite">
          {copied ? (vi ? 'Đã sao chép mã' : 'Code copied to clipboard') : ''}
        </span>
      </div>
    </div>
  );
}

interface AccordionItemData {
  title: string;
  content: string;
}

function parseAccordionItems(raw: unknown): AccordionItemData[] {
  if (!Array.isArray(raw)) return [];
  const result: AccordionItemData[] = [];
  for (const entry of raw) {
    if (isRecord(entry)) {
      result.push({
        title: readString(entry.title),
        content: readString(entry.content),
      });
    }
  }
  return result;
}

export function AccordionBlock(props: ContentBlockProps) {
  const isEditing = readBoolean(props.isEditing, false);
  const sectionId = readString(props.sectionId);
  const vi = useUIStore((state) => state.language === 'vi');
  const items = parseAccordionItems(props.items).filter((item) => isEditing || item.title.trim());
  const allowMultiple = readBoolean(props.allowMultiple, false);
  const defaultOpenFirst = readBoolean(props.defaultOpenFirst, true);
  const variant = readOption(props.variant, ['bordered', 'separated', 'minimal'] as const, 'bordered');
  const textColor = readString(props.textColor);
  const accentColor = readString(props.accentColor);
  const backgroundColor = readString(props.backgroundColor);
  const borderColor = readString(props.borderColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const reactId = useId();
  const idPrefix = sectionId ? `${sectionId}-${reactId}` : reactId;

  const [openIndices, setOpenIndices] = useState<number[]>(() =>
    defaultOpenFirst && items.length > 0 ? [0] : [],
  );

  useEffect(() => {
    setOpenIndices(defaultOpenFirst && items.length > 0 ? [0] : []);
  }, [defaultOpenFirst, items.length]);

  const toggleIndex = (index: number) => {
    setOpenIndices((prev) => {
      const exists = prev.includes(index);
      if (exists) {
        return prev.filter((item) => item !== index);
      }
      return allowMultiple ? [...prev, index] : [index];
    });
  };

  const wrapperStyle = buildBoxStyle(padding, margin, undefined, textColor);
  const itemBorderStyle: CSSProperties = borderColor ? { borderColor } : {};
  const itemBgStyle: CSSProperties = backgroundColor ? { backgroundColor } : {};

  if (items.length === 0) {
    if (!isEditing) return null;
    return (
      <div style={wrapperStyle}>
        <EditorPlaceholder label="Accordion sections" />
      </div>
    );
  }

  const containerClass =
    variant === 'bordered'
      ? 'overflow-hidden rounded-lg border border-current/15 divide-y divide-current/15'
      : variant === 'separated'
        ? 'space-y-3'
        : 'divide-y divide-current/15';

  return (
    <div style={wrapperStyle} className="w-full">
      <div
        className={containerClass}
        style={variant === 'bordered' ? { ...itemBorderStyle, ...itemBgStyle } : undefined}
      >
        {items.map((item, index) => {
          const isOpen = openIndices.includes(index);
          const triggerId = `${idPrefix}-trigger-${index}`;
          const panelId = `${idPrefix}-panel-${index}`;
          const itemClass =
            variant === 'separated' ? 'overflow-hidden rounded-lg border border-current/15' : '';

          return (
            <div
              key={index}
              className={itemClass}
              style={
                variant === 'separated'
                  ? { ...itemBorderStyle, ...itemBgStyle }
                  : variant === 'minimal'
                    ? itemBorderStyle
                    : undefined
              }
            >
              <h3 className="m-0">
                <button
                  type="button"
                  id={triggerId}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  disabled={isEditing}
                  onClick={() => toggleIndex(index)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-base font-medium transition-colors hover:bg-current/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current/40"
                >
                  <span className="min-w-0 flex-1">
                    {item.title || (vi ? 'Nhập tiêu đề' : 'Enter title')}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    style={accentColor ? { color: accentColor } : undefined}
                  />
                </button>
              </h3>

              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                hidden={!isOpen}
                className="px-4 pb-4 pt-1 text-sm leading-relaxed opacity-85"
              >
                {item.content ? (
                  <div className="whitespace-pre-line">{item.content}</div>
                ) : isEditing ? (
                  <span className="italic opacity-60">{vi ? 'Nhập nội dung' : 'Section content'}</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const PROGRESS_HEIGHT_CLASS: Record<string, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
};

export function ProgressBlock(props: ContentBlockProps) {
  const label = readString(props.label);
  const rawValue = readNumber(props.value, 0);
  const rawMax = readNumber(props.max, 100);
  const showValue = readBoolean(props.showValue, true);
  const valueFormat = readOption(props.valueFormat, ['percent', 'fraction', 'value'] as const, 'percent');
  const size = readOption(props.size, ['sm', 'md', 'lg'] as const, 'md');
  const rounded = readBoolean(props.rounded, true);
  const striped = readBoolean(props.striped, false);
  const barColor = readString(props.barColor);
  const trackColor = readString(props.trackColor);
  const textColor = readString(props.textColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const safeMax = Math.max(1, rawMax);
  const safeValue = Math.min(safeMax, Math.max(0, rawValue));
  const percent = Math.round((safeValue / safeMax) * 100);

  const formattedValue =
    valueFormat === 'fraction'
      ? `${safeValue}/${safeMax}`
      : valueFormat === 'value'
        ? `${safeValue}`
        : `${percent}%`;

  const wrapperStyle = buildBoxStyle(padding, margin, undefined, textColor);
  const radiusClass = rounded ? 'rounded-full' : 'rounded-none';

  const fillStyle: CSSProperties = {
    width: `${(safeValue / safeMax) * 100}%`,
    backgroundColor: barColor || 'currentColor',
  };

  if (striped) {
    fillStyle.backgroundImage =
      'repeating-linear-gradient(45deg, rgba(255,255,255,0.2) 0, rgba(255,255,255,0.2) 8px, transparent 8px, transparent 16px)';
  }

  return (
    <div style={wrapperStyle} className="w-full">
      {(label || showValue) && (
        <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
          {label ? <span className="font-medium">{label}</span> : <span />}
          {showValue && (
            <span className="shrink-0 font-medium tabular-nums opacity-80">{formattedValue}</span>
          )}
        </div>
      )}

      <div
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={safeValue}
        aria-valuetext={formattedValue}
        className={`w-full overflow-hidden bg-current/15 ${PROGRESS_HEIGHT_CLASS[size]} ${radiusClass}`}
        style={trackColor ? { backgroundColor: trackColor } : undefined}
      >
        <div className={`h-full transition-all duration-300 ${radiusClass}`} style={fillStyle} />
      </div>
    </div>
  );
}

const RATING_ICON_CLASS: Record<string, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

const FLEX_ALIGN_CLASS: Record<string, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

export function RatingBlock(props: ContentBlockProps) {
  const rawValue = readNumber(props.value, 0);
  const rawMax = readNumber(props.max, 5);
  const label = readString(props.label);
  const reviewCount = readString(props.reviewCount);
  const showValue = readBoolean(props.showValue, true);
  const size = readOption(props.size, ['sm', 'md', 'lg'] as const, 'md');
  const align = readOption(props.align, ['left', 'center', 'right'] as const, 'left');
  const activeColor = readString(props.activeColor) || '#f59e0b';
  const inactiveColor = readString(props.inactiveColor) || '#d4d4d8';
  const textColor = readString(props.textColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const safeMax = Math.min(10, Math.max(1, Math.round(rawMax)));
  const safeValue = Math.min(safeMax, Math.max(0, rawValue));
  const displayValue = Number.isInteger(safeValue) ? String(safeValue) : safeValue.toFixed(1);

  const vi = useUIStore((state) => state.language === 'vi');
  const ariaLabel = [
    label || (vi ? 'Đánh giá' : 'Rating'),
    displayValue,
    vi ? 'trên' : 'out of',
    safeMax,
  ].join(' ');

  const wrapperStyle = buildBoxStyle(padding, margin, undefined, textColor);
  const starSizeClass = RATING_ICON_CLASS[size];

  return (
    <div style={wrapperStyle} className="w-full">
      <div className={`flex flex-wrap items-center gap-2 ${FLEX_ALIGN_CLASS[align]}`}>
        {label && <span className="text-sm font-medium">{label}</span>}

        <div role="img" aria-label={ariaLabel} className="inline-flex items-center gap-0.5">
          {Array.from({ length: safeMax }, (_, index) => {
            const fillRatio = Math.min(1, Math.max(0, safeValue - index));
            return (
              <span key={index} className={`relative inline-block shrink-0 ${starSizeClass}`}>
                <Star
                  aria-hidden="true"
                  className={starSizeClass}
                  style={{ color: inactiveColor, fill: inactiveColor }}
                />
                {fillRatio > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 overflow-hidden"
                    style={{ width: `${fillRatio * 100}%` }}
                  >
                    <Star className={starSizeClass} style={{ color: activeColor, fill: activeColor }} />
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {showValue && (
          <span className="text-sm font-semibold tabular-nums">
            {displayValue}
            <span className="font-normal opacity-65">/{safeMax}</span>
          </span>
        )}

        {reviewCount && <span className="text-sm opacity-75">{reviewCount}</span>}
      </div>
    </div>
  );
}

const AVATAR_SIZE_CLASS: Record<string, { box: string; text: string; icon: string; dot: string }> = {
  sm: { box: 'h-9 w-9', text: 'text-xs', icon: 'h-4 w-4', dot: 'h-2.5 w-2.5' },
  md: { box: 'h-12 w-12', text: 'text-sm', icon: 'h-5 w-5', dot: 'h-3 w-3' },
  lg: { box: 'h-16 w-16', text: 'text-base', icon: 'h-7 w-7', dot: 'h-3.5 w-3.5' },
  xl: { box: 'h-24 w-24', text: 'text-xl', icon: 'h-10 w-10', dot: 'h-4 w-4' },
};

const AVATAR_SHAPE_CLASS: Record<string, string> = {
  circle: 'rounded-full',
  rounded: 'rounded-xl',
  square: 'rounded-none',
};

const AVATAR_STATUS_COLOR: Record<string, string> = {
  online: '#22c55e',
  away: '#f59e0b',
  busy: '#ef4444',
  offline: '#9ca3af',
};

export function AvatarBlock(props: ContentBlockProps) {
  const url = readString(props.url);
  const safeSrc = /^(https?:\/\/|\/(?!\/))/i.test(url) && !/[\\\s]/.test(url) ? url : '';
  const alt = readString(props.alt);
  const initialsProp = readString(props.initials);
  const name = readString(props.name);
  const subtitle = readString(props.subtitle);
  const size = readOption(props.size, ['sm', 'md', 'lg', 'xl'] as const, 'md');
  const shape = readOption(props.shape, ['circle', 'rounded', 'square'] as const, 'circle');
  const align = readOption(props.align, ['left', 'center', 'right'] as const, 'left');
  const showBorder = readBoolean(props.showBorder, false);
  const status = readOption(props.status, ['none', 'online', 'away', 'busy', 'offline'] as const, 'none');
  const backgroundColor = readString(props.backgroundColor);
  const textColor = readString(props.textColor);
  const borderColor = readString(props.borderColor);
  const padding = readString(props.padding);
  const margin = readString(props.margin);

  const sizeTokens = AVATAR_SIZE_CLASS[size];
  const shapeClass = AVATAR_SHAPE_CLASS[shape];
  const initials = initialsProp.trim().slice(0, 3);
  if (!safeSrc && (url || !initials) && !props.isEditing && !name && !subtitle) return null;
  const wrapperStyle = buildBoxStyle(padding, margin, undefined, textColor);
  const avatarStyle: CSSProperties = {};
  if (backgroundColor) avatarStyle.backgroundColor = backgroundColor;
  if (showBorder && borderColor) avatarStyle.borderColor = borderColor;

  return (
    <div style={wrapperStyle} className="w-full">
      <div className={`flex items-center gap-3 ${FLEX_ALIGN_CLASS[align]}`}>
        <div className="relative inline-flex shrink-0">
          <div
            style={avatarStyle}
            className={`relative flex items-center justify-center overflow-hidden bg-current/10 font-semibold select-none ${sizeTokens.box} ${shapeClass} ${
              showBorder ? 'border-2 border-current/25' : ''
            }`}
          >
            {safeSrc ? (
              <img
                src={safeSrc}
                alt={alt || name || 'Avatar'}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : !url && initials ? (
              <span role="img" aria-label={alt || name || initials} className={sizeTokens.text}>
                {initials}
              </span>
            ) : props.isEditing ? (
              <User aria-label={alt || name || 'Avatar'} className={`${sizeTokens.icon} opacity-60`} />
            ) : null}
          </div>

          {status !== 'none' && (
            <span
              role="status"
              aria-label={`Status: ${status}`}
              className={`absolute bottom-0 right-0 block rounded-full ring-2 ring-white dark:ring-zinc-950 ${sizeTokens.dot}`}
              style={{ backgroundColor: AVATAR_STATUS_COLOR[status] }}
            />
          )}
        </div>

        {(name || subtitle) && (
          <div className="min-w-0">
            {name && <div className="truncate text-sm font-semibold sm:text-base">{name}</div>}
            {subtitle && <div className="truncate text-xs opacity-75 sm:text-sm">{subtitle}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export const contentViews = {
  'rich-text': { component: RichTextBlock, Icon: FileText },
  list: { component: ListBlock, Icon: List },
  quote: { component: QuoteBlock, Icon: Quote },
  code: { component: CodeBlock, Icon: Code },
  accordion: { component: AccordionBlock, Icon: ChevronsUpDown },
  progress: { component: ProgressBlock, Icon: Gauge },
  rating: { component: RatingBlock, Icon: Star },
  avatar: { component: AvatarBlock, Icon: User },
};
