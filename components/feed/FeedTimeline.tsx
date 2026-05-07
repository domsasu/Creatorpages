import React from 'react';
import {
  DATA_SCIENCE_DISCIPLINE_SLUG,
  FEED_DATA_SCIENCE_PREVIEW_VIDEOS,
} from '../../constants/feedPreviewVideos';
import type { FeedCohortId, FeedPlaceholderItem } from '../../constants/feedCohorts';
import { FeedMediaCard } from './FeedMediaCard';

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

/** Compact creator-discovery card injected between feed items */
const FeedInlineCreatorCard: React.FC<{ slot: FeedCreatorSlot }> = ({ slot }) => {
  const initials = slot.name.slice(0, 2).toUpperCase();
  return (
    <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] px-4 py-3 flex items-center gap-4">
      {/* Avatar */}
      <button
        type="button"
        onClick={slot.onOpen}
        className="shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-white cds-body-secondary font-semibold"
        style={{ backgroundColor: slot.brand }}
        aria-label={`Open ${slot.name}`}
      >
        {initials}
      </button>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <button
          type="button"
          onClick={slot.onOpen}
          className="cds-subtitle-sm text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)] transition-colors text-left truncate block"
        >
          {slot.name}
        </button>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">{slot.blurb}</p>
        {slot.tags.length > 0 && (
          <div className="flex gap-1 mt-1 flex-wrap">
            {slot.tags.slice(0, 3).map((t) => (
              <span key={t} className="px-1.5 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-purple-25,var(--cds-color-grey-50))] text-[var(--cds-color-purple-700,var(--cds-color-grey-700))]">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Meta + follow */}
      <div className="shrink-0 flex flex-col items-end gap-2">
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{slot.followers} followers</p>
        <button
          type="button"
          aria-pressed={slot.isFollowed}
          onClick={slot.onToggle}
          className={`px-3 py-1.5 cds-action-secondary rounded-[var(--cds-border-radius-100)] transition-colors text-sm ${
            slot.isFollowed
              ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)]'
              : 'bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)]'
          }`}
        >
          {slot.isFollowed ? 'Following ✓' : '+ Follow'}
        </button>
      </div>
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
