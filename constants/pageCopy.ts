export const FOLLOW_NOTIFICATION_CTA =
  'Follow to get notifications on new content, courses, challenges and live talks!';

/** Appends the standard follow CTA as the last sentence of a content-page description. */
export function appendFollowNotificationCta(description: string): string {
  const base = description.trim();
  if (!base) return FOLLOW_NOTIFICATION_CTA;
  if (base.includes(FOLLOW_NOTIFICATION_CTA)) return base;
  return /[.!?]$/.test(base) ? `${base} ${FOLLOW_NOTIFICATION_CTA}` : `${base}. ${FOLLOW_NOTIFICATION_CTA}`;
}
