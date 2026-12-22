/**
 * A silent film that plays by itself while it is on the screen. It can always
 * be paused, and it waits for a click when the visitor prefers less motion or
 * saves data. The picture is there at once; the film loads only when needed.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@tmc/ui';

interface FilmProps {
  /** Files in public/landing: `{name}.mp4` and `{name}.webp`. */
  name: string;
  width: number;
  height: number;
  label: string;
  className?: string;
  /** A device around the film; the button then moves beside the note, so it covers no part of the app. */
  frame?: string;
  note?: string;
  /** The first picture of the page loads before everything else. */
  eager?: boolean;
}

function prefersStill(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || connection?.saveData === true;
}

export function Film({ name, width, height, label, className = '', frame, note, eager = false }: FilmProps) {
  const { t } = useTranslation();
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  /** null = nobody has decided yet, so the film plays while it is visible. */
  const choice = useRef<'play' | 'pause' | null>(null);

  useEffect(() => {
    const node = video.current;
    if (!node) return;
    if (prefersStill()) choice.current ??= 'pause';
    const loading = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
    }, { rootMargin: '300px' });
    const showing = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    loading.observe(node);
    showing.observe(node);
    return () => {
      loading.disconnect();
      showing.disconnect();
    };
  }, []);

  const play = useCallback(() => {
    // Refused autoplay (e.g. low power mode) leaves the picture and the button.
    void video.current?.play().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!visible) video.current?.pause();
    else if (choice.current !== 'pause') play();
  }, [visible, near, name, play]);

  const toggle = () => {
    choice.current = playing ? 'pause' : 'play';
    if (playing) video.current?.pause();
    else play();
  };

  const film = (
    <>
      {eager && <link rel="preload" as="image" href={`/landing/${name}.webp`} />}
      <video
        ref={video}
        className="block h-auto w-full"
        width={width}
        height={height}
        poster={eager || near ? `/landing/${name}.webp` : undefined}
        src={near ? `/landing/${name}.mp4` : undefined}
        preload="none"
        muted
        loop
        playsInline
        disablePictureInPicture
        role="img"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </>
  );
  const button = (place: string) => (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${playing ? t('landing.film.pause') : t('landing.film.play')}: ${label}`}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${place}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d={playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4.5v15l12-7.5z'} />
      </svg>
    </button>
  );

  if (!frame) {
    return <div className={`relative overflow-hidden ${className}`}>{film}{button('absolute right-3 top-3 bg-black/60 hover:bg-black/80')}</div>;
  }
  return (
    <figure>
      <div className={frame}><div className={`overflow-hidden ${className}`}>{film}</div></div>
      <figcaption className="mt-3 flex items-center gap-3 text-sm text-muted">
        {button('bg-surface2 hover:bg-border')}
        {note}
      </figcaption>
    </figure>
  );
}
