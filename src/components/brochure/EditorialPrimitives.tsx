import React from 'react';

export const RichTextSegments: React.FC<{
  segments: Array<{ text: string; bold?: boolean }>;
  boldClassName?: string;
}> = ({ segments, boldClassName = 'font-semibold' }) => (
  <>
    {segments.map((seg, idx) =>
      seg.bold ? (
        <strong key={idx} className={boldClassName}>
          {seg.text}
        </strong>
      ) : (
        <React.Fragment key={idx}>{seg.text}</React.Fragment>
      )
    )}
  </>
);

export const SectionEyebrow: React.FC<{
  text: string;
  theme?: 'light' | 'dark';
  className?: string;
}> = ({ text, theme = 'light', className = '' }) => {
  const accentColor = theme === 'dark' ? 'text-[#c8a97e]' : 'text-[#8e6b3e]';
  const lineBg = theme === 'dark' ? 'bg-[#c8a97e]' : 'bg-[#8e6b3e]';

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <span className={`inline-block w-5 h-[1.5px] shrink-0 ${lineBg}`} aria-hidden="true" />
      <span className={`brochure-eyebrow ${accentColor}`}>{text}</span>
    </div>
  );
};

export const EditorialHeadline: React.FC<{
  light: string;
  bold: string;
  as?: 'h1' | 'h2' | 'h3';
  inline?: boolean;
  theme?: 'light' | 'dark';
  sizeClass?: string;
  className?: string;
}> = ({
  light,
  bold,
  as = 'h2',
  inline = false,
  theme = 'light',
  sizeClass = 'text-4xl sm:text-5xl lg:text-[3.25rem]',
  className = '',
}) => {
  const Tag = as;
  const textColor = theme === 'dark' ? 'text-white' : 'text-[#142537]';

  return (
    <Tag className={`brochure-display ${textColor} ${sizeClass} leading-[1.03] ${className}`}>
      <span className="brochure-display-light">{light}</span>
      {inline ? ' ' : <br />}
      <span className="brochure-display-black">{bold}</span>
    </Tag>
  );
};

export const GhostNumber: React.FC<{
  value: string;
  theme?: 'light' | 'dark';
  className?: string;
}> = ({ value, theme = 'light', className = '' }) => (
  <span
    aria-hidden="true"
    className={`brochure-ghost-num text-5xl sm:text-6xl lg:text-[4.25rem] ${
      theme === 'dark' ? 'text-white/15' : 'text-[#142537]/18'
    } ${className}`}
  >
    {value}
  </span>
);

export const NauticalBarcode: React.FC<{ className?: string }> = ({ className = '' }) => {
  const bars = [2, 1, 3, 1, 1, 2, 1, 4, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 2];
  let x = 0;

  return (
    <svg
      viewBox="0 0 118 28"
      className={`h-7 w-auto ${className}`}
      aria-hidden="true"
      fill="currentColor"
    >
      {bars.map((w, i) => {
        const rect = <rect key={i} x={x} y={0} width={w * 2} height={28} />;
        x += (w + 1.15) * 2;
        return rect;
      })}
    </svg>
  );
};

export const SectionFooterBar: React.FC<{
  leftLabel: string;
  centerLabel?: string;
  folio: string;
  theme?: 'light' | 'dark';
  className?: string;
}> = ({ leftLabel, centerLabel, folio, theme = 'light', className = '' }) => {
  const mutedColor = theme === 'dark' ? 'text-white/45' : 'text-[#52606d]/75';
  const folioColor = theme === 'dark' ? 'text-white/85' : 'text-[#52606d]';

  return (
    <div
      className={`flex items-center justify-between gap-4 pt-6 text-[10px] sm:text-[11px] ${className}`}
    >
      <span className={`brochure-meta truncate ${mutedColor}`}>{leftLabel}</span>
      {centerLabel && (
        <span className={`brochure-meta hidden sm:inline-block shrink-0 ${mutedColor}`}>
          {centerLabel}
        </span>
      )}
      <span className={`brochure-display font-semibold text-sm sm:text-base shrink-0 ${folioColor}`}>
        {folio}
      </span>
    </div>
  );
};
