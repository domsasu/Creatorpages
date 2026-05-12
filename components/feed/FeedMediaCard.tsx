import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { Icons } from '../Icons';
import type { FeedPlaceholderItem, FeedPlaceholderMediaType } from '../../constants/feedCohorts';
import { FeedAutoplayPreviewVideo } from './FeedAutoplayPreviewVideo';
import { FollowButton } from '../FollowButton';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

function formatTimestamp(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface FeedMediaCardProps {
  item: FeedPlaceholderItem;
  /** Data Science discipline: first two feed videos use real preview MOV assets. */
  feedPreviewVideoSrc?: string;
  /** V2: like/heart toggle persisted to liked-clips collection. */
  likeControl?: { saved: boolean; onToggle: () => void };
  /** V2: bookmark toggle persisted to save-for-later collection. */
  bookmarkControl?: { saved: boolean; onToggle: () => void };
  /** V2: share — fires on click. */
  onShareItem?: () => void;
  /** V2: clicking the creator avatar/name opens their profile. */
  onCreatorClick?: (name: string) => void;
  /** V2: clicking the title or "Sign up" CTA opens the related XDP. */
  onCourseClick?: (title: string, partner: string | null) => void;
  /** V2: whether the user follows this creator. */
  isCreatorFollowed?: boolean;
  /** V2: toggle follow. */
  onToggleFollow?: (name: string) => void;
  /** Inline-suggestion mode: marks the card as promoted creator discovery.
   * Renders a "Sponsored" chip above the social-proof line so the disclosure
   * is honest (and distinct from organic content). */
  isSponsored?: boolean;
  /** Overrides the auto-computed "Because" reason line. Used by the inline
   * creator-suggestion card to supply a tailored reason ("Because you follow
   * Andrew Ng", "Because you're exploring AI"). */
  becauseOverride?: string;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function engagementMetrics(type: FeedPlaceholderMediaType, title: string): { cheer: number; share: number } {
  const h = stableHash(`${type}\0${title}`);
  const pick = (min: number, max: number, rot: number) => {
    const span = max - min + 1;
    return min + Math.floor((h >>> rot) % span);
  };
  switch (type) {
    case 'video':
      return { cheer: pick(340, 5200, 0), share: pick(12, 890, 9) };
    case 'article':
      return { cheer: pick(28, 2100, 0), share: pick(2, 156, 9) };
    case 'podcast':
      return { cheer: pick(510, 12000, 0), share: pick(22, 1200, 9) };
  }
}

function formatEngagementCount(n: number): string {
  if (n >= 10000) return `${Math.round(n / 1000)}K`;
  if (n >= 1000) {
    const k = n / 1000;
    return k % 1 < 0.05 ? `${Math.floor(k)}K` : `${k.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return n.toLocaleString();
}

interface ReactionDef {
  id: 'like' | 'heart' | 'happy' | 'celebrate' | 'laugh';
  emoji: string;
  label: string;
}

const ReactionRow: React.FC<{
  reactions: ReactionDef[];
  active: ReactionDef['id'] | null;
  countFor: (id: ReactionDef['id']) => number;
  total: number;
  onSet: (id: ReactionDef['id']) => void;
}> = ({ reactions, active, countFor, total, onSet }) => {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeReaction = active ? reactions.find((r) => r.id === active) : null;

  // Top reactions on this clip (by simulated count) — render as a small stacked preview to the right.
  const topReactions = reactions
    .map((r) => ({ r, n: countFor(r.id) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);

  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="relative inline-flex">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={activeReaction ? `${activeReaction.label} · click to change or remove` : 'React'}
          onClick={() => setOpen((o) => !o)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--cds-border-radius-400)] cds-body-tertiary transition-colors ${
            activeReaction
              ? 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]'
              : 'bg-[var(--cds-color-white)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-200)] hover:bg-[var(--cds-color-grey-25)] hover:border-[var(--cds-color-grey-400)]'
          }`}
        >
          {activeReaction ? (
            <span aria-hidden className="text-base leading-none">
              {activeReaction.emoji}
            </span>
          ) : (
            // Outline smile (CDS Material Symbols Rounded · weight 400 · no fill) — grey on white pill.
            <span
              aria-hidden
              className="material-symbols-rounded text-[var(--cds-color-grey-700)]"
              style={{ fontSize: '18px' }}
            >
              mood
            </span>
          )}
          <span aria-hidden className="opacity-70">{activeReaction ? '' : '+'}</span>
          {activeReaction ? (
            <span className="tabular-nums">{formatEngagementCount(countFor(activeReaction.id))}</span>
          ) : null}
        </button>
        {open ? (
          <div
            ref={popoverRef}
            role="menu"
            aria-label="React"
            className="absolute bottom-full left-0 mb-2 z-20 flex items-center gap-0.5 px-2 py-1.5 rounded-full bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] shadow-[var(--cds-elevation-level2)]"
          >
            {reactions.map((r) => {
              const isActive = active === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="menuitem"
                  aria-pressed={isActive}
                  aria-label={isActive ? `Remove ${r.label} reaction` : `${r.label}`}
                  onClick={() => {
                    onSet(r.id);
                    setOpen(false);
                  }}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-xl leading-none transition-transform hover:scale-125 ${
                    isActive ? 'bg-[var(--cds-color-blue-25)]' : 'hover:bg-[var(--cds-color-grey-50)]'
                  }`}
                >
                  <span aria-hidden>{r.emoji}</span>
                </button>
              );
            })}
            {active ? (
              <button
                type="button"
                onClick={() => {
                  onSet(active);
                  setOpen(false);
                }}
                aria-label="Remove reaction"
                className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--cds-color-grey-600)] hover:bg-[var(--cds-color-grey-50)]"
              >
                ✕
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {topReactions.length > 0 ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 cds-body-tertiary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-grey-975)]"
          aria-label={`${formatEngagementCount(total)} total reactions — open the reaction picker`}
        >
          <span className="flex items-center" aria-hidden>
            {topReactions.map((t, i) => (
              <span
                key={t.r.id}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--cds-color-white)] border border-[var(--cds-color-grey-100)] text-[11px] leading-none"
                style={{ marginLeft: i === 0 ? 0 : -6, zIndex: topReactions.length - i }}
                title={t.r.label}
              >
                {t.r.emoji}
              </span>
            ))}
          </span>
          <span className="tabular-nums">{formatEngagementCount(total)}</span>
        </button>
      ) : (
        <span className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
          Be the first to react
        </span>
      )}
    </div>
  );
};

export const FeedMediaCard: React.FC<FeedMediaCardProps> = ({
  item,
  feedPreviewVideoSrc,
  likeControl,
  bookmarkControl,
  onShareItem,
  onCreatorClick,
  onCourseClick,
  isCreatorFollowed = false,
  onToggleFollow,
  isSponsored = false,
  becauseOverride,
}) => {
  const {
    type,
    title,
    subtitle,
    meta,
    articleUrl,
    podcastAudioUrl,
    thumbnailUrl,
    thumbnailAttribution,
    thumbnailAttributionUrl,
  } = item;

  type ReactionId = 'like' | 'heart' | 'happy' | 'celebrate' | 'laugh';
  const REACTIONS: { id: ReactionId; emoji: string; label: string }[] = [
    { id: 'like', emoji: '👍', label: 'Like' },
    { id: 'heart', emoji: '❤️', label: 'Heart' },
    { id: 'happy', emoji: '😊', label: 'Happy' },
    { id: 'celebrate', emoji: '🎉', label: 'Celebrate' },
    { id: 'laugh', emoji: '😆', label: 'Laughing' },
  ];
  const [activeReaction, setActiveReaction] = useState<ReactionId | null>(null);
  const reactionBaseline = useMemo(() => {
    const h = stableHash(`reactions\0${title}`);
    return {
      like: 60 + (h & 0xff),
      heart: 25 + ((h >> 8) & 0x7f),
      happy: 12 + ((h >> 16) & 0x3f),
      celebrate: 8 + ((h >> 20) & 0x1f),
      laugh: 4 + ((h >> 24) & 0x0f),
    } as Record<ReactionId, number>;
  }, [title]);
  const reactionCount = (id: ReactionId) =>
    reactionBaseline[id] + (activeReaction === id ? 1 : 0);
  const totalReactions = (Object.keys(reactionBaseline) as ReactionId[])
    .reduce((s, id) => s + reactionCount(id), 0);

  // Entity hashtags = creator handle + discipline slugs only.
  // The pseudo-tag "liked-by-X" was removed (it's a descriptor, not a
  // clickable entity); that signal is carried by the social-proof line
  // now. socialContextTags' real "#Entity" entries are merged in below.
  const entityHashtags: string[] = [
    item.clipCreatorName ? item.clipCreatorName.replace(/[^A-Za-z0-9]+/g, '') : '',
    ...(item.clipDisciplineSlugs ?? []).slice(0, 2),
  ].filter(Boolean);
  const podcastTitleId = useId();
  const podcastAudioRef = useRef<HTMLAudioElement>(null);
  const [podcastPlayerOpen, setPodcastPlayerOpen] = useState(false);
  const [podcastPlaying, setPodcastPlaying] = useState(true);
  const [podcastCurrentTime, setPodcastCurrentTime] = useState(0);
  const [podcastDuration, setPodcastDuration] = useState(0);
  const [podcastRateIdx, setPodcastRateIdx] = useState(1);
  const [podcastMuted, setPodcastMuted] = useState(false);
  const { cheer, share } = useMemo(() => engagementMetrics(type, title), [type, title]);
  const [cheered, setCheered] = useState(false);
  const [cheerBurstKey, setCheerBurstKey] = useState(0);
  const [cheerPopKey, setCheerPopKey] = useState(0);
  const displayedCheer = cheer + (cheered ? 1 : 0);

  const closePodcastPlayer = useCallback(() => {
    const a = podcastAudioRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    setPodcastPlayerOpen(false);
    setPodcastPlaying(false);
    setPodcastCurrentTime(0);
    setPodcastDuration(0);
    setPodcastRateIdx(1);
    setPodcastMuted(false);
  }, []);

  useEffect(() => {
    if (!podcastPlayerOpen || !podcastAudioUrl) return;
    void podcastAudioRef.current?.play().catch(() => {});
  }, [podcastPlayerOpen, podcastAudioUrl]);

  useEffect(() => {
    const a = podcastAudioRef.current;
    if (!podcastPlayerOpen || !a) return;
    const onTime = () => setPodcastCurrentTime(a.currentTime);
    const syncDuration = () => {
      const d = a.duration;
      setPodcastDuration(Number.isFinite(d) && d > 0 ? d : 0);
    };
    const onPlay = () => setPodcastPlaying(true);
    const onPause = () => setPodcastPlaying(false);
    const onEnded = () => setPodcastPlaying(false);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', syncDuration);
    a.addEventListener('durationchange', syncDuration);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('ended', onEnded);
    syncDuration();
    setPodcastCurrentTime(a.currentTime);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', syncDuration);
      a.removeEventListener('durationchange', syncDuration);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('ended', onEnded);
    };
  }, [podcastPlayerOpen, podcastAudioUrl]);

  useEffect(() => {
    const a = podcastAudioRef.current;
    if (a) a.playbackRate = PLAYBACK_RATES[podcastRateIdx];
  }, [podcastRateIdx, podcastPlayerOpen]);

  useEffect(() => {
    const a = podcastAudioRef.current;
    if (a) a.muted = podcastMuted;
  }, [podcastMuted, podcastPlayerOpen]);

  const seekPodcast = useCallback((next: number) => {
    const a = podcastAudioRef.current;
    if (!a) return;
    const limit =
      podcastDuration > 0
        ? podcastDuration
        : Number.isFinite(a.duration) && a.duration > 0
          ? a.duration
          : 0;
    const clamped = limit > 0 ? Math.max(0, Math.min(limit, next)) : Math.max(0, next);
    a.currentTime = clamped;
    setPodcastCurrentTime(clamped);
  }, [podcastDuration]);

  const podcastProgressPct =
    podcastDuration > 0
      ? Math.min(100, Math.max(0, (podcastCurrentTime / podcastDuration) * 100))
      : 0;
  const podcastRemaining = Math.max(0, podcastDuration - podcastCurrentTime);
  const podcastRate = PLAYBACK_RATES[podcastRateIdx];

  useEffect(() => {
    if (!podcastPlayerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePodcastPlayer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [podcastPlayerOpen, closePodcastPlayer]);

  /**
   * Split `socialContextTags` into clean semantic categories — fixes the
   * earlier critique where chips mixed thumbs / because / trending / real
   * hashtags into one indistinguishable row. Now:
   *
   *   • Hashtag chips = clickable entities only (#GroupName / #Topic)
   *   • Social proof line = "Because you follow X" or "Liked by X"
   *     rendered as plain text + small inline icon, NOT a chip
   *   • Trending = its own small badge inline with the social proof line
   *   • Sponsored = its own disclosure chip, shown only when isSponsored
   */
  const rawSocialTags = item.socialContextTags ?? [];
  const socialContextHashtags = rawSocialTags
    .filter((t) => t.startsWith('#'))
    .map((t) => t.slice(1)); // strip leading # to match entityHashtags style
  // Merge entity hashtags (creator + disciplines) with any social-context
  // hashtag entries; de-duplicate (case-insensitive).
  const mergedEntityHashtags = Array.from(
    new Map(
      [...entityHashtags, ...socialContextHashtags].map((t) => [t.toLowerCase(), t])
    ).values()
  );
  const likedByTag = rawSocialTags.find((t) => t.startsWith('liked by'));
  const trendingTag = rawSocialTags.find((t) => t.startsWith('trending in'));
  // Auto-because if the user follows the creator; explicit override (used by
  // the sponsored inline suggestion) wins.
  const becauseLine =
    becauseOverride ??
    (isCreatorFollowed && item.clipCreatorName ? `Because you follow ${item.clipCreatorName}` : null);
  // One social proof line max — Because takes priority over Liked-by.
  const proofIcon = becauseLine ? 'group' : likedByTag ? 'favorite' : null;
  const proofText = becauseLine ?? likedByTag ?? null;

  return (
    <article className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 shadow-sm">
      {/* Sponsored disclosure — only on promoted creator-suggestion cards. */}
      {isSponsored ? (
        <div className="mb-2">
          <span className="inline-flex items-center px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]">
            Sponsored
          </span>
        </div>
      ) : null}

      {/* Social proof line — plain text + tiny icon, not a chip. Trending
          badge sits inline when applicable. One line max. */}
      {(proofText || trendingTag) ? (
        <div className="mb-2 flex items-center flex-wrap gap-2 cds-body-tertiary text-[var(--cds-color-grey-600)]">
          {proofText ? (
            <span className="inline-flex items-center gap-1">
              {proofIcon ? (
                <span
                  className="material-symbols-rounded text-[var(--cds-color-grey-700)]"
                  style={{ fontSize: '14px', fontVariationSettings: proofIcon === 'favorite' ? "'FILL' 1" : undefined }}
                  aria-hidden
                >
                  {proofIcon}
                </span>
              ) : null}
              <span className="italic">{proofText}</span>
            </span>
          ) : null}
          {trendingTag ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]">
              <span className="material-symbols-rounded" style={{ fontSize: '12px' }} aria-hidden>trending_up</span>
              Trending
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Hashtag chips — clickable entities only (#GroupName / #Topic). One
          uniform visual; no icons; cursor-pointer signals interactivity. */}
      {mergedEntityHashtags.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {mergedEntityHashtags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-[var(--cds-border-radius-400)] px-2 py-0.5 cds-body-tertiary bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))] hover:bg-[var(--cds-color-purple-50,var(--cds-color-grey-100))] cursor-pointer"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-md bg-[var(--cds-color-grey-50)] px-2 py-0.5 cds-body-tertiary text-xs font-semibold uppercase tracking-wide text-[var(--cds-color-grey-600)]">
          {type === 'video' ? 'Video' : type === 'article' ? 'Article' : 'Coursera podcast'}
        </span>
        <span className="cds-body-tertiary text-[var(--cds-color-grey-500)]">{meta}</span>
      </div>

      {type === 'video' &&
        (feedPreviewVideoSrc ? (
          <FeedAutoplayPreviewVideo
            src={feedPreviewVideoSrc}
            poster={thumbnailUrl}
            maxAutoplaySeconds={10}
            thumbnailAttribution={thumbnailAttribution}
            thumbnailAttributionUrl={thumbnailAttributionUrl}
          />
        ) : (
          <div className="relative mb-3 aspect-video w-full overflow-hidden rounded-lg bg-[var(--cds-color-grey-100)]">
            {thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : null}
            <div
              className={`absolute inset-0 flex items-center justify-center ${
                thumbnailUrl ? 'bg-[var(--cds-color-grey-975)]/40' : 'bg-[var(--cds-color-grey-200)]/80'
              }`}
            >
              <button
                type="button"
                disabled
                aria-label={`Play video · ${title}`}
                className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-transparent p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 ${
                  thumbnailUrl
                    ? 'text-white focus-visible:ring-white focus-visible:ring-offset-black/40'
                    : 'text-[var(--cds-color-grey-975)] focus-visible:ring-[var(--cds-color-blue-500)]'
                }`}
              >
                <Icons.Play className="h-8 w-8 shrink-0 translate-x-px" strokeWidth={1.75} aria-hidden />
              </button>
            </div>
            {thumbnailAttribution && thumbnailAttributionUrl ? (
              <div className="pointer-events-auto absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-2 pt-10">
                <a
                  href={thumbnailAttributionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cds-body-tertiary block text-[11px] leading-snug text-white drop-shadow-sm hover:underline"
                >
                  {thumbnailAttribution}
                </a>
              </div>
            ) : (
              <p className="absolute bottom-2 left-2 right-2 cds-body-tertiary text-xs text-[var(--cds-color-grey-700)]">
                Placeholder video thumbnail · cohort course clip
              </p>
            )}
          </div>
        ))}

      {type === 'article' && (
        <div className="mb-3 flex gap-3 rounded-lg border border-dashed border-[var(--cds-color-grey-200)] bg-[var(--cds-color-grey-25)] p-3">
          <Icons.Reading className="h-10 w-10 shrink-0 text-[var(--cds-color-grey-400)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-2 w-full max-w-[90%] rounded bg-[var(--cds-color-grey-200)]" />
            <div className="h-2 w-full max-w-[75%] rounded bg-[var(--cds-color-grey-100)]" />
            <div className="h-2 w-full max-w-[60%] rounded bg-[var(--cds-color-grey-100)]" />
          </div>
        </div>
      )}

      {type === 'podcast' && (
        <div className="relative mb-3 overflow-hidden rounded-lg border border-[var(--cds-color-grey-100)] bg-[#0a2540]">
          <img
            src="/feed/coursera-podcast-banner.png"
            alt="The Coursera Podcast — Podcast · Coursera"
            className="block h-auto w-full max-w-full"
            loading="lazy"
            decoding="async"
          />
          {podcastPlayerOpen && podcastAudioUrl ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={podcastTitleId}
              className="absolute inset-0 z-10 flex flex-col"
            >
              <div
                className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
                aria-hidden
              />
              <span id={podcastTitleId} className="sr-only">
                {title}
              </span>
              <button
                type="button"
                className="absolute right-3 top-3 z-20 inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a2540]"
                aria-label="Close podcast player"
                onClick={closePodcastPlayer}
              >
                <Icons.Close className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden />
              </button>
              <audio ref={podcastAudioRef} src={podcastAudioUrl} className="sr-only" preload="metadata" />
              <div
                className="relative z-[1] mt-auto w-full px-4 pb-4 pt-3 text-white"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--cds-color-blue-700) 70%, transparent)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[var(--cds-color-blue-800)] shadow-sm transition-opacity hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cds-color-blue-700)]"
                    aria-label={podcastPlaying ? 'Pause' : 'Play'}
                    onClick={() => {
                      const a = podcastAudioRef.current;
                      if (!a) return;
                      if (podcastPlaying) void a.pause();
                      else void a.play();
                    }}
                  >
                    {podcastPlaying ? (
                      <Icons.Pause className="h-6 w-6 shrink-0" strokeWidth={2.25} aria-hidden />
                    ) : (
                      <Icons.Play className="h-6 w-6 shrink-0 translate-x-px" strokeWidth={2} aria-hidden />
                    )}
                  </button>
                  <div className="flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">
                    <button
                      type="button"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      aria-label="Rewind 15 seconds"
                      onClick={() => seekPodcast(podcastCurrentTime - 15)}
                    >
                      <span className="relative block h-7 w-7 shrink-0">
                        <RotateCcw
                          className="pointer-events-none absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                        <span className="pointer-events-none absolute left-1/2 top-1/2 z-[1] flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-[10px] font-bold tabular-nums leading-none tracking-tight">
                          15
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      aria-label="Forward 30 seconds"
                      onClick={() => seekPodcast(podcastCurrentTime + 30)}
                    >
                      <span className="relative block h-7 w-7 shrink-0">
                        <RotateCw
                          className="pointer-events-none absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                        <span className="pointer-events-none absolute left-1/2 top-1/2 z-[1] flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-[10px] font-bold tabular-nums leading-none tracking-tight">
                          30
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-10 min-h-10 shrink-0 items-center justify-center rounded-full border border-white/90 px-3 text-sm font-semibold leading-none tabular-nums text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      aria-label={`Playback speed ${podcastRate}x`}
                      onClick={() => setPodcastRateIdx((i) => (i + 1) % PLAYBACK_RATES.length)}
                    >
                      {podcastRate === 1 ? '1.0x' : `${podcastRate}x`}
                    </button>
                    <button
                      type="button"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      aria-label={podcastMuted ? 'Unmute' : 'Mute'}
                      onClick={() => setPodcastMuted((m) => !m)}
                    >
                      {podcastMuted ? (
                        <Icons.VolumeX className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden />
                      ) : (
                        <Icons.Volume className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden />
                      )}
                    </button>
                  </div>
                </div>
                {/* h-3 wrapper = thumb diameter; timestamps sit flush under the track */}
                <div className="relative mt-4 w-full pt-2 pb-1">
                  <div className="relative mx-auto h-3 w-full">
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-1 -translate-y-1/2 rounded-full bg-white/35" />
                    <div
                      className={`pointer-events-none absolute left-0 top-1/2 z-0 h-1 -translate-y-1/2 bg-white ${
                        podcastProgressPct >= 99.5 ? 'rounded-full' : 'rounded-l-full'
                      }`}
                      style={{ width: `${podcastProgressPct}%` }}
                    />
                    <div
                      className="pointer-events-none absolute top-0 z-[1] h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-sm"
                      style={{ left: `${podcastProgressPct}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={podcastDuration > 0 ? podcastDuration : 100}
                      step={0.1}
                      value={podcastDuration > 0 ? podcastCurrentTime : 0}
                      aria-label="Seek"
                      onChange={(e) => seekPodcast(Number(e.target.value))}
                      className="absolute inset-x-0 top-1/2 z-[2] h-10 w-full -translate-y-1/2 cursor-pointer opacity-0"
                    />
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] font-medium leading-tight tabular-nums text-white/90">
                    <span>{formatTimestamp(podcastCurrentTime)}</span>
                    <span className="text-white/85">-{formatTimestamp(podcastRemaining)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <h3 className="cds-subtitle-sm min-w-0 flex-1 text-[var(--cds-color-grey-975)]">
          {onCourseClick ? (
            <button
              type="button"
              onClick={() => onCourseClick(title, item.clipCreatorName ?? null)}
              className="text-left hover:text-[var(--cds-color-blue-700)] hover:underline"
            >
              {title}
            </button>
          ) : (
            title
          )}
        </h3>
        {type === 'podcast' ? (
          <button
            type="button"
            disabled={!podcastAudioUrl}
            aria-expanded={podcastPlayerOpen}
            aria-label={`Play podcast · ${title}`}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-transparent p-1 text-[var(--cds-color-grey-975)] transition-colors hover:bg-[var(--cds-color-grey-100)] hover:text-[var(--cds-color-blue-700)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-500)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40"
            onClick={() => {
              if (!podcastAudioUrl) return;
              setPodcastPlayerOpen(true);
            }}
          >
            <Icons.Play className="h-8 w-8 shrink-0 translate-x-px" strokeWidth={1.75} aria-hidden />
          </button>
        ) : null}
      </div>
      {item.clipCreatorName ? (
        <div className="mt-0.5 flex items-center gap-2 flex-wrap">
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
            by{' '}
            {onCreatorClick ? (
              <button
                type="button"
                onClick={() => onCreatorClick(item.clipCreatorName!)}
                className="cds-subtitle-sm text-[var(--cds-color-blue-700)] hover:underline"
              >
                {item.clipCreatorName}
              </button>
            ) : (
              <span className="cds-subtitle-sm text-[var(--cds-color-grey-900)]">{item.clipCreatorName}</span>
            )}
          </p>
          {onCreatorClick && onToggleFollow ? (
            <FollowButton
              isFollowed={isCreatorFollowed ?? false}
              onClick={() => item.clipCreatorName && onToggleFollow(item.clipCreatorName)}
              size="sm"
              className="shrink-0"
              ariaLabel={`${isCreatorFollowed ? 'Unfollow' : 'Follow'} ${item.clipCreatorName}`}
            />
          ) : null}
        </div>
      ) : null}
      <p className="mt-1.5 cds-body-secondary text-[var(--cds-color-grey-600)] leading-relaxed">
        {subtitle}
      </p>

      {type === 'article' && articleUrl ? (
        <p className="mt-2">
          <a
            href={articleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cds-body-secondary text-sm font-semibold text-[var(--cds-color-blue-700)] hover:underline"
          >
            Read on Coursera
          </a>
        </p>
      ) : null}

      {/* (Old hashtag row removed — hashtags now render at the top of the
          card via mergedEntityHashtags so they live alongside the social
          proof line in a single semantic zone.) */}

      {/* Reactions: single trigger (grey 😊 + when none, brand-tinted current emoji when set) opens a popover. Tap an emoji to set, tap the same one again to remove. */}
      <ReactionRow
        reactions={REACTIONS}
        active={activeReaction}
        countFor={reactionCount}
        total={totalReactions}
        onSet={(id) => {
          const next = activeReaction === id ? null : id;
          setActiveReaction(next);
          if (likeControl && (id === 'like' || id === 'heart')) {
            likeControl.onToggle();
          }
        }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[var(--cds-color-grey-50)] pt-3">
        {/* Save (bookmark) */}
        {bookmarkControl ? (
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 cds-body-tertiary transition-colors duration-200 px-2 py-1.5 rounded-[var(--cds-border-radius-100)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cds-color-blue-700)] ${
              bookmarkControl.saved
                ? 'text-[var(--cds-color-blue-700)] bg-[var(--cds-color-blue-25)]'
                : 'text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-50)]'
            }`}
            aria-label={bookmarkControl.saved ? 'Remove from save-for-later' : 'Save for later'}
            aria-pressed={bookmarkControl.saved}
            onClick={bookmarkControl.onToggle}
          >
            <Icons.Save
              className="h-4 w-4 shrink-0"
              strokeWidth={2}
              fill={bookmarkControl.saved ? 'currentColor' : 'none'}
              aria-hidden
            />
            <span>Save</span>
          </button>
        ) : null}

        {/* Share */}
        <button
          type="button"
          className="inline-flex items-center gap-1.5 cds-body-tertiary text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-50)] px-2 py-1.5 rounded-[var(--cds-border-radius-100)]"
          aria-label={`Share · ${formatEngagementCount(share)}`}
          onClick={() => onShareItem?.()}
        >
          <Icons.Share className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
          <span className="tabular-nums">{formatEngagementCount(share)}</span>
        </button>

      </div>
    </article>
  );
};
