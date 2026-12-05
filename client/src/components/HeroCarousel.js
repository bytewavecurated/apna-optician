import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { banners } from '../services/api';

/*
 * The home carousel, restored PROPERLY (owner: 'add the carousels again').
 *
 * Slide math: real campaign banners first (uploaded in admin — the only place
 * promo artwork may come from; fake fallbacks stay audit-banned), then three
 * brand slides that are true statements of what this store does, each linking
 * to a page that exists. Result: the strip never disappears, never lies, and
 * always has something to rotate.
 *
 * Sizing: fixed aspect frame (21/9 desktop, 16/10 phone), art `object-fit:
 * cover`, centred — the logo is never stretched; dots carry the position ring;
 * 4.2s advance, pause on hover/focus; arrows only when multiple cards show.
 */
const BRAND_SLIDES = [
  {
    _id: 'brand-frames',
    href: '/products',
    eyebrow: 'The catalogue',
    title: 'Frames from verified optical shops',
    body: 'Availability, colour stock and price are checked at placement — what you see can actually be bought.',
    accent: '#61b6b3',
  },
  {
    _id: 'brand-lenses',
    href: '/prescription',
    eyebrow: 'The optics',
    title: 'Lenses priced by the lab\u2019s own table',
    body: 'Progressive, blue-cut, photochromic — the same numbers on screen and in the workshop, captured on your order.',
    accent: '#0586c8',
  },
  {
    _id: 'brand-care',
    href: '/help',
    eyebrow: 'The promise',
    title: 'Tracked, invoiced, returnable',
    body: 'Live shipment tracking, GST invoices as standard, 7-day returns and a help desk that answers.',
    accent: '#fdd209',
  },
];

const styles = {
  section: { position: 'relative', background: '#0d2432', borderRadius: 'var(--radius-xl)', overflow: 'hidden' },
  viewport: { overflow: 'hidden' },
  track: { display: 'flex', transition: 'transform 0.55s cubic-bezier(0.22, 0.61, 0.36, 1)' },
  slide: { flexShrink: 0, padding: '0 6px', boxSizing: 'border-box' },
  slideBox: {
    display: 'block',
    position: 'relative',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    aspectRatio: '21 / 9',
    background: '#0a1b26',
  },
  image: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  brandBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 28,
    height: '100%',
    minHeight: 240,
    padding: 'clamp(20px, 4vw, 44px) clamp(22px, 5vw, 56px)',
    boxSizing: 'border-box',
    borderRadius: 'var(--radius-lg)',
    background: 'linear-gradient(118deg, #0b1f2b 0%, #123a55 46%, #0d6fa8 118%)',
    border: '1px solid rgba(255,255,255,0.09)',
    overflow: 'hidden',
    position: 'relative',
  },
  dots: { display: 'flex', gap: 7, justifyContent: 'center', padding: '14px 0 4px' },
  arrow: {
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    width: 40,
    height: 40,
    borderRadius: '999px',
    border: '1px solid rgba(255,255,255,0.22)',
    background: 'rgba(10, 24, 34, 0.62)',
    color: '#fff',
    display: 'grid',
    placeItems: 'center',
    cursor: 'pointer',
    zIndex: 3,
  },
};

