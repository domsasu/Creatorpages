import React from 'react';
import {
  DATA_SCIENCE_DISCIPLINE_SLUG,
  FEED_DATA_SCIENCE_PREVIEW_VIDEOS,
} from '../../constants/feedPreviewVideos';
import type { FeedCohortId, FeedPlaceholderItem } from '../../constants/feedCohorts';
import { FeedMediaCard } from './FeedMediaCard';
import { FollowButton } from '../FollowButton';

/** Minimal creator info passed as inline discovery slots between feed items */
export interface FeedCreatorSlot {
  name: string;
  blurb: string;
  tags: string[];
  brand: string;
  followers: string;
  isFollowed: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

/** Compact creator-discovery card injected between feed items.
 * Item 8 of design critique: prior treatment was a white card with border +
 * filled blue Follow button, which read as a promoted/ad slot. Now:
 *   - tinted grey-25 bg, no border (reads as an interlude, not a unit)
 *   - smaller avatar (h-8) and tighter padding
 *   - hashtag chips dropped (visual noise)
 *   - small editorial eyebrow "Suggested creator" instead of looking like
 *     ambient content
 *   - canonical FollowButton at size="sm"
 */
const FeedInlineCreatorCard: React.FC<{ slot: FeedCreatorSlot }> = ({ slot }) => {
  const initials = slot.name.slice(0, 2).toUpperCase();
  return (
    <div className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-25)] px-4 py-3 flex items-center gap-3">
      <button
        type="button"
        onClick={slot.onOpen}
        className="shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-white cds-body-tertiary font-semibold"
        style={{ backgroundColor: slot.brand }}
        aria-label={`Open ${slot.name}`}
      >
        {initials}
      </button>

      <div className="flex-1 min-w-0">
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-0.5">Suggested creator</p>
        <button
          type="button"
          onClick={slot.onOpen}
          className="cds-subtitle-sm text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)] transition-colors text-left truncate block"
        >
          {slot.name}
        </button>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">{slot.blurb}</p>
      </div>

      <FollowButton
        isFollowed={slot.isFollowed}
        onClick={slot.onToggle}
        size="sm"
        className="shrink-0"
        ariaLabel={`${slot.isFollowed ? 'Unfollow' : 'Follow'} ${slot.name}`}
      />
    </div>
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
