import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useVersion, useFeature } from '../VersionContext';
import { useAuth } from '../AuthContext';
import {
  JOINABLE_FEED_COHORT_IDS,
  JOINED_FEED_COHORT_IDS,
  getAllStreamFeedPlaceholderItems,
  type FeedCohortId,
  type FeedPlaceholderItem,
} from '../constants/feedCohorts';
import { DATA_SCIENCE_DISCIPLINE_SLUG } from '../constants/feedPreviewVideos';
import { FeedPageCategoryPills } from './feed/FeedPageCategoryPills';
import { FEED_PAGE_CATEGORY_CHIPS } from '../constants/feedPageCategories';
import { FeedTimeline, type FeedCreatorSlot } from './feed/FeedTimeline';
import { FeedShortsStack } from './feed/FeedShortsStack';
import { DIRECTORY } from './CreatorsDirectory';
import { useFeedSavedClips, useFeedBookmarkedClips, useCelebratedClips } from './feed/feedSavedClips';
import { FEED_COHORT_META } from '../constants/feedCohorts';
import { useFollowedCreators } from './feed/followedCreators';
import { Icons } from './Icons';
// Item 1 of design critique: the inline FeedAskQuestion composer used to render
// at the top of this page. It has been consolidated into the single end-of-feed
// AskEndOfFeedCard on Home. Component file kept on disk but no longer imported.

// Item 7 of design critique: 5 items per page made the feed feel like it
// "ran out" after one scroll height. Modern feed mental model is
// infinite-or-large; bumping to 20 closes the engagement cliff without a
// real intersection-observer rewrite (deferred — pairs with Item 6 filter
// rail work).
const FEED_PAGE_SIZE = 20;

type FeedSegment = 'all' | 'following' | 'foryou';
/** Feed presentation mode. Shorts = vertical 9:16 video stack (default,
 * video-only). Mixed = the original FeedTimeline with all media types. */
type FeedMode = 'shorts' | 'mixed';

export interface FeedPageProps {
  onNavigateToSaved?: () => void;
  categorySlug: string | null;
  onCategoryChange: (slug: string | null) => void;
  /** V2-only: navigate to course XDP page when set; ignored otherwise. */
  onNavigateToCourseXDP?: (courseTitle: string, partnerName: string | null) => void;
  /** V2-only: navigate to creator profile page when set; ignored otherwise. */
  onNavigateToCreator?: (partnerName: string) => void;
  /** V2 logged-out flow: route to sign-in when an action requires auth. */
  onRequestSignIn?: (prompt?: string) => void;
  /** V3 communityHub: when true, FeedPage is hosted inside Community/Feed — drops the inline
   * Ask composer + the "Explore Categories" page header (categories live in the Filter panel instead). */
  hostedInCommunityHub?: boolean;
}

