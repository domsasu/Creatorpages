import React, { useState } from 'react';
import { Icons } from './Icons';

export interface RoleDescriptionPageProps {
  roleTitle: string;
  onBack?: () => void;
  /** When set, credential cards route to the in-app XDP. */
  onNavigateToCourse?: (courseTitle: string, partnerName: string | null) => void;
  /** When set, the "Featured creators" promo links to the creator's profile. */
  onNavigateToCreator?: (name: string) => void;
  /** When set, similar role cards switch the active role. */
  onSwitchRole?: (roleTitle: string) => void;
}

interface CredentialCard {
  partner: string;
  title: string;
  skills: string[];
  rating: string;
  reviewCount: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  badge?: string;
}

const ROLE_DEFINITION =
  'If you like analyzing data to find insights, creating reports and visualizations, and working with spreadsheets and databases — this role is for you.';

const SKILLS_REQUIRED = [
  'Data Analysis',
  'SQL',
  'Python Programming',
  'Data Visualization',
  'Microsoft Excel',
  'Statistics',
  'Problem Solving',
  'Data Quality',
];

const CREDENTIALS: CredentialCard[] = [
  {
    partner: 'Google',
    title: 'Google Data Analytics Professional Certificate',
    skills: ['SQL', 'R', 'Tableau', 'Spreadsheets', 'Data Visualization', 'Data Cleaning'],
    rating: '4.8',
    reviewCount: '147,029',
    level: 'Beginner',
    duration: '6 months · 10 hrs/week',
    badge: 'Most popular',
  },
  {
    partner: 'IBM',
    title: 'IBM Data Analyst Professional Certificate',
    skills: ['Python', 'SQL', 'Excel', 'IBM Cognos', 'Data Visualization'],
    rating: '4.6',
    reviewCount: '57,810',
    level: 'Beginner',
    duration: '4 months · 10 hrs/week',
  },
  {
    partner: 'Microsoft',
    title: 'Microsoft Power BI Data Analyst',
    skills: ['Power BI', 'DAX', 'Data Modeling', 'Visualization'],
    rating: '4.7',
    reviewCount: '13,400',
    level: 'Beginner',
    duration: '5 months · 8 hrs/week',
  },
  {
    partner: 'University of Michigan',
    title: 'Applied Data Science with Python',
    skills: ['Python', 'pandas', 'scikit-learn', 'Statistical Analysis'],
    rating: '4.5',
    reviewCount: '24,180',
    level: 'Intermediate',
    duration: '5 months · 7 hrs/week',
  },
  {
    partner: 'IBM',
    title: 'IBM Data Science Professional Certificate',
    skills: ['Python', 'Data Mining', 'Machine Learning', 'SQL'],
    rating: '4.6',
    reviewCount: '110,500',
    level: 'Intermediate',
    duration: '5 months · 10 hrs/week',
  },
  {
    partner: 'Johns Hopkins',
    title: 'Advanced Statistics for Data Science',
    skills: ['Statistics', 'Inference', 'Regression', 'Bayesian Methods'],
    rating: '4.5',
    reviewCount: '6,920',
    level: 'Advanced',
    duration: '4 months · 12 hrs/week',
  },
  {
    partner: 'Stanford',
    title: 'Machine Learning Specialization',
    skills: ['Supervised Learning', 'Unsupervised Learning', 'Neural Networks'],
    rating: '4.9',
    reviewCount: '78,200',
    level: 'Advanced',
    duration: '3 months · 9 hrs/week',
  },
];

const ARTICLES = [
  { category: 'General', title: 'What does a Data Analyst do?', date: 'Mar 2026', blurb: 'Day-to-day responsibilities, the tools, and where the role fits inside a data team.' },
  { category: 'Skills', title: 'How to learn SQL: a 4-week starter plan', date: 'Feb 2026', blurb: 'A pragmatic path from SELECT to window functions, with practice datasets.' },
  { category: 'Career advice', title: 'How to land your first analytics job without a degree', date: 'Jan 2026', blurb: 'Portfolio examples that hiring managers actually open.' },
  { category: 'Career path', title: 'Data Analyst → Senior Analyst → Data Scientist', date: 'Dec 2025', blurb: 'Realistic timelines, money, and the skills you pick up along the way.' },
];

const STORIES = [
  {
    name: 'Mara Lin',
    credential: 'Google Data Analytics',
    quote: 'I went from teaching middle-school math to a junior data analyst role at a fintech in six months.',
  },
  {
    name: 'Daniel R.',
    credential: 'IBM Data Analyst',
    quote: 'I needed a flexible path while parenting full-time. The hands-on labs are what made the difference in interviews.',
  },
  {
    name: 'Anita P.',
    credential: 'Microsoft Power BI',
    quote: 'My current employer paid for the certificate; I moved into a reporting analyst role internally three months in.',
  },
];

