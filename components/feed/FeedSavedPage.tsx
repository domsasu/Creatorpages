import React, { useCallback, useState } from 'react';
import { useVersion, useFeature } from '../../VersionContext';
import type { FeedPlaceholderItem } from '../../constants/feedCohorts';
import { FeedPageCategoryPills } from './FeedPageCategoryPills';
import { FullFeedVideoMosaic } from './FullFeedVideoMosaic';
import { useFeedSavedClips, useFeedBookmarkedClips } from './feedSavedClips';

export interface FeedSavedPageProps {
  /** Return to the main explore feed. */
  onBackToFeed: () => void;
  onOpenSavedLibrary?: () => void;
}

type SavedTab = 'liked' | 'bookmarked';

/**
 * Liked + Saved-for-later library. V2 shows two tabs; V1 (single-save) shows just Liked videos.
 */
export const FeedSavedPage: React.FC<FeedSavedPageProps> = ({
  onBackToFeed,
  onOpenSavedLibrary,
}) => {
  const { version } = useVersion();
  const feedBackdropExtraClass = (useFeature('feedBackdropExtraClass') as string | undefined) ?? '';
  const dualSaveOn = useFeature('videoCardDualSave') === true;
  const liked = useFeedSavedClips();
  const bookmarks = useFeedBookmarkedClips();
  const [activeTab, setActiveTab] = useState<SavedTab>('liked');
  const [headerBookmarkSaveTick, setHeaderBookmarkSaveTick] = useState(0);

  const onToggleLikeWithHeaderMotion = useCallback(
    (item: FeedPlaceholderItem, clipSrc: string) => {
      const id = liked.feedClipStableId(item, clipSrc);
      const was = liked.isSaved(id);
      liked.toggleSave(item, clipSrc);
      if (!was) {
        setHeaderBookmarkSaveTick((n) => n + 1);
      }
    },
    [liked]
  );

  const showingTab: SavedTab = dualSaveOn ? activeTab : 'liked';
  const showingClips = showingTab === 'liked' ? liked.saved : bookmarks.saved;
  const pageTitle = showingTab === 'liked' ? 'Liked videos' : 'Saved for later';

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-grey-25)]">
      <div
        className={`relative min-h-[min(100%,calc(100vh-5rem))] bg-[var(--cds-color-grey-25)] ${feedBackdropExtraClass}`}
        data-prototype-version={version}
      >
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 md:px-6 pb-4 md:pb-5 pt-4 md:pt-5">
          <div id="feed-page-videos" data-site-surface="feed">
            <FeedPageCategoryPills
              pageTitle={pageTitle}
              savedPageActive
              selectedSlug={null}
              onSelect={() => {}}
              onBack={onBackToFeed}
              showCategoryTabs={false}
              onOpenSavedLibrary={onOpenSavedLibrary}
              headerBookmarkSaveTick={headerBookmarkSaveTick}
            />
            {dualSaveOn ? (
              <div
                role="tablist"
                aria-label="Saved videos collections"
                className="flex gap-1 mb-4 border-b border-[var(--cds-color-grey-100)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'liked'}
                  onClick={() => setActiveTab('liked')}
                  className={`px-3 py-2 cds-subtitle-sm border-b-2 -mb-px transition-colors ${
                    activeTab === 'liked'
                      ? 'border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)]'
                      : 'border-transparent text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)]'
                  }`}
                >
                  Liked ({liked.saved.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'bookmarked'}
                  onClick={() => setActiveTab('bookmarked')}
                  className={`px-3 py-2 cds-subtitle-sm border-b-2 -mb-px transition-colors ${
                    activeTab === 'bookmarked'
                      ? 'border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)]'
                      : 'border-transparent text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)]'
                  }`}
                >
                  Saved for later ({bookmarks.saved.length})
                </button>
              </div>
            ) : null}
            <FullFeedVideoMosaic
              mode="saved"
              savedClips={showingClips}
              isClipSaved={liked.isSaved}
              onToggleSave={onToggleLikeWithHeaderMotion}
              feedClipStableId={liked.feedClipStableId}
              isClipBookmarked={dualSaveOn ? bookmarks.isSaved : undefined}
              onToggleBookmark={dualSaveOn ? bookmarks.toggleSave : undefined}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
