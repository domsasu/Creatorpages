import React from 'react';
import { FeedPage } from '../FeedPage';
import { CreatorsDirectory } from '../CreatorsDirectory';
import { MyCommunityProfile } from './MyCommunityProfile';
import { CohortsDirectory } from './CohortsDirectory';
import type { FeedCohortId } from '../../constants/feedCohorts';

/** The sub-sections that live under the Community top-nav. Activity lives elsewhere
 * (a person's profile, or shared into Feed / a Challenge). Ask Coursera is a global modal,
 * not a sub-tab — the ingress lives on Home. */
export type CommunitySubTab = 'feed' | 'creators' | 'challenges' | 'cohorts' | 'profile';

export interface CommunityHubProps {
  activeTab: CommunitySubTab;
  /** Reserved for keyboard-driven sub-tab cycling — top-nav dropdown drives this in normal use. */
  onTabChange: (tab: CommunitySubTab) => void;

  /** Whether the active user is currently logged in. */
  isLoggedIn?: boolean;
  /** Sign-in gate prompt for opting in / joining groups while logged out. */
  onRequireSignIn?: (prompt: string) => void;

  /** Feed sub-tab plumbing — passes through to FeedPage. */
  feedCategorySlug: string | null;
  onFeedCategoryChange: (slug: string | null) => void;
  onNavigateToSavedFeed?: () => void;
  onNavigateToCourseXDP?: (courseTitle: string, partnerName: string | null) => void;

  /** Creator profile click-through (used by Creators directory + FeedPage). */
  onOpenCreator: (name: string) => void;
  /** Cohort profile click-through (used by the Cohorts sub-tab). */
  onOpenCohort?: (id: FeedCohortId) => void;
}

export const CommunityHub: React.FC<CommunityHubProps> = ({
  activeTab,
  isLoggedIn = true,
  onRequireSignIn,
  feedCategorySlug,
  onFeedCategoryChange,
  onNavigateToSavedFeed,
  onNavigateToCourseXDP,
  onOpenCreator,
  onOpenCohort,
}) => {
  // Feed sub-tab uses its own internal hero / chrome; the others get a max-width content shell.
  const onFeedTab = activeTab === 'feed';

  return (
    <div className="w-full overflow-y-auto">
      {/* No second-level switcher — sub-tab navigation lives on the top-nav Community dropdown. */}

      {/* Active sub-tab body */}
      {onFeedTab ? (
        <FeedPage
          categorySlug={feedCategorySlug}
          onCategoryChange={onFeedCategoryChange}
          onNavigateToSaved={onNavigateToSavedFeed}
          onNavigateToCourseXDP={onNavigateToCourseXDP}
          onNavigateToCreator={onOpenCreator}
          onRequestSignIn={onRequireSignIn}
          hostedInCommunityHub
        />
      ) : (
        <div className="max-w-[1200px] mx-auto px-6 py-6">
          {activeTab === 'creators' && (
            <CreatorsDirectory
              onOpenCreator={onOpenCreator}
              onRequireSignIn={onRequireSignIn}
            />
          )}
          {activeTab === 'challenges' && (
            <div className="py-12 text-center">
              <span className="material-symbols-rounded text-[var(--cds-color-grey-400)] mb-3 block" style={{ fontSize: 48 }}>emoji_events</span>
              <p className="cds-subtitle-md text-[var(--cds-color-grey-700)]">Placeholder</p>
            </div>
          )}
          {activeTab === 'cohorts' && (
            <CohortsDirectory
              onOpenCohort={(id) => onOpenCohort?.(id)}
            />
          )}
          {activeTab === 'profile' && (
            <MyCommunityProfile
              onRequireSignIn={onRequireSignIn}
              isLoggedIn={isLoggedIn}
            />
          )}
        </div>
      )}
    </div>
  );
};
