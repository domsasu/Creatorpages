import React, { useEffect } from 'react';
import { useCommunityProfile, ALL_COMMUNITY_GROUPS } from './communityProfile';
import { useFollowedCreators } from '../feed/followedCreators';

export interface ProfilePreviewModalProps {
  open: boolean;
  onClose: () => void;
}

/** Simulated leaderboard rank — deterministic from pseudonym so it doesn't jitter. */
function simulatedRank(pseudonym: string): number {
  let h = 0;
  for (let i = 0; i < pseudonym.length; i++) {
    h = ((h << 5) - h + pseudonym.charCodeAt(i)) | 0;
  }
  return (Math.abs(h) % 84) + 8; // range 8–91
}

/** Sample recently-liked clips shown on the public profile. */
const SAMPLE_LIKED = [
  { title: "What's next for Generative AI", creator: 'Andrew Ng', type: 'video' },
  { title: 'Power BI for Analysts — Module 3', creator: 'Microsoft', type: 'video' },
  { title: 'SQL Window Functions Deep Dive', creator: 'Google', type: 'article' },
];

/** Modal that shows the user how their pseudonymous profile appears to other learners. */
export const ProfilePreviewModal: React.FC<ProfilePreviewModalProps> = ({ open, onClose }) => {
  const { profile } = useCommunityProfile();
  const { followed } = useFollowedCreators();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const joinedGroups = ALL_COMMUNITY_GROUPS.filter((g) => profile.joinedGroups.includes(g.id));
  const lbGroup = ALL_COMMUNITY_GROUPS.find((g) => g.id === profile.leaderboardGroupId) ?? null;
  const initials =
    profile.pseudonym.replace(/[^A-Z]/g, '').slice(0, 2) ||
    profile.pseudonym.slice(0, 2).toUpperCase();
  const rank = simulatedRank(profile.pseudonym);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 py-10 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-preview-title"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 bg-[var(--cds-color-utility-overlay,rgba(0,0,0,0.5))]"
      />

      <div className="relative w-full max-w-[640px] rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level3)] overflow-hidden my-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[var(--cds-color-grey-100)] bg-[var(--cds-color-grey-25)]">
          <div className="inline-flex items-center gap-2 cds-body-tertiary text-[var(--cds-color-grey-700)]">
            <span className="material-symbols-rounded" style={{ fontSize: '16px' }} aria-hidden>
              visibility
            </span>
            <span id="profile-preview-title">Preview · this is what other learners see</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--cds-color-grey-700)] hover:bg-[var(--cds-color-grey-100)]"
          >
            <span className="material-symbols-rounded" style={{ fontSize: '18px' }} aria-hidden>
              close
            </span>
          </button>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* PRIVATE STATE                                                        */}
        {/* ------------------------------------------------------------------ */}
        {!profile.optedIn ? (
          <div className="p-8 text-center">
            <span
              className="material-symbols-rounded text-[var(--cds-color-grey-600)] block mb-2"
              style={{ fontSize: '32px' }}
              aria-hidden
            >
              shield_person
            </span>
            <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-1">Your profile is private</p>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)] max-w-md mx-auto mb-4">
              Other learners can't see your pseudonym, joined groups, leaderboard placement, or
              activity. Turn on community participation to start showing up.
            </p>

            {/* Blurred preview skeleton */}
            <div className="mt-4 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-4 text-left select-none pointer-events-none" style={{ filter: 'blur(3px)', opacity: 0.5 }}>
              <div className="flex items-center gap-3 mb-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-white cds-subtitle-md">
                  {initials}
                </span>
                <div>
                  <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">{profile.pseudonym}</p>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-700)]">
                    {joinedGroups.length} group{joinedGroups.length === 1 ? '' : 's'} · follows {followed.length}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {joinedGroups.slice(0, 3).map((g) => (
                  <span
                    key={g.id}
                    className="px-2 py-0.5 rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] border border-[var(--cds-color-grey-100)] cds-body-tertiary text-[var(--cds-color-grey-600)]"
                  >
                    #{g.hashtag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* ---------------------------------------------------------------- */
          /* PUBLIC STATE                                                       */
          /* ---------------------------------------------------------------- */
          <div>
            {/* PLACEHOLDER banner */}
            <div className="mx-5 mt-4 rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-yellow-25,#fffbeb)] border border-[var(--cds-color-yellow-200,#fde68a)] px-3 py-2 flex items-start gap-2">
              <span
                className="material-symbols-rounded text-[var(--cds-color-yellow-700)] shrink-0 mt-0.5"
                style={{ fontSize: '16px' }}
                aria-hidden
              >
                construction
              </span>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-900)]">
                <span className="cds-subtitle-sm">PLACEHOLDER</span> — public profile design TBD. Content shown here is a representative sketch.
              </p>
            </div>

            {/* Profile header */}
            <div className="px-6 pt-5 pb-4 bg-gradient-to-b from-[var(--cds-color-blue-25)] to-[var(--cds-color-white)] mt-4 mx-0">
              <div className="flex items-start gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-white cds-title-xs">
                  {initials}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="cds-title-xs text-[var(--cds-color-grey-975)]">{profile.pseudonym}</p>
                  <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mt-0.5">
                    Pseudonymous learner · {joinedGroups.length} group{joinedGroups.length === 1 ? '' : 's'} · follows {followed.length}
                  </p>

                  {/* Group chips */}
                  {joinedGroups.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {joinedGroups.map((g) => {
                        const isLb = profile.leaderboardGroupId === g.id;
                        return (
                          <span
                            key={g.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--cds-border-radius-400)] cds-body-tertiary border ${
                              isLb
                                ? 'bg-[var(--cds-color-yellow-25,#fffbeb)] border-[var(--cds-color-yellow-700)] text-[var(--cds-color-grey-975)]'
                                : 'bg-[var(--cds-color-white)] border-[var(--cds-color-grey-100)] text-[var(--cds-color-grey-900)]'
                            }`}
                          >
                            {isLb ? (
                              <span aria-hidden style={{ fontSize: '12px' }}>⭐</span>
                            ) : (
                              <span
                                className={`material-symbols-rounded ${g.iconTint}`}
                                style={{ fontSize: '12px' }}
                                aria-hidden
                              >
                                {g.icon}
                              </span>
                            )}
                            #{g.hashtag}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Follow button — disabled, how others see it */}
                <button
                  type="button"
                  disabled
                  className="shrink-0 cds-action-secondary border border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-3 py-1.5 opacity-60 cursor-default"
                  title="How others would see the Follow button"
                >
                  Follow
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-5">
              {/* Group challenges / leaderboard */}
              <section>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-2">
                  Group challenges &amp; leaderboard
                </p>
                {lbGroup ? (
                  <div className="rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-grey-100)] p-3 flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-50)]"
                    >
                      <span
                        className={`material-symbols-rounded ${lbGroup.iconTint}`}
                        style={{ fontSize: '20px' }}
                        aria-hidden
                      >
                        {lbGroup.icon}
                      </span>
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">
                        #{lbGroup.hashtag}
                        <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] ml-1.5">leaderboard group ⭐</span>
                      </p>
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">
                        Ranked <span className="cds-subtitle-sm text-[var(--cds-color-blue-700)]">#{rank}</span> of {lbGroup.members.toLocaleString()} members
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">This week</p>
                      <p className="cds-subtitle-sm text-[var(--cds-color-green-700)]">↑ 12 spots</p>
                    </div>
                  </div>
                ) : (
                  <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                    Join a group to appear on its leaderboard.
                  </p>
                )}
              </section>

              {/* Following */}
              <section>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-2">
                  Following
                  <span className="cds-body-tertiary text-[var(--cds-color-grey-600)] ml-1.5">
                    {followed.length} creator{followed.length === 1 ? '' : 's'}
                  </span>
                </p>
                {followed.length === 0 ? (
                  <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                    No creators followed yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {followed.map((name) => {
                      const initials2 = name
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <span
                          key={name}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] border border-[var(--cds-color-grey-100)] cds-body-tertiary text-[var(--cds-color-grey-900)]"
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--cds-color-blue-700)] text-white" style={{ fontSize: '9px', fontWeight: 600 }}>
                            {initials2}
                          </span>
                          {name}
                        </span>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Recently liked */}
              <section>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-2">Recently liked</p>
                <ul className="space-y-2">
                  {SAMPLE_LIKED.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-[var(--cds-border-radius-100)] border border-[var(--cds-color-grey-100)] px-3 py-2"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)]"
                      >
                        <span
                          className="material-symbols-rounded"
                          style={{ fontSize: '18px' }}
                          aria-hidden
                        >
                          {item.type === 'video' ? 'play_circle' : 'article'}
                        </span>
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="cds-body-secondary text-[var(--cds-color-grey-975)] truncate">
                          {item.title}
                        </p>
                        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] truncate">
                          {item.creator}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-2">
                  Sample content — your real liked items appear here.
                </p>
              </section>

              {/* Privacy footnote */}
              <section className="rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-grey-25)] p-3 cds-body-tertiary text-[var(--cds-color-grey-700)] flex items-start gap-2">
                <span
                  className="material-symbols-rounded shrink-0"
                  style={{ fontSize: '14px' }}
                  aria-hidden
                >
                  info
                </span>
                <span>
                  Your real name, email, and course history are{' '}
                  <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">never</span>{' '}
                  shown — only your pseudonym, groups, following, and public activity.
                </span>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