export const FeedPage: React.FC<FeedPageProps> = ({
  onNavigateToSaved,
  categorySlug,
  onCategoryChange,
  onNavigateToCourseXDP,
  onNavigateToCreator,
  onRequestSignIn,
  hostedInCommunityHub = false,
}) => {
  const { version } = useVersion();
  const feedBackdropExtraClass = (useFeature('feedBackdropExtraClass') as string | undefined) ?? '';
  const videoCardLinkoutsOn = useFeature('videoCardLinkouts') === true;
  const dualSaveOn = useFeature('videoCardDualSave') === true;
  const feedSegmentationOn = useFeature('feedSegmentation') === true;
  const [segment, setSegment] = useState<FeedSegment>('all');
  // Item: feed mode toggle — Shorts (default, video-only) vs Mixed
  // (original card timeline with all media types).
  const [feedMode, setFeedMode] = useState<FeedMode>('shorts');
  // Item 6: cohort filter is demoted to a disclosure inside the panel
  // (most users haven't joined cohorts; collapsing avoids noise).
  const [cohortsExpanded, setCohortsExpanded] = useState(false);
  const { isLoggedIn } = useAuth();
  const onCourseClick = videoCardLinkoutsOn ? onNavigateToCourseXDP : undefined;
  const onCreatorClick = videoCardLinkoutsOn ? onNavigateToCreator : undefined;
  const bookmarks = useFeedBookmarkedClips();
  const celebrations = useCelebratedClips();
  const { isFollowed: isCreatorFollowed, toggleFollow: toggleCreatorFollow } = useFollowedCreators();
  const [activeCohortId, setActiveCohortId] = useState<FeedCohortId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const requireLoginToSave = !isLoggedIn && !!onRequestSignIn;
  const { isSaved, toggleSave, feedClipStableId } = useFeedSavedClips();
  const [headerBookmarkSaveTick, setHeaderBookmarkSaveTick] = useState(0);

  const onToggleSaveWithHeaderMotion = useCallback(
    (item: FeedPlaceholderItem, clipSrc: string) => {
      if (requireLoginToSave) {
        onRequestSignIn?.('Sign in to like videos.');
        return;
      }
      const id = feedClipStableId(item, clipSrc);
      const was = isSaved(id);
      toggleSave(item, clipSrc);
      if (!was) {
        setHeaderBookmarkSaveTick((n) => n + 1);
      }
    },
    [isSaved, toggleSave, feedClipStableId, requireLoginToSave, onRequestSignIn]
  );

  const onToggleBookmark = useCallback(
    (item: FeedPlaceholderItem, clipSrc: string) => {
      if (requireLoginToSave) {
        onRequestSignIn?.('Sign in to save videos for later.');
        return;
      }
      bookmarks.toggleSave(item, clipSrc);
    },
    [bookmarks, requireLoginToSave, onRequestSignIn]
  );

  const onToggleCelebrate = useCallback(
    (item: FeedPlaceholderItem, clipSrc: string) => {
      if (requireLoginToSave) {
        onRequestSignIn?.('Sign in to celebrate videos.');
        return;
      }
      celebrations.toggleSave(item, clipSrc);
    },
    [celebrations, requireLoginToSave, onRequestSignIn]
  );

  const onShareClip = useCallback(
    (item: FeedPlaceholderItem, _clipSrc: string) => {
      try {
        const text = `Check out this clip on Coursera: ${item.title}`;
        if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
      } catch {
        /* ignore */
      }
    },
    []
  );

  const onToggleCreatorFollow = useCallback(
    (name: string) => {
      if (requireLoginToSave) {
        onRequestSignIn?.(`Sign in to follow ${name}.`);
        return;
      }
      toggleCreatorFollow(name);
    },
    [toggleCreatorFollow, requireLoginToSave, onRequestSignIn]
  );

  const streamCohortIds = useMemo(() => {
    // Active cohort filter overrides everything else.
    if (activeCohortId) return [activeCohortId];
    if (!feedSegmentationOn) {
      return Array.from(new Set<FeedCohortId>([...JOINED_FEED_COHORT_IDS, ...JOINABLE_FEED_COHORT_IDS]));
    }
    if (segment === 'foryou')
      return JOINABLE_FEED_COHORT_IDS.filter((id) => !JOINED_FEED_COHORT_IDS.includes(id));
    // 'all' and 'following' draw across all cohorts; 'following' filters by creator below
    return Array.from(new Set<FeedCohortId>([...JOINED_FEED_COHORT_IDS, ...JOINABLE_FEED_COHORT_IDS]));
  }, [feedSegmentationOn, segment, activeCohortId]);

  const disciplineSlugsForQuery = useMemo(
    () => (categorySlug === null ? [] : [categorySlug]),
    [categorySlug]
  );

  const videoItems = useMemo(() => {
    const raw = getAllStreamFeedPlaceholderItems(streamCohortIds, {
      disciplineSlugs: [...disciplineSlugsForQuery],
    });
    const seen = new Set<string>();
    const out: FeedPlaceholderItem[] = [];
    const q = searchQuery.trim().toLowerCase();
    for (const it of raw) {
      if (seen.has(it.title)) continue;
      if (
        feedSegmentationOn &&
        segment === 'following' &&
        !(it.clipCreatorName && isCreatorFollowed(it.clipCreatorName))
      ) {
        continue;
      }
      if (q) {
        const hay = `${it.title} ${it.subtitle ?? ''} ${it.clipCreatorName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      seen.add(it.title);
      out.push(it);
    }
    return out;
  }, [streamCohortIds, disciplineSlugsForQuery, feedSegmentationOn, segment, isCreatorFollowed, searchQuery]);

  // Creator discovery slots — injected between every 4 feed items.
  // Each slot now carries a sample clip + a "Because X" reason so the
  // inline card looks like a content card (Sponsored disclosure + Because)
  // instead of a bare creator-suggestion strip.
  const discoverySlots = useMemo<FeedCreatorSlot[]>(() => {
    const formatFollowers = (n: number): string => {
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
      if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
      return `${n}`;
    };
    /** Issue 9: honest reasoning lines instead of fabricated personalization.
     * Genuine signal only — uses the actual creators the user follows + the
     * suggested creator's topic overlap. When no genuine signal exists,
     * returns a *factual* line ("Trending in #X") rather than fake
     * personalization. */
    const buildBecause = (suggestedName: string, groups: string[], topics: string[]): string => {
      // 1. Real signal: do we follow another creator who shares topics/groups?
      //    DIRECTORY has the followed user's data; pick the first match.
      const followedOverlap = DIRECTORY.find(
        (e) =>
          e.name !== suggestedName &&
          isCreatorFollowed(e.name) &&
          e.topics.some((t) => topics.includes(t))
      );
      if (followedOverlap) {
        return `Because you follow ${followedOverlap.name}`;
      }
      // 2. Factual fallback: trending in their main group.
      const primaryGroup = groups[0];
      if (primaryGroup) {
        return `Trending in #${primaryGroup.replace(/[^A-Za-z0-9]+/g, '')}`;
      }
      // 3. Last resort: factual, no fake "you".
      const t = topics[0];
      return t ? `Popular in ${t}` : 'New on Coursera';
    };
    return DIRECTORY
      .filter((e) => !isCreatorFollowed(e.name))
      .slice(0, 6)
      .map((e) => {
        // Parse the directory's recentItem ("Title · 4 min") into title + meta.
        const recent = e.recentItem ?? '';
        const [rawTitle, ...rest] = recent.split(' · ');
        const meta = rest.join(' · ') || undefined;
        const title = rawTitle || `Latest from ${e.name}`;
        return {
          name: e.name,
          blurb: e.blurb,
          tags: e.tags.slice(0, 3),
          brand: e.brand,
          followers: formatFollowers(e.followerCount),
          isFollowed: isCreatorFollowed(e.name),
          onToggle: () => toggleCreatorFollow(e.name),
          onOpen: () => onCreatorClick?.(e.name),
          sampleItem: { title, type: 'video' as const, meta },
          becauseReason: buildBecause(e.name, e.groups, e.topics),
        };
      });
  }, [isCreatorFollowed, toggleCreatorFollow, onCreatorClick]);

  const pageCount = Math.max(1, Math.ceil(videoItems.length / FEED_PAGE_SIZE));
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    setPageIndex(0);
  }, [categorySlug, videoItems.length, segment, activeCohortId]);

  const safePage = Math.min(pageIndex, pageCount - 1);

  useEffect(() => {
    setPageIndex((p) => Math.min(p, Math.max(0, pageCount - 1)));
  }, [pageCount]);

  const pageItems = useMemo(
    () => videoItems.slice(safePage * FEED_PAGE_SIZE, safePage * FEED_PAGE_SIZE + FEED_PAGE_SIZE),
    [videoItems, safePage]
  );

  const dataScienceClipLensActive = categorySlug === DATA_SCIENCE_DISCIPLINE_SLUG;

  const clipOrdinalOffset = safePage * FEED_PAGE_SIZE;

  return (
    <div className="flex-1 bg-[var(--cds-color-grey-25)] overflow-y-auto custom-scrollbar">
      <div
        className={`relative bg-[var(--cds-color-grey-25)] min-h-[min(100%,calc(100vh-5rem))] ${feedBackdropExtraClass}`}
        data-prototype-version={version}
      >
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 md:px-6 pb-4 md:pb-5 pt-4 md:pt-5">
          <div id="feed-page-videos" data-site-surface="feed" className="max-w-[680px] mx-auto">
            {/* Item 1: the inline FeedAskQuestion composer used to render here
                (gated by `askQuestionBoardOn && qaConcept === 'submit'`). It has
                been consolidated into the single end-of-feed Ask card on Home. */}
            {/* Top bar: page title + Search/Filter icons.
                Category pills are always inside the filter panel (never inline). */}
            <div className="flex items-start gap-2 mb-3">
              <div className="flex-1 min-w-0">
                {hostedInCommunityHub ? null : (
                  <FeedPageCategoryPills
                    selectedSlug={categorySlug}
                    onSelect={onCategoryChange}
                    onOpenSavedLibrary={onNavigateToSaved}
                    headerBookmarkSaveTick={headerBookmarkSaveTick}
                    showCategoryTabs={false}
                  />
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0 pt-1">
                {/* Mode toggle — Shorts (default, video-only) vs Mixed
                    (cards: video + article + podcast). */}
                <div
                  role="tablist"
                  aria-label="Feed presentation mode"
                  className="inline-flex p-0.5 rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)]"
                >
                  {(['shorts', 'mixed'] as const).map((m) => {
                    const active = feedMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFeedMode(m)}
                        className={`px-3 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                          active
                            ? 'bg-[var(--cds-color-white)] text-[var(--cds-color-grey-975)] shadow-sm'
                            : 'text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-grey-975)]'
                        }`}
                      >
                        {m === 'shorts' ? 'Shorts' : 'Mixed'}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  aria-pressed={searchOpen}
                  aria-label={searchOpen ? 'Hide search' : 'Open search'}
                  onClick={() => setSearchOpen((o) => !o)}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    searchOpen
                      ? 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]'
                      : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-blue-25)] hover:text-[var(--cds-color-blue-700)]'
                  }`}
                >
                  <Icons.Search className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-pressed={filtersOpen}
                  aria-label={filtersOpen ? 'Hide filters' : 'Open filters'}
                  onClick={() => setFiltersOpen((o) => !o)}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    filtersOpen
                      ? 'bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)]'
                      : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-blue-25)] hover:text-[var(--cds-color-blue-700)]'
                  }`}
                >
                  {/* Filter glyph — three lines */}
                  <span aria-hidden className="block w-4 h-4">
                    <span className="block h-[2px] w-full bg-current mb-1 rounded-full" />
                    <span className="block h-[2px] w-3/4 bg-current mb-1 rounded-full" />
                    <span className="block h-[2px] w-1/2 bg-current rounded-full" />
                  </span>
                </button>
              </div>
            </div>

            {/* Item 6: Source segment promoted to a top-level pill row.
                Source is identity-shaped ("who do I want to hear from?"),
                not refinement-shaped — it belongs above the fold, not
                buried inside the filter panel. */}
            {feedSegmentationOn ? (
              <div role="tablist" aria-label="Feed source" className="flex flex-wrap items-center gap-1.5 mb-3">
                {(
                  [
                    { id: 'foryou' as const, label: 'For you' },
                    { id: 'following' as const, label: 'Following' },
                    { id: 'all' as const, label: 'All' },
                  ]
                ).map((s) => {
                  const active = segment === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSegment(s.id)}
                      className={`px-3 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                        active
                          ? 'bg-[var(--cds-color-grey-975)] text-white'
                          : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-100)]'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Item 6: active filter chips visible outside the panel. Users
                can see what's filtering and one-click clear without
                re-opening the panel. */}
            {(categorySlug !== null || activeCohortId !== null) ? (
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                {categorySlug !== null ? (
                  <button
                    type="button"
                    onClick={() => onCategoryChange(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)] hover:bg-[var(--cds-color-blue-50,var(--cds-color-blue-25))]"
                    aria-label={`Remove category filter ${FEED_PAGE_CATEGORY_CHIPS.find((c) => c.slug === categorySlug)?.label ?? categorySlug}`}
                  >
                    Category: {FEED_PAGE_CATEGORY_CHIPS.find((c) => c.slug === categorySlug)?.label ?? categorySlug}
                    <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>close</span>
                  </button>
                ) : null}
                {activeCohortId !== null ? (
                  <button
                    type="button"
                    onClick={() => setActiveCohortId(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)] hover:bg-[var(--cds-color-blue-50,var(--cds-color-blue-25))]"
                    aria-label={`Remove cohort filter ${FEED_COHORT_META[activeCohortId].pillLabel}`}
                  >
                    Cohort: {FEED_COHORT_META[activeCohortId].pillLabel}
                    <span className="material-symbols-rounded" style={{ fontSize: '14px' }} aria-hidden>close</span>
                  </button>
                ) : null}
              </div>
            ) : null}

            {searchOpen ? (
              <div className="relative mb-3">
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search videos, creators, topics…"
                  className="w-full pl-10 pr-3 py-2.5 border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cds-color-grey-600)]">
                  <Icons.Search className="w-4 h-4" />
                </span>
              </div>
            ) : null}

            {/* Item 6: Filter panel — now Category-primary with Cohort
                demoted behind a disclosure. Source is no longer in the
                panel (it moved up to a top-level segment row). */}
            {filtersOpen ? (
              <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 mb-4 space-y-3">
                {/* Category — primary filter */}
                <div>
                  <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-2">Category</p>
                  <div role="tablist" aria-label="Filter videos by category" className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={categorySlug === null}
                      onClick={() => onCategoryChange(null)}
                      className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                        categorySlug === null
                          ? 'bg-[var(--cds-color-blue-700)] text-white'
                          : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                      }`}
                    >
                      All
                    </button>
                    {FEED_PAGE_CATEGORY_CHIPS.map(({ slug, label }) => {
                      const active = categorySlug === slug;
                      return (
                        <button
                          key={slug}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => onCategoryChange(active ? null : slug)}
                          className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                            active
                              ? 'bg-[var(--cds-color-blue-700)] text-white'
                              : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cohort — demoted secondary filter behind a disclosure.
                    Auto-expands when a cohort filter is already active. */}
                <div className="pt-2 border-t border-[var(--cds-color-grey-50)]">
                  <button
                    type="button"
                    aria-expanded={cohortsExpanded || activeCohortId !== null}
                    onClick={() => setCohortsExpanded((o) => !o)}
                    className="inline-flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-grey-975)]"
                  >
                    <span className="material-symbols-rounded" style={{ fontSize: '16px' }} aria-hidden>
                      {cohortsExpanded || activeCohortId !== null ? 'expand_less' : 'expand_more'}
                    </span>
                    Refine by cohort
                  </button>
                  {(cohortsExpanded || activeCohortId !== null) ? (
                    <div role="tablist" aria-label="Filter videos by cohort" className="flex flex-wrap gap-2 mt-2">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeCohortId === null}
                        onClick={() => setActiveCohortId(null)}
                        className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                          activeCohortId === null
                            ? 'bg-[var(--cds-color-blue-700)] text-white'
                            : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                        }`}
                      >
                        All cohorts
                      </button>
                      {JOINED_FEED_COHORT_IDS.map((id) => {
                        const meta = FEED_COHORT_META[id];
                        const active = activeCohortId === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveCohortId(active ? null : id)}
                            className={`px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                              active
                                ? 'bg-[var(--cds-color-blue-700)] text-white'
                                : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                            }`}
                          >
                            {meta.pillLabel}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {videoItems.length === 0 ? (
              <div className="my-8 rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-8 text-center">
                <p className="cds-subtitle-md text-[var(--cds-color-grey-700)] mb-1">No matches</p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                  {searchQuery.trim()
                    ? 'Try a different search term or clear the search.'
                    : feedSegmentationOn && segment === 'following'
                    ? 'No videos from creators you follow yet — switch the filter to For you.'
                    : 'Try a different cohort or clear the filters.'}
                </p>
              </div>
            ) : feedMode === 'shorts' ? (
              <FeedShortsStack
                cohortId={activeCohortId ?? 'all'}
                items={videoItems}
                activeDisciplineSlugs={[...disciplineSlugsForQuery]}
                feedClipStableId={feedClipStableId}
                isClipSaved={isSaved}
                onToggleSave={onToggleSaveWithHeaderMotion}
                isClipBookmarked={dualSaveOn ? bookmarks.isSaved : undefined}
                onToggleBookmark={dualSaveOn ? onToggleBookmark : undefined}
                onShareItem={onShareClip}
                onCreatorClick={onCreatorClick}
                isCreatorFollowed={isCreatorFollowed}
                onToggleFollow={onToggleCreatorFollow}
              />
            ) : (
              <FeedTimeline
                cohortId={activeCohortId ?? 'all'}
                items={videoItems}
                activeDisciplineSlugs={[...disciplineSlugsForQuery]}
                feedClipStableId={feedClipStableId}
                isClipSaved={isSaved}
                onToggleSave={onToggleSaveWithHeaderMotion}
                isClipBookmarked={dualSaveOn ? bookmarks.isSaved : undefined}
                onToggleBookmark={dualSaveOn ? onToggleBookmark : undefined}
                onShareItem={onShareClip}
                onCreatorClick={onCreatorClick}
                onCourseClick={onCourseClick}
                isCreatorFollowed={isCreatorFollowed}
                onToggleFollow={onToggleCreatorFollow}
                discoverySlots={discoverySlots}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
