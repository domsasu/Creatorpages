# Prototype version switching

V1 is the frozen baseline. New iteration happens on V2+. Most changes apply to all
versions; only opt-in forks need a flag.

## Architecture

- `versionConfig.ts` — version identities + per-version `features` flag bag.
- `VersionContext.tsx` — global active version + setter, persisted to `localStorage`
  (`prototype-version`).
- Components branch on flags via `useFeature(key)`; read the active id via
  `useVersion()` when they need to label DOM (`data-prototype-version`).
- A discreet dropdown lives in the header user-avatar menu and calls `setVersion()`.

## Prompting convention

| Prompt says        | What happens                                                              |
|--------------------|---------------------------------------------------------------------------|
| "all"              | Edit the shared code path directly. Every version picks it up.            |
| "version 2"        | Add a flag to V2 in `versionConfig.ts`; branch in UI with `useFeature()`. |
| "version 2 and 3"  | Same flag set true (or to a string/number) in both V2 and V3 configs.     |
| "version 1"        | Frozen baseline — don't regress unless explicitly resetting.              |

"All" = one implementation. "Version N only" = flag defaults off for baseline and on
for the fork, so the baseline stays stable.

## Adding a flagged fork (example)

1. In `versionConfig.ts`, add the flag to the relevant version(s):

   ```ts
   {
     id: 2,
     label: 'V2',
     flowSummary: 'Iteration 2',
     features: { newHeroLayout: true },
   }
   ```

2. In the component, branch on it:

   ```tsx
   const newHeroLayout = useFeature('newHeroLayout');
   return newHeroLayout ? <HeroV2 /> : <Hero />;
   ```

3. Flags can be `boolean | string | number`. String values are good for swapping
   class names or copy snippets without a full component fork.

## Where the switcher lives

- **Desktop & mobile, all surfaces**: click the user/avatar icon at the top-right of
  the header. The menu lists every version with its `label` and `flowSummary`; the
  active row shows a checkmark. Selection persists across reloads.
- The header is shared across home, dashboard, learning, feed, feed-saved,
  assessment, assessment-result, and badge-achievement views — the switcher is
  reachable from every one of them.

## Files

- `versionConfig.ts`
- `VersionContext.tsx`
- `components/Header.tsx` — host of the secret dropdown
- `components/Home.tsx`, `components/FeedPage.tsx`, `components/feed/FeedSavedPage.tsx`
  — current consumers (read `homeHeroExtraClass` / `feedBackdropExtraClass` features)