export default function HeroCarousel() {
  const [bannerList, setBannerList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [perView, setPerView] = useState(1);

  useEffect(() => {
    const measure = () => setPerView(window.innerWidth < 900 ? 1 : 3);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    let alive = true;
    banners
      .getActive()
      .then((res) => {
        if (alive) setBannerList((res?.data?.banners || []).slice(0, 8));
      })
      .catch(() => {
        /* brand slides alone still fill the strip */
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const slides = [
    ...bannerList.map((b) => ({ kind: 'campaign', data: b, key: b._id })),
    ...BRAND_SLIDES.map((b) => ({ kind: 'brand', data: b, key: b._id })),
  ];

  const cards = perView === 1 ? 1 : Math.min(3, slides.length);
  const maxIndex = Math.max(0, slides.length - cards);
  const safeIndex = Math.min(index, maxIndex);

  const next = useCallback(() => setIndex((i) => (i >= maxIndex ? 0 : i + 1)), [maxIndex]);
  const prev = useCallback(() => setIndex((i) => (i <= 0 ? maxIndex : i - 1)), [maxIndex]);

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const t = setInterval(next, 4200);
    return () => clearInterval(t);
  }, [paused, next, slides.length]);

  useEffect(() => {
    if (index > maxIndex) setIndex(maxIndex);
  }, [index, maxIndex]);

  if (loading)
    return (
      <div
        style={{
          height: 'clamp(210px, 30vw, 360px)',
          background: 'var(--bg-subtle)',
          borderRadius: 'var(--radius-xl)',
        }}
      />
    );

  const slideWidth = 100 / cards;

  return (
    <section className="container" style={{ marginTop: 14 }} aria-label="Featured">
      <div
        style={styles.section}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div style={styles.viewport}>
          <div style={{ ...styles.track, transform: `translateX(-${safeIndex * slideWidth}%)` }}>
            {slides.map(({ kind, data, key }) =>
              kind === 'campaign' ? (
                <Link
                  to={data.linkUrl || '/products'}
                  key={key}
                  style={{ ...styles.slide, width: `${slideWidth}%` }}
                  aria-label={data.title}
                >
                  <span style={styles.slideBox}>
                    <img
                      src={
                        data.images?.desktop?.url ||
                        data.images?.tablet?.url ||
                        data.images?.mobile?.url ||
                        data.image ||
                        ''
                      }
                      alt={data.title}
                      style={styles.image}
                      className="hero-slide-image"
                      loading="lazy"
                    />
                  </span>
                </Link>
              ) : (
                <article className="hero-brand-slide" key={key} style={{ ...styles.slide, width: `${slideWidth}%` }}>
                  <div style={styles.brandBox}>
                    <div style={{ maxWidth: 420 }}>
                      <span className="eyebrow" style={{ color: data.accent }}>
                        {data.eyebrow}
                      </span>
                      <h2
                        style={{
                          fontFamily: 'var(--font-heading)',
                          fontSize: 'clamp(17px, 1.9vw, 25px)',
                          color: '#f2f7f9',
                          margin: '8px 0 8px',
                          letterSpacing: '-0.02em',
                          lineHeight: 1.18,
                        }}
                      >
                        {data.title}
                      </h2>
                      <p
                        style={{
                          color: 'rgba(226,238,242,0.78)',
                          fontSize: 'clamp(12.5px, 1vw, 14px)',
                          margin: 0,
                          lineHeight: 1.6,
                        }}
                      >
                        {data.body}
                      </p>
                      <Link to={data.href} className="btn btn-primary" style={{ marginTop: 14 }}>
                        Explore
                      </Link>
                    </div>
                    <img
                      src="/logo.png"
                      alt=""
                      aria-hidden="true"
                      style={{
                        height: 'clamp(44px, 6vw, 88px)',
                        width: 'auto',
                        objectFit: 'contain',
                        background: '#fff',
                        borderRadius: 16,
                        padding: '10px 16px',
                        boxSizing: 'content-box',
                        flexShrink: 1,
                        minWidth: 0,
                        maxWidth: '34%',
                      }}
                    />
                  </div>
                </article>
              )
            )}
          </div>
        </div>

        {cards < slides.length && (
          <>
            <button style={{ ...styles.arrow, left: '12px' }} onClick={prev} aria-label="Previous slide">
              <FiChevronLeft size={18} />
            </button>
            <button style={{ ...styles.arrow, right: '12px' }} onClick={next} aria-label="Next slide">
              <FiChevronRight size={18} />
            </button>
          </>
        )}

        <div style={styles.dots} role="tablist" aria-label="Carousel position">
          {Array.from({ length: maxIndex + 1 }).map((_, d) => (
            <button
              key={d}
              role="tab"
              aria-selected={d === safeIndex}
              aria-label={`Slide group ${d + 1}`}
              onClick={() => setIndex(d)}
              style={{
                width: d === safeIndex ? 22 : 8,
                height: 8,
                borderRadius: 999,
                border: '0',
                cursor: 'pointer',
                background: d === safeIndex ? '#fdd209' : 'rgba(255,255,255,0.32)',
                transition: 'width 0.25s ease, background 0.25s ease',
                padding: 0,
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
