import React from 'react';
import {
  DATA_SCIENCE_DISCIPLINE_SLUG,
  FEED_DATA_SCIENCE_PREVIEW_VIDEOS,
} from '../../constants/feedPreviewVideos';
import type { FeedCohortId, FeedPlaceholderItem } from '../../constants/feedCohorts';
import { FeedMediaCard } from './FeedMediaCard';
import { FollowButton } from '../FollowButton';

/** Minimal creator info passed as inline discovery slots between feed items.
 *
 * The "sample" feedback (Items 8 follow-up): a creator suggestion in the feed
 * should look like a content card (so users see what they're following) with
 * a Sponsored chip (transparent disclosure) and a "Because X" reason line.
 */
export interface FeedCreatorSlot {
  name: string;
  blurb: string;
  tags: string[];
  brand: string;
  followers: string;
  isFollowed: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** Optional clip thumbnail/title from this creator's catalog — shown so the
   * user has a real reason to follow, not just a name + blurb. */
  sampleItem?: { title: string; type: 'video' | 'article' | 'podcast'; meta?: string };
  /** "Because X" reason line — e.g. "Because you follow Andrew Ng" or
   * "Because you're exploring AI". Stable per slot. */
  becauseReason?: string;
}

/** Inline creator-discovery card — content-card treatment with Sponsored
 * disclosure + "Because X" reason line + sample clip preview.
 *
 * Hash-derived thumbnail gradient (matches the ContentCard pattern in
 * CreatorProfile) so the card reads as a real piece of media even without
 * real video data. The play glyph indicates the clip is the creator's
 * sample content.
 */
const FeedInlineCreatorCard: React.FC<{ slot: FeedCreatorSlot }> = ({ slot }) => {
  const initials = slot.name.slice(0, 2).toUpperCase();
  // Stable gradient per creator, used for the sample-clip thumbnail.
  const tint = React.useMemo(() => {
    let n = 2166136261;
    for (let i = 0; i < slot.name.length; i += 1) {
      n ^= slot.name.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    const tints = [
      'from-[var(--cds-color-blue-700)] to-[var(--cds-color-purple-950)]',
      'from-[var(--cds-color-pink-700)] to-[var(--cds-color-yellow-700)]',
      'from-[var(--cds-color-green-700)] to-[var(--cds-color-blue-700)]',
      'from-[var(--cds-color-purple-950)] to-[var(--cds-color-pink-700)]',
      'from-[var(--cds-color-yellow-700)] to-[var(--cds-color-red-700)]',
    ];
    return tints[n % tints.length];
  }, [slot.name]);

  return (
    <article className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] overflow-hidden">
      <div className="flex items-stretch gap-3">
        {/* Sample clip thumbnail — gradient + play glyph */}
        <button
          type="button"
          onClick={slot.onOpen}
          aria-label={`Open ${slot.name}${slot.sampleItem ? ` — ${slot.sampleItem.title}` : ''}`}
          className={`relative shrink-0 w-40 aspect-video bg-gradient-to-br ${tint} text-white flex items-center justify-center hover:opacity-95 transition-opacity`}
        >
          <span
            className="material-symbols-rounded"
            style={{ fontSize: '36px', fontVariationSettings: "'FILL' 1" }}
            aria-hidden
          >
            play_arrow
          </span>
          {slot.sampleItem?.meta ? (
            <span className="absolute bottom-1.5 right-1.5 cds-body-tertiary text-white bg-black/45 backdrop-blur-[2px] px-1.5 py-0.5 rounded-[var(--cds-border-radius-50)]">
              {slot.sampleItem.meta}
            </span>
          ) : null}
        </button>

        {/* Right-side metadata */}
        <div className="flex-1 min-w-0 py-3 pr-3 flex flex-col gap-1">
          {/* Top row: Sponsored disclosure + Because reason */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-1.5 py-0 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]">
              Sponsored
            </span>
            {slot.becauseReason ? (
              <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] italic truncate">
                {slot.becauseReason}
              </span>
            ) : null}
          </div>

          {/* Title — the sample clip's title, not the creator name */}
          {slot.sampleItem ? (
            <button
              type="button"
              onClick={slot.onOpen}
              className="cds-subtitle-sm text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)] transition-colors text-left line-clamp-2 mt-0.5"
            >
              {slot.sampleItem.title}
            </button>
          ) : null}

          {/* Creator attribution + Follow button */}
          <div className="mt-auto pt-1 flex items-center gap-2 min-w-0">
            <span
              className="shrink-0 h-6 w-6 rounded-full flex items-center justify-center text-white cds-body-tertiary font-semibold"
              style={{ backgroundColor: slot.brand }}
              aria-hidden
            >
              {initials}
            </span>
            <button
              type="button"
              onClick={slot.onOpen}
              className="cds-body-tertiary text-[var(--cds-color-grey-900)] hover:text-[var(--cds-color-blue-700)] transition-colors truncate"
            >
              {slot.name}
            </button>
            <FollowButton
              isFollowed={slot.isFollowed}
              onClick={slot.onToggle}
              size="sm"
              className="ml-auto shrink-0"
              ariaLabel={`${slot.isFollowed ? 'Unfollow' : 'Follow'} ${slot.name}`}
            />
          </div>
        </div>
      </div>
    </article>
  );
};

