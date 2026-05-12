import React from 'react';

/**
 * Canonical Follow button — the single visual treatment used across every
 * creator surface (Directory cards, feed inline creator cards, creator
 * profile hero, similar-creators row, etc.).
 *
 * Item 5 of the design critique: prior to this component, Follow had five
 * different visual treatments scattered across the codebase (full-width vs
 * compact, filled vs outlined, varying icon conventions, inconsistent
 * "Following ✓" copy). This component is the single source of truth — pass
 * `size` and `fullWidth` to adapt placement without breaking the visual
 * rule.
 *
 * Visual rule:
 *   not followed → bg-blue-700 / white text / "add" icon / "Follow"
 *   followed     → bg-grey-50 / grey-700 text / grey-100 border / "check"
 *                  icon / "Following"
 */
export interface FollowButtonProps {
  isFollowed: boolean;
  onClick: () => void;
  /** Visual size. Default 'md'. */
  size?: 'sm' | 'md' | 'lg';
  /** Stretch to the full width of the parent (for card placements). */
  fullWidth?: boolean;
  /** Tone variant. `default` for normal surfaces, `onDark` for placement
   * over photo/video backdrops (immersive theater view). */
  tone?: 'default' | 'onDark';
  /** Optional aria-label override for accessibility (e.g. `Follow ${name}`). */
  ariaLabel?: string;
  /** Hook for placement-specific tweaks (margins). Visual identity should
   * not be overridden here — that defeats the consolidation. */
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FollowButtonProps['size']>, { btn: string; iconPx: number }> = {
  sm: { btn: 'px-2.5 py-1 cds-body-tertiary gap-1', iconPx: 14 },
  md: { btn: 'px-3 py-1.5 cds-action-secondary gap-1.5', iconPx: 16 },
  lg: { btn: 'px-4 py-2 cds-action-secondary gap-1.5', iconPx: 18 },
};

export const FollowButton: React.FC<FollowButtonProps> = ({
  isFollowed,
  onClick,
  size = 'md',
  fullWidth = false,
  tone = 'default',
  ariaLabel,
  className = '',
}) => {
  const { btn, iconPx } = SIZE_CLASSES[size];
  const widthCls = fullWidth ? 'w-full' : '';
  const stateCls =
    tone === 'onDark'
      ? isFollowed
        ? 'bg-white/10 text-white/80 border border-white/30 hover:bg-white/20'
        : 'bg-transparent text-white border border-white/60 hover:bg-white/10'
      : isFollowed
        ? 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-700)] border border-[var(--cds-color-grey-100)] hover:bg-[var(--cds-color-grey-100)]'
        : 'bg-[var(--cds-color-blue-700)] text-white hover:bg-[var(--cds-color-blue-800)] border border-transparent';
  return (
    <button
      type="button"
      aria-pressed={isFollowed}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-[var(--cds-border-radius-100)] transition-colors ${btn} ${stateCls} ${widthCls} ${className}`}
    >
      <span
        className="material-symbols-rounded"
        style={{ fontSize: `${iconPx}px` }}
        aria-hidden
      >
        {isFollowed ? 'check' : 'add'}
      </span>
      {isFollowed ? 'Following' : 'Follow'}
    </button>
  );
};
