/**
 * Prototype version registry.
 *
 * Each version has:
 *   - id           numeric identity (1-based)
 *   - label        short display name (e.g. "V2")
 *   - flowSummary  one-line "what's different" blurb
 *   - features     bag of flags components branch on via `useFeature(key)`
 *   - concepts     (optional) sub-tracks of swappable design concepts within this version,
 *                  consumed via `useConcept('trackId')`. Used for in-version A/B/C/... compares.
 *
 * Convention: V1 is the frozen baseline. New iteration happens on V2+.
 *   - "all" change         → edit shared code paths directly
 *   - "version N" change   → add a flag here, branch in UI with `useFeature()`
 *
 * Versions are ADDITIVE: V3 inherits all of V2's flags and adds its own.
 * Define V2's flag bag once, spread it into V3.
 */

export interface VersionConceptOption {
  id: string;
  label: string;
  flowSummary: string;
}

export interface VersionConceptTrack {
  /** Human label for the track (e.g. "Q&A board concept"). */
  label: string;
  options: VersionConceptOption[];
  /** Default option id when nothing is persisted yet. */
  default: string;
}

export interface VersionConfig {
  id: number;
  label: string;
  flowSummary: string;
  features: Record<string, boolean | string | number>;
  /** Optional swappable sub-concepts. Keys are track ids (e.g. 'qa', 'hero'). */
  concepts?: Record<string, VersionConceptTrack>;
}

const V2_FEATURES = {
  videoCardLinkouts: true,
  videoCardDualSave: true,
  loggedOutFlow: true,
  roleDescriptionPage: true,
} as const;

const V3_FEATURES = {
  ...V2_FEATURES,
  splashyHeroVideo: true,
  askQuestionBoard: true,
  feedSegmentation: true,
  /** Consolidates Feed + Creators + Ask + Activity + My profile under a single Community top-nav. */
  communityHub: true,
  /** Visual upgrade for creator cards in the directory (cover gradient, expanded meta, follow CTA prominence).
   * Marked as a separate flag so the original card UI can be flipped back on for comparison. */
  creatorCardsPolished: true,
} as const;

export const VERSIONS: VersionConfig[] = [
  {
    id: 2,
    label: 'V2',
    flowSummary: 'Linkouts + dual save + logged-out + splashier XDP/RDP',
    features: V2_FEATURES,
  },
  {
    id: 3,
    label: 'V1',
    flowSummary: 'Home feed + Q&A + creator follow + feed segmentation',
    features: V3_FEATURES,
    concepts: {
      qa: {
        label: 'Q&A board concept',
        options: [
          { id: 'submit', label: 'Submit-a-q', flowSummary: 'Compose only · no voting' },
          { id: 'slido', label: 'Slido', flowSummary: 'Compose + upvote · top floats up' },
          { id: 'polls', label: 'Want to see more of…', flowSummary: 'Multiple-choice picks per week' },
          { id: 'adjacent', label: 'Adjacent Q', flowSummary: 'Inline under each video clip' },
        ],
        default: 'submit',
      },
      hero: {
        label: 'Splash video concept',
        options: [
          { id: 'bold', label: 'Bold', flowSummary: 'One full-bleed cinematic clip' },
          { id: 'carousel', label: 'Carousel', flowSummary: 'Swipeable horizontal hero rail' },
          { id: 'stories', label: 'Stories row', flowSummary: 'Story circles · 15-sec clips' },
          { id: 'editor', label: "Editor's pick mosaic", flowSummary: 'Curated tiles + editorial notes' },
        ],
        default: 'bold',
      },
    },
  },
];

export const DEFAULT_VERSION = 3;
