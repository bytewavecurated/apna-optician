import React from 'react';

/*
 * The Apna Optician lockup - THE supplied logo, not a hand-drawn stand-in.
 *
 * Assets produced at rebrand time from the supplied CorelDRAW files:
 *   /logo.svg        horizontal lockup (lens-pin mark + two-tone wordmark),
 *                    viewBox trimmed from the original A4 page canvas
 *   /favicon-192.png icon-only crop, transparent
 * The wordmark's two-tone fills ARE the brand palette (--brand derives from
 * them), so the image renders unchanged on light surfaces. On dark surfaces it
 * sits in a quiet light chip rather than being recolored - a supplied logo is
 * never "fixed" by hand; it is given the right frame.
 *
 * The old component API (variant/size/tagline/call-sites) is preserved so the
 * header, footer, seven login doors and the admin rail all switch together.
 */
export default function Logo({
  variant = 'onLight',
  size = 26,
  showWordmark = true,
  tagline = false,
  gap = 10,
  style,
}) {
  const isDark = variant === 'onDark';
  const height = Math.max(size * 0.95, 18);
  const subColor = isDark ? 'rgba(255,255,255,0.72)' : 'var(--text-secondary)';

  const mark = (
    <img
      src="/favicon-192.png"
      alt="Apna Optician"
      style={{
        height: isDark ? height : height,
        width: 'auto',
        display: 'block',
        flexShrink: 0,
        borderRadius: 8,
        // on dark, the chip keeps the mark legible without touching its colours
        ...(isDark
          ? { background: '#ffffff', padding: 3, boxSizing: 'content-box', marginLeft: -3, marginTop: -3 }
          : {}),
      }}
    />
  );

  if (!showWordmark) return <span style={{ display: 'inline-flex', ...style }}>{mark}</span>;

  return (
    <span
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: tagline ? 5 : 0,
        textDecoration: 'none',
        lineHeight: 1,
        ...style,
      }}
    >
      <span
        style={
          isDark
            ? { background: '#ffffff', padding: '7px 16px', borderRadius: 999, display: 'inline-flex' }
            : { display: 'inline-flex' }
        }
      >
        <img src="/logo.svg" alt="Apna Optician" style={{ height, width: 'auto', display: 'block' }} />
      </span>
    </span>
  );
}