interface FeedTimelineProps {
  cohortId: FeedCohortId | 'all';
  items: FeedPlaceholderItem[];
  /** When `data-science` is selected, first two timeline videos use Sprint 2 preview clips. */
  activeDisciplineSlugs?: string[];
  feedClipStableId?: (item: FeedPlaceholderItem, clipSrc: string) => string;
  isClipSaved?: (id: string) => boolean;
  onToggleSave?: (item: FeedPlaceholderItem, clipSrc: string) => void;
  isClipBookmarked?: (id: string) => boolean;
  onToggleBookmark?: (item: FeedPlaceholderItem, clipSrc: string) => void;
  onShareItem?: (item: FeedPlaceholderItem, clipSrc: string) => void;
  onCreatorClick?: (name: string) => void;
  onCourseClick?: (title: string, partner: string | null) => void;
  isCreatorFollowed?: (name: string) => boolean;
  onToggleFollow?: (name: string) => void;
  /** Optional creator cards to inject every 4 feed items */
  discoverySlots?: FeedCreatorSlot[];
}

export const FeedTimeline: React.FC<FeedTimelineProps> = ({
  cohortId,
  items,
  activeDisciplineSlugs = [],
  feedClipStableId,
  isClipSaved,
  onToggleSave,
  isClipBookmarked,
  onToggleBookmark,
  onShareItem,
  onCreatorClick,
  onCourseClick,
  isCreatorFollowed,
  onToggleFollow,
  discoverySlots,
}) => {
  const dataScienceDisciplineActive = activeDisciplineSlugs.includes(DATA_SCIENCE_DISCIPLINE_SLUG);
  let videoOrdinal = 0;

  return (
    <div className="space-y-6">
      {items.map((item, i) => {
        let feedPreviewVideoSrc: string | undefined;
        if (item.type === 'video') {
          if (dataScienceDisciplineActive && videoOrdinal < FEED_DATA_SCIENCE_PREVIEW_VIDEOS.length) {
            feedPreviewVideoSrc = FEED_DATA_SCIENCE_PREVIEW_VIDEOS[videoOrdinal];
          }
          videoOrdinal += 1;
        }

        const clipSrc = feedPreviewVideoSrc ?? `feed::${item.title}`;
        const clipId = feedClipStableId ? feedClipStableId(item, clipSrc) : '';
        const liked = isClipSaved && clipId ? isClipSaved(clipId) : false;
        const bookmarked = isClipBookmarked && clipId ? isClipBookmarked(clipId) : false;
        const creatorFollowed =
          isCreatorFollowed && item.clipCreatorName ? isCreatorFollowed(item.clipCreatorName) : false;

        // Inject a creator discovery card after every 4th feed item
        const creatorSlotIndex = discoverySlots && (i + 1) % 4 === 0
          ? Math.floor((i + 1) / 4) - 1
          : -1;
        const creatorSlot = creatorSlotIndex >= 0 && discoverySlots && creatorSlotIndex < discoverySlots.length
          ? discoverySlots[creatorSlotIndex]
          : null;

        return (
          <React.Fragment key={`${cohortId}-${i}-${item.type}`}>
            <FeedMediaCard
              item={item}
              feedPreviewVideoSrc={feedPreviewVideoSrc}
              likeControl={
                onToggleSave
                  ? { saved: liked, onToggle: () => onToggleSave(item, clipSrc) }
                  : undefined
              }
              bookmarkControl={
                onToggleBookmark
                  ? { saved: bookmarked, onToggle: () => onToggleBookmark(item, clipSrc) }
                  : undefined
              }
              onShareItem={onShareItem ? () => onShareItem(item, clipSrc) : undefined}
              onCreatorClick={onCreatorClick}
              onCourseClick={onCourseClick}
              isCreatorFollowed={creatorFollowed}
              onToggleFollow={onToggleFollow}
            />
            {creatorSlot && <FeedInlineCreatorCard slot={creatorSlot} />}
          </React.Fragment>
        );
      })}
    </div>
  );
};
