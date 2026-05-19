import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HeroCourseVideo } from '../constants/feedPreviewVideos';

export interface HeroVideoFeaturedCourse {
  title: string;
  rating: number;
  reviews: string;
  learners: string;
}

export interface HeroVideoPlayerModalProps {
  open: boolean;
  onClose: () => void;
  partnerName: string;
  partnerLogoSrc?: string;
  videos: readonly HeroCourseVideo[];
  featuredCourse: HeroVideoFeaturedCourse;
  onTryFree?: () => void;
}

export const HeroVideoPlayerModal: React.FC<HeroVideoPlayerModalProps> = ({
  open,
  onClose,
  partnerName,
  partnerLogoSrc,
  videos,
  featuredCourse,
  onTryFree,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const mainVideoRef = useRef<HTMLVideoElement>(null);
  const activeVideo = videos[activeIndex] ?? videos[0];

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !activeVideo) return;
    const v = mainVideoRef.current;
    if (!v) return;
    v.load();
    void v.play().catch(() => {});
  }, [open, activeVideo?.src, activeIndex, activeVideo]);

  if (videos.length === 0 || !activeVideo) return null;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hero-video-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="flex w-full max-w-4xl flex-col overflow-hidden rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level3)]"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-video w-full bg-black">
              <video
                ref={mainVideoRef}
                key={activeVideo.id}
                src={activeVideo.src}
                poster={activeVideo.poster}
                className="h-full w-full object-cover"
                controls
                playsInline
                autoPlay
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close video player"
                className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white backdrop-blur-[2px] transition-colors hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span className="material-symbols-rounded text-[22px]" aria-hidden>
                  close
                </span>
              </button>
            </div>

            <div className="border-b border-[var(--cds-color-grey-100)] px-4 py-4 sm:px-5">
              <p id="hero-video-modal-title" className="sr-only">
                {partnerName} course preview videos
              </p>
              <ul
                className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                role="listbox"
                aria-label="Course preview videos"
              >
                {videos.map((video, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <li key={video.id} className="w-[min(42%,200px)] shrink-0 sm:w-[180px]">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => setActiveIndex(index)}
                        className="group/thumb w-full rounded-[var(--cds-border-radius-100)] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2"
                      >
                        <div className="relative aspect-video overflow-hidden rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-100)]">
                          <img
                            src={video.poster}
                            alt=""
                            className="h-full w-full object-cover transition-transform duration-200 group-hover/thumb:scale-[1.02]"
                          />
                          {isActive ? (
<div className="absolute inset-0 flex items-center justify-center bg-black/55">
                              <span className="cds-body-tertiary font-medium text-white">Now playing</span>
                            </div>
                          ) : null}
                        </div>
                        <p className="mt-2 line-clamp-2 cds-body-secondary font-medium text-[var(--cds-color-grey-975)]">
                          {video.title}
                        </p>
                        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{video.duration}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col gap-4 bg-[var(--cds-color-blue-25)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                {partnerLogoSrc ? (
                  <img
                    src={partnerLogoSrc}
                    alt=""
                    className="mt-0.5 h-8 w-auto max-w-[72px] shrink-0 object-contain object-left"
                  />
                ) : (
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-sm font-semibold text-white"
                    aria-hidden
                  >
                    {partnerName.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">
                    Ready to begin {featuredCourse.title}?
                  </p>
                  <p className="mt-1 cds-body-tertiary text-[var(--cds-color-grey-700)]">
                    <span className="font-medium text-[var(--cds-color-grey-975)] tabular-nums">
                      {featuredCourse.rating.toFixed(1)}
                    </span>{' '}
                    <span
                      className="material-symbols-rounded align-middle text-[14px] text-[var(--cds-color-grey-975)]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      aria-hidden
                    >
                      star
                    </span>{' '}
                    {featuredCourse.reviews} reviews
                    <span aria-hidden> · </span>
                    {featuredCourse.learners} already enrolled
                  </p>
                </div>
              </div>
              {onTryFree ? (
                <button
                  type="button"
                  onClick={onTryFree}
                  className="cds-action-primary shrink-0 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-blue-700)] px-5 py-2.5 text-white hover:bg-[var(--cds-color-blue-800)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] focus-visible:ring-offset-2"
                >
                  Try free for 7 days
                </button>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
