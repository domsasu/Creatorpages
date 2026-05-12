import React from 'react';
import {
  DATA_SCIENCE_DISCIPLINE_SLUG,
  FEED_DATA_SCIENCE_PREVIEW_VIDEOS,
} from '../../constants/feedPreviewVideos';
import type { FeedCohortId, FeedPlaceholderItem } from '../../constants/feedCohorts';
import { FeedMediaCard } from './FeedMediaCard';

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

/**
 * Inline creator suggestion = a real FeedMediaCard with two extra props
 * (isSponsored + becauseOverride). Visually identical to surrounding feed
 * items by construction — no lookalike component, no visual drift.
 *
 * The slot's sampleItem (title/type/meta) is synthesized into a
 * FeedPlaceholderItem so FeedMediaCard can render it uniformly.
 */
function slotAsFeedItem(slot: FeedCreatorSlot): FeedPlaceholderItem {
  const sample = slot.sampleItem;
  return {
    type: sample?.type ?? 'video',
    title: sample?.title ?? `Latest from ${slot.name}`,
    subtitle: slot.blurb,
    meta: sample?.meta ?? '',
    clipCreatorName: slot.name,
    // No hashtag chips / liked-by here — the Sponsored chip + Because line
    // carry all the social context this card needs.
    socialContextTags: [],
  };
}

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
            {creatorSlot && (
              <FeedMediaCard
                item={slotAsFeedItem(creatorSlot)}
                onCreatorClick={() => creatorSlot.onOpen()}
                isCreatorFollowed={creatorSlot.isFollowed}
                onToggleFollow={() => creatorSlot.onToggle()}
                isSponsored
                becauseOverride={creatorSlot.becauseReason}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
