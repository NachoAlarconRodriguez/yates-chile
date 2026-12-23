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

export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    className={`fill-current shrink-0 ${className}`}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M12.004 2C6.48 2 2 6.48 2 12a9.92 9.92 0 0 0 1.54 5.3L2 22l4.83-1.27A9.97 9.97 0 0 0 12.004 22c5.52 0 10-4.48 10-10s-4.48-10-10-10zm5.27 13.91c-.24.66-1.38 1.27-1.93 1.35-.49.07-1.12.1-3.23-.77a11.16 11.16 0 0 1-4.84-4.25c-.84-1.12-1.34-2.43-1.34-3.8 0-1.39.73-2.07.97-2.33.24-.26.49-.33.66-.33.17 0 .34.01.49.02.16.01.37-.06.58.45.22.52.74 1.8.8 1.93.07.13.11.28.02.46-.09.18-.14.28-.28.45-.14.17-.3.38-.43.51-.15.15-.31.32-.13.63.18.31.81 1.33 1.74 2.16.93.83 1.71 1.09 1.95 1.21.24.12.38.1.52-.06.14-.16.61-.71.77-.95.16-.24.33-.2.55-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.58-.18 1.24z" />
  </svg>
);