const SIMILAR_ROLES = [
  { title: 'Data Scientist', preference: 'If you like building models and writing Python', salary: '$126,840', jobs: '42,118' },
  { title: 'Business Intelligence Analyst', preference: 'If you like dashboards and stakeholder briefings', salary: '$98,510', jobs: '38,402' },
  { title: 'Data Engineer', preference: 'If you like building pipelines and managing data infra', salary: '$132,440', jobs: '54,710' },
];

const LEVELS: CredentialCard['level'][] = ['Beginner', 'Intermediate', 'Advanced'];

const LevelBadge: React.FC<{ level: CredentialCard['level'] }> = ({ level }) => {
  const map = {
    Beginner: 'bg-[var(--cds-color-green-100)] text-[var(--cds-color-green-700)]',
    Intermediate: 'bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)]',
    Advanced: 'bg-[var(--cds-color-purple-100,var(--cds-color-purple-950))] text-[var(--cds-color-purple-950)]',
  } as const;
  return (
    <span className={`px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] ${map[level]}`}>
      {level}
    </span>
  );
};

export const RoleDescriptionPage: React.FC<RoleDescriptionPageProps> = ({
  roleTitle,
  onBack,
  onNavigateToCourse,
  onSwitchRole,
  onNavigateToCreator,
}) => {
  const [activeLevel, setActiveLevel] = useState<CredentialCard['level']>('Beginner');
  const [articleCategory, setArticleCategory] = useState<string>('All');

  const filteredCredentials = CREDENTIALS.filter((c) => c.level === activeLevel);
  const filteredArticles =
    articleCategory === 'All' ? ARTICLES : ARTICLES.filter((a) => a.category === articleCategory);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
      {/* Hero */}
      <section className="relative bg-[var(--cds-color-emphasis-primary-bg-weak)] border-b border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-6 pb-12">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)] mb-6"
            >
              <Icons.ChevronDown className="w-4 h-4 rotate-90" />
              Back
            </button>
          ) : null}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] uppercase tracking-wide mb-2">
                Career Academy · Role
              </p>
              <h1 className="cds-title-lg text-[var(--cds-color-grey-975)] mb-4">{roleTitle}</h1>
              <p className="cds-body-primary text-[var(--cds-color-grey-700)] max-w-xl mb-6">
                {ROLE_DEFINITION}
              </p>
              <div className="grid grid-cols-2 gap-4 mb-6 max-w-md">
                <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-4 shadow-[var(--cds-elevation-level1)]">
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Median salary</p>
                  <p className="cds-title-xs text-[var(--cds-color-grey-975)]">$97,664</p>
                </div>
                <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] p-4 shadow-[var(--cds-elevation-level1)]">
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Open jobs</p>
                  <p className="cds-title-xs text-[var(--cds-color-grey-975)]">69,015</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-3"
                >
                  Start the path
                </button>
                <button
                  type="button"
                  className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-5 py-3 hover:bg-[var(--cds-color-blue-25)]"
                >
                  Save role
                </button>
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="aspect-[4/3] rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level2)] p-8 flex flex-col justify-between">
                <div>
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] uppercase tracking-wide mb-2">
                    What you'll do
                  </p>
                  <ul className="space-y-2 cds-body-primary text-[var(--cds-color-grey-900)]">
                    <li>• Pull, clean, and analyze datasets</li>
                    <li>• Build dashboards and reports</li>
                    <li>• Write SQL queries against production warehouses</li>
                    <li>• Translate findings into action for product and ops teams</li>
                  </ul>
                </div>
                <div className="grid grid-cols-3 gap-3 cds-body-tertiary text-[var(--cds-color-grey-700)]">
                  <div>
                    <div className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">Mid level</div>
                    <div>typical entry</div>
                  </div>
                  <div>
                    <div className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">Hybrid</div>
                    <div>most common</div>
                  </div>
                  <div>
                    <div className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">+12%</div>
                    <div>5-yr growth</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-10 pb-16">
        {/* Skills required */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Skills required</h2>
          <div className="flex flex-wrap gap-2">
            {SKILLS_REQUIRED.map((s) => (
              <span
                key={s}
                className="px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)]"
              >
                {s}
              </span>
            ))}
          </div>
        </section>

        {/* Recommended credentials by level */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Recommended credentials</h2>
          <div role="tablist" aria-label="Credential difficulty level" className="flex gap-1 mb-4 border-b border-[var(--cds-color-grey-100)]">
            {LEVELS.map((lvl) => {
              const active = activeLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveLevel(lvl)}
                  className={`px-3 py-2 cds-subtitle-sm border-b-2 -mb-px transition-colors ${
                    active
                      ? 'border-[var(--cds-color-blue-700)] text-[var(--cds-color-blue-700)]'
                      : 'border-transparent text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)]'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCredentials.map((c) => (
              <button
                key={c.title}
                type="button"
                onClick={() => onNavigateToCourse?.(c.title, c.partner)}
                className="text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{c.partner}</p>
                  {c.badge ? (
                    <span className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-yellow-50)] text-[var(--cds-color-yellow-700)] shrink-0">
                      {c.badge}
                    </span>
                  ) : null}
                </div>
                <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-2">{c.title}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-3">
                  Skills: {c.skills.join(', ')}
                </p>
                <div className="flex items-center flex-wrap gap-x-3 gap-y-1.5 cds-body-tertiary text-[var(--cds-color-grey-700)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="text-[var(--cds-color-yellow-700)]">★</span>
                    <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.rating}</span>
                    <span>({c.reviewCount})</span>
                  </span>
                  <span>·</span>
                  <LevelBadge level={c.level} />
                  <span>·</span>
                  <span>{c.duration}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Career resources */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Career resources</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            {['All', ...Array.from(new Set(ARTICLES.map((a) => a.category)))].map((cat) => {
              const active = articleCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setArticleCategory(cat)}
                  aria-pressed={active}
                  className={`px-3 py-1 cds-body-tertiary rounded-[var(--cds-border-radius-400)] transition-colors ${
                    active
                      ? 'bg-[var(--cds-color-blue-700)] text-[var(--cds-color-white)]'
                      : 'bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)] hover:bg-[var(--cds-color-grey-100,var(--cds-color-grey-50))]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredArticles.map((a) => (
              <li key={a.title} className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-4">
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1">
                  {a.category} · {a.date}
                </p>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-1">{a.title}</p>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">{a.blurb}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Success stories */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Learner stories</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STORIES.map((s) => (
              <div
                key={s.name}
                className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-5 bg-[var(--cds-color-white)] shadow-[var(--cds-elevation-level1)]"
              >
                <p className="cds-body-secondary text-[var(--cds-color-grey-900)] italic mb-4">"{s.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)] flex items-center justify-center cds-subtitle-sm">
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{s.name}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Earned {s.credential}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Featured creators — promo strip linking to their splash pages */}
        {onNavigateToCreator ? (
          <section className="mb-12">
            <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Voices in this role</h2>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-4">
              Follow people and orgs who teach for this role — their content shows up in your Following feed.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: 'Andrew Ng', kind: 'Person' as const, blurb: 'Founder DeepLearning.AI · ML researcher', tint: '#5B2D9E', label: 'A' },
                { name: 'Google', kind: 'Org' as const, blurb: 'Google Data Analytics certs and applied tutorials', tint: '#1A73E8', label: 'Google' },
                { name: 'Maya Chen', kind: 'Person' as const, blurb: 'Senior data scientist · career-switch advocate', tint: '#7E22CE', label: 'M' },
              ].map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => onNavigateToCreator(c.name)}
                  className="text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-4 flex items-start gap-3 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors"
                >
                  {c.kind === 'Org' ? (
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--cds-border-radius-100)] text-white text-center px-1 leading-tight cds-subtitle-sm"
                      style={{ backgroundColor: c.tint }}
                    >
                      <span className="font-semibold tracking-tight">{c.label}</span>
                    </span>
                  ) : (
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white cds-subtitle-sm"
                      style={{ backgroundColor: c.tint }}
                    >
                      {c.label}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.name}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] line-clamp-2">{c.blurb}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-blue-700)] mt-1">Visit profile ▸</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Similar roles */}
        <section>
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Similar roles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SIMILAR_ROLES.map((r) => (
              <button
                key={r.title}
                type="button"
                onClick={() => onSwitchRole?.(r.title)}
                disabled={!onSwitchRole}
                className="text-left rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5 hover:border-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-25)] transition-colors disabled:opacity-100 disabled:cursor-default"
              >
                <p className="cds-subtitle-md text-[var(--cds-color-grey-975)] mb-1">{r.title}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-3">{r.preference}</p>
                <div className="flex items-center justify-between cds-body-tertiary text-[var(--cds-color-grey-700)]">
                  <span><span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{r.salary}</span> median</span>
                  <span>{r.jobs} open</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
