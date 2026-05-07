import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useCommunityProfile, ALL_COMMUNITY_GROUPS, CommunityGroup } from './communityProfile';
import { ProfilePreviewModal } from './ProfilePreviewModal';

export interface MyCommunityProfileProps {
  /** Sign-in gate prompt for opting in / joining groups while logged out. */
  onRequireSignIn?: (prompt: string) => void;
  /** Whether the active user is currently logged in. */
  isLoggedIn?: boolean;
}

// ---------------------------------------------------------------------------
// GroupsEditModal — search/add/remove groups
// ---------------------------------------------------------------------------
interface GroupsEditModalProps {
  open: boolean;
  onClose: () => void;
  joinedGroups: string[];
  leaderboardGroupId: string | null;
  onToggle: (id: string) => void;
  onSetLeaderboard: (id: string) => void;
}

const GroupsEditModal: React.FC<GroupsEditModalProps> = ({
  open,
  onClose,
  joinedGroups,
  leaderboardGroupId,
  onToggle,
  onSetLeaderboard,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? ALL_COMMUNITY_GROUPS.filter(
        (g) =>
          g.hashtag.toLowerCase().includes(q) ||
          g.blurb.toLowerCase().includes(q)
      )
    : ALL_COMMUNITY_GROUPS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 py-10 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="groups-edit-title"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--cds-color-utility-overlay,rgba(0,0,0,0.5))]"
      />

      <div className="relative w-full max-w-[560px] rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level3)] overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--cds-color-grey-100)]">
          <p id="groups-edit-title" className="cds-subtitle-md text-[var(--cds-color-grey-975)]">
            Edit your groups
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-100)]"
          >
            <span className="material-symbols-rounded" style={{ fontSize: '18px' }} aria-hidden>
              close
            </span>
          </button>
        </div>

        {/* Search */}
        <div className="px-5 pt-4 pb-2">
          <div className="flex items-center gap-2 rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-grey-400)] px-3 py-2 bg-[var(--cds-color-white)] focus-within:border-[var(--cds-color-blue-700)]">
            <span className="material-symbols-rounded text-[var(--cds-color-grey-600)]" style={{ fontSize: '18px' }} aria-hidden>
              search
            </span>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search groups…"
              className="flex-1 bg-transparent cds-body-primary text-[var(--cds-color-grey-975)] outline-none placeholder:text-[var(--cds-color-grey-600)]"
            />
          </div>
        </div>

        {/* Group list */}
        <ul className="px-3 pb-3 max-h-[420px] overflow-y-auto divide-y divide-[var(--cds-color-grey-50)]">
          {filtered.length === 0 ? (
            <li className="px-2 py-6 text-center cds-body-secondary text-[var(--cds-color-grey-700)]">
              No groups match "{query}"
            </li>
          ) : (
            filtered.map((g: CommunityGroup) => {
              const isJoined = joinedGroups.includes(g.id);
              const isLb = leaderboardGroupId === g.id;
              return (
                <li
                  key={g.id}
                  className="flex items-center gap-3 px-2 py-2.5 rounded-[var(--cds-border-radius-100)]"
                >
                  {/* Star — set leaderboard group (only if joined) */}
                  <button
                    type="button"
                    aria-label={isLb ? `${g.hashtag} is your leaderboard group` : `Set ${g.hashtag} as leaderboard group`}
                    disabled={!isJoined}
                    onClick={() => isJoined && onSetLeaderboard(g.id)}
                    className={`shrink-0 transition-colors ${
                      isLb
                        ? 'text-[var(--cds-color-yellow-700)]'
                        : isJoined
                        ? 'text-[var(--cds-color-grey-300)] hover:text-[var(--cds-color-yellow-700)]'
                        : 'text-[var(--cds-color-grey-200)] cursor-default'
                    }`}
                  >
                    <span aria-hidden style={{ fontSize: '18px' }}>
                      {isLb ? '★' : '☆'}
                    </span>
                  </button>

                  {/* Icon */}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-50)]">
                    <span
                      className={`material-symbols-rounded ${g.iconTint}`}
                      style={{ fontSize: '18px' }}
                      aria-hidden
                    >
                      {g.icon}
                    </span>
                  </span>

                  {/* Label */}
                  <div className="flex-1 min-w-0">
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">
                      #{g.hashtag}
                    </p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">
                      {g.blurb}
                    </p>
                  </div>

                  {/* Member count */}
                  <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] shrink-0 tabular-nums">
                    {g.members.toLocaleString()}
                  </span>

                  {/* Add / Remove */}
                  <button
                    type="button"
                    onClick={() => onToggle(g.id)}
                    aria-pressed={isJoined}
                    className={`shrink-0 rounded-[var(--cds-border-radius-400)] border px-3 py-1 cds-action-secondary transition-colors ${
                      isJoined
                        ? 'border-[var(--cds-color-grey-400)] text-[var(--cds-color-grey-700)] hover:border-[var(--cds-color-red-700)] hover:text-[var(--cds-color-red-700)]'
                        : 'border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)]'
                    }`}
                  >
                    {isJoined ? 'Remove' : '+ Join'}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--cds-color-grey-100)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-2"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// MyCommunityProfile
// ---------------------------------------------------------------------------
export const MyCommunityProfile: React.FC<MyCommunityProfileProps> = ({
  onRequireSignIn,
  isLoggedIn = true,
}) => {
  const {
    profile,
    setOptedIn,
    regeneratePseudonym,
    toggleGroup,
    setLeaderboardGroup,
    isInGroup,
  } = useCommunityProfile();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [groupsModalOpen, setGroupsModalOpen] = useState(false);

  const requireAuth = useCallback(
    (prompt: string, fn: () => void) => {
      if (!isLoggedIn && onRequireSignIn) {
        onRequireSignIn(prompt);
        return;
      }
      fn();
    },
    [isLoggedIn, onRequireSignIn]
  );

  const handleOptInChange = useCallback(
    (checked: boolean) => {
      requireAuth('Sign in to participate in the community.', () => {
        setOptedIn(checked);
        if (checked) setPreviewOpen(true); // auto-open preview when turning on
      });
    },
    [requireAuth, setOptedIn]
  );

  const joinedGroupObjs = ALL_COMMUNITY_GROUPS.filter((g) =>
    profile.joinedGroups.includes(g.id)
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">My community profile</p>
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
            How you show up to other learners on Coursera.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="inline-flex items-center gap-2 cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] rounded-[var(--cds-border-radius-100)] px-4 py-2"
        >
          <span className="material-symbols-rounded" style={{ fontSize: '18px' }} aria-hidden>
            visibility
          </span>
          Preview my profile
        </button>
      </div>

      {/* Participation toggle */}
      <section className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className="material-symbols-rounded text-[var(--cds-color-blue-700)] mt-0.5"
              style={{ fontSize: '24px' }}
              aria-hidden
            >
              groups
            </span>
            <div className="min-w-0">
              <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Community participation</p>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                When on, your pseudonym shows up on leaderboards and group activity. Off by default.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={profile.optedIn}
              onChange={(e) => handleOptInChange(e.target.checked)}
              aria-label="Community participation toggle"
            />
            <span className="relative h-6 w-11 rounded-full bg-[var(--cds-color-grey-200)] peer-checked:bg-[var(--cds-color-blue-700)] transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
          </label>
        </div>
      </section>

      {/* Pseudonym */}
      <section className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5">
        <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-1">Leaderboard display name</p>
        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-3">
          Your pseudonym appears on leaderboards and group activity instead of your real name.
        </p>
        <div className="rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-grey-200)] px-3 py-2 cds-body-primary text-[var(--cds-color-grey-975)] mb-3">
          {profile.pseudonym}
        </div>
        <button
          type="button"
          onClick={regeneratePseudonym}
          className="cds-action-secondary text-[var(--cds-color-blue-700)] hover:underline inline-flex items-center gap-1"
        >
          <span className="material-symbols-rounded" style={{ fontSize: '16px' }} aria-hidden>
            refresh
          </span>
          Regenerate
        </button>
      </section>

      {/* Groups */}
      <section className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">Your groups</p>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
              {joinedGroupObjs.length === 0
                ? 'Not in any groups yet.'
                : `${joinedGroupObjs.length} joined · ⭐ = leaderboard default`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => requireAuth('Sign in to edit your groups.', () => setGroupsModalOpen(true))}
            aria-label="Edit groups"
            className="inline-flex items-center gap-1.5 cds-action-secondary text-[var(--cds-color-blue-700)] border border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] rounded-[var(--cds-border-radius-100)] px-3 py-1.5"
          >
            <span className="material-symbols-rounded" style={{ fontSize: '16px' }} aria-hidden>
              add
            </span>
            Edit
          </button>
        </div>

        {joinedGroupObjs.length === 0 ? (
          <p className="cds-body-secondary text-[var(--cds-color-grey-700)] py-2">
            Join groups to get topical content in your feed and appear on leaderboards.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {joinedGroupObjs.map((g) => {
              const isLb = profile.leaderboardGroupId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() =>
                    requireAuth(`Sign in to change leaderboard group.`, () =>
                      setLeaderboardGroup(g.id)
                    )
                  }
                  aria-pressed={isLb}
                  title={isLb ? 'Leaderboard default group' : `Set #${g.hashtag} as leaderboard default`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--cds-border-radius-400)] border cds-action-secondary transition-colors ${
                    isLb
                      ? 'bg-[var(--cds-color-yellow-25,#fffbeb)] border-[var(--cds-color-yellow-700)] text-[var(--cds-color-grey-975)]'
                      : 'bg-[var(--cds-color-white)] border-[var(--cds-color-grey-200)] text-[var(--cds-color-grey-700)] hover:border-[var(--cds-color-grey-400)]'
                  }`}
                >
                  {isLb ? (
                    <span aria-hidden style={{ fontSize: '14px' }}>
                      ⭐
                    </span>
                  ) : (
                    <span
                      className={`material-symbols-rounded ${g.iconTint}`}
                      style={{ fontSize: '14px' }}
                      aria-hidden
                    >
                      {g.icon}
                    </span>
                  )}
                  #{g.hashtag}
                </button>
              );
            })}
          </div>
        )}

        {joinedGroupObjs.length > 0 && (
          <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-3">
            Tap a group chip to set it as your leaderboard default (⭐). All groups appear as hashtags on your public profile.
          </p>
        )}
      </section>

      {/* Privacy hint when opted out */}
      {!profile.optedIn ? (
        <div className="rounded-[var(--cds-border-radius-200)] border border-dashed border-[var(--cds-color-grey-200)] p-4 cds-body-secondary text-[var(--cds-color-grey-700)] flex items-start gap-3">
          <span
            className="material-symbols-rounded text-[var(--cds-color-grey-700)] shrink-0"
            style={{ fontSize: '20px' }}
            aria-hidden
          >
            shield
          </span>
          <span>
            <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)] block mb-0.5">
              You're private right now
            </span>
            Other learners can't see your activity, leaderboard placement, or the groups you've
            joined. Toggle community participation on to start showing up.
          </span>
        </div>
      ) : null}

      <GroupsEditModal
        open={groupsModalOpen}
        onClose={() => setGroupsModalOpen(false)}
        joinedGroups={profile.joinedGroups}
        leaderboardGroupId={profile.leaderboardGroupId}
        onToggle={toggleGroup}
        onSetLeaderboard={setLeaderboardGroup}
      />

      <ProfilePreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </div>
  );
};
