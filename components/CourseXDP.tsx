import React, { useState } from 'react';
import { Icons } from './Icons';

export interface CourseXDPProps {
  courseTitle: string;
  partnerName: string | null;
  onBack: () => void;
  onEnroll?: () => void;
  onCreatorClick?: () => void;
  /** V2: navigate to the role description page (e.g. Data Analyst). */
  onNavigateToRole?: (roleTitle: string) => void;
  /** When set, the "From this creator" promo links to the creator's profile. */
  onNavigateToCreator?: (name: string) => void;
}

const OUTCOMES = [
  'Apply industry-standard project management methodologies to real datasets',
  'Build a portfolio of projects you can share with employers',
  'Communicate insights and outcomes to non-technical stakeholders',
  'Prepare for entry-level interviews with mock scenarios and capstone work',
];

const SKILLS = [
  'Project Management',
  'Stakeholder Management',
  'Risk Mitigation',
  'Agile Methodologies',
  'Team Leadership',
  'Microsoft Excel',
  'Data Analysis',
  'Communication',
  'Budgeting',
  'Process Design',
  'Scrum',
  'Kanban',
];

const ENTERPRISE_LOGOS = ['Petrobras', 'TATA', 'Danone', 'Capgemini', 'P&G', "L'Oreal"];

const SYLLABUS = [
  { title: 'Project Management Fundamentals', hours: 16, blurb: 'Terminology, lifecycle, and how teams actually run.', skills: ['PM Vocabulary', 'Project Lifecycle'] },
  { title: 'Team Building & Leadership', hours: 14, blurb: 'Forming, leading, and resolving conflict.', skills: ['Team Leadership', 'Conflict Resolution'] },
  { title: 'Stakeholder Engagement', hours: 12, blurb: 'Mapping, communication plans, status updates.', skills: ['Stakeholder Mgmt', 'Communication'] },
  { title: 'Process Groups & PMI Domains', hours: 18, blurb: 'Initiating → planning → executing → closing.', skills: ['Process Groups', 'PMBOK'] },
  { title: 'PMP Formulas & Estimation', hours: 10, blurb: 'EVM, schedule variance, budget formulas.', skills: ['EVM', 'Estimation'] },
  { title: 'Management Principles', hours: 12, blurb: 'Servant leadership, motivation, ethics.', skills: ['Leadership Theory'] },
  { title: 'Performance Domains', hours: 14, blurb: 'Measurement and reporting in flight.', skills: ['Reporting', 'KPIs'] },
  { title: 'Agile & Hybrid Approaches', hours: 16, blurb: 'Scrum, Kanban, hybrid playbooks.', skills: ['Agile', 'Scrum', 'Kanban'] },
  { title: 'PMP Application & Practice Exam', hours: 12, blurb: 'Mock test plus application walkthrough.', skills: ['Exam Prep'] },
];

const TESTIMONIALS = [
  { name: 'Felipe S.', year: '2024', quote: 'I was able to fit the whole certificate around a full-time job. The simulation in the last course was the most useful part.' },
  { name: 'Maya R.', year: '2024', quote: "Took me four months at ten hours a week. I went from a coordinator role to leading a team within six months of finishing." },
  { name: 'Jordan K.', year: '2023', quote: 'The agile module was much more practical than I expected — I started running standups the next week.' },
  { name: 'Anya P.', year: '2025', quote: "If you're testing the waters before committing to PMP, this is the right starting point." },
];

const FAQS = [
  { q: 'Do I need prior project management experience?', a: 'No. The first course assumes you are starting from scratch.' },
  { q: 'Will this prepare me for the PMP exam?', a: 'The final course is a mock exam plus an application walkthrough; pair it with PMI study materials for the real thing.' },
  { q: 'How long does it take?', a: 'About four months at ten hours a week. You can move faster or slower; the schedule is flexible.' },
  { q: 'Is the certificate recognized by employers?', a: 'Yes — sharable on LinkedIn and resume, and built in collaboration with hiring partners.' },
  { q: 'Are there college credits?', a: 'Some accredited universities accept this for elective credit. Coverage varies by institution.' },
  { q: 'Can I get financial aid?', a: 'Yes, financial aid is available for learners who qualify. Apply during enrollment.' },
];

export const CourseXDP: React.FC<CourseXDPProps> = ({
  courseTitle,
  partnerName,
  onBack,
  onEnroll,
  onCreatorClick,
  onNavigateToRole,
  onNavigateToCreator,
}) => {
  const partner = partnerName ?? 'Coursera';
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)] relative">
      {/* Sticky enroll bar — top-right of viewport */}
      <div className="hidden md:block sticky top-0 z-20 bg-[var(--cds-color-white)] border-b border-[var(--cds-color-grey-100)]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-3 flex items-center justify-between gap-4">
          <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] truncate">{courseTitle}</p>
          <div className="flex items-center gap-3 shrink-0">
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] hidden lg:block">Starts May 1 · Financial aid available</p>
            <button
              type="button"
              onClick={onEnroll}
              className="cds-action-secondary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-2"
            >
              Enroll for free
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-6 pb-16">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 cds-body-secondary text-[var(--cds-color-grey-700)] hover:text-[var(--cds-color-blue-700)] mb-6"
        >
          <Icons.ChevronDown className="w-4 h-4 rotate-90" />
          Back
        </button>

        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-10 mb-12">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <button
                type="button"
                onClick={onCreatorClick}
                disabled={!onCreatorClick}
                className="cds-body-secondary text-[var(--cds-color-blue-700)] hover:underline disabled:no-underline disabled:cursor-default disabled:text-[var(--cds-color-grey-700)]"
              >
                {partner}
              </button>
              <span className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-800)]">
                Professional Certificate · 9 course series
              </span>
            </div>
            <h1 className="cds-title-md text-[var(--cds-color-grey-975)] mb-3">{courseTitle}</h1>
            <p className="cds-subtitle-md text-[var(--cds-color-grey-700)] mb-5">
              Build job-ready skills. Earn a credential you can share on LinkedIn.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-6 cds-body-secondary text-[var(--cds-color-grey-700)]">
              <span className="inline-flex items-center gap-1">
                <span className="text-[var(--cds-color-yellow-700)]">★</span>
                <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">4.7</span>
                <span className="text-[var(--cds-color-grey-600)]">(775 reviews)</span>
              </span>
              <span>Beginner level</span>
              <span>4 months at 10 hrs/week</span>
              <span>Flexible schedule</span>
            </div>
            <p className="cds-body-secondary text-[var(--cds-color-grey-700)] mb-6">
              <span className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">72,317 learners</span> already enrolled
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onEnroll}
                className="cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-5 py-3"
              >
                Enroll for free · Starts May 1
              </button>
              <button
                type="button"
                className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-5 py-3 hover:bg-[var(--cds-color-blue-25)]"
              >
                Save for later
              </button>
            </div>
            <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-3">
              Financial aid available · <span className="text-[var(--cds-color-blue-700)]">Learn more</span>
            </p>
          </div>

          <aside>
            <div className="rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-blue-25)] p-6">
              <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-3">What you'll learn</p>
              <ul className="space-y-2">
                {OUTCOMES.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-2 cds-body-secondary text-[var(--cds-color-grey-900)]">
                    <span className="text-[var(--cds-color-green-700)] mt-0.5 shrink-0">✓</span>
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-5">
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mb-1">Bonus</p>
              <p className="cds-body-primary text-[var(--cds-color-grey-975)]">
                <span className="cds-subtitle-sm">50% discount voucher</span> to take the certification exam.
              </p>
            </div>
          </aside>
        </section>

        {/* Skills */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Skills you'll gain</h2>
          <div className="flex flex-wrap gap-2">
            {SKILLS.map((skill) => (
              <span
                key={skill}
                className="px-3 py-1.5 cds-body-tertiary rounded-[var(--cds-border-radius-400)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)]"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>

        {/* Details to know */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Details to know</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Shareable certificate', sub: 'Add to LinkedIn' },
              { label: '15 languages', sub: 'Subtitles included' },
              { label: 'Recognized credential', sub: 'Industry-aligned' },
              { label: 'Self-paced', sub: 'Flexible schedule' },
            ].map((d) => (
              <div key={d.label} className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-4">
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-1">{d.label}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">{d.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Corporate trust signals */}
        <section className="mb-12 rounded-[var(--cds-border-radius-200)] bg-[var(--cds-color-grey-25)] p-6">
          <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)] mb-4 text-center">
            See how employees at top companies are mastering in-demand skills
          </p>
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-3 cds-subtitle-sm text-[var(--cds-color-grey-700)]">
            {ENTERPRISE_LOGOS.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </section>

        {/* From this creator — promo block routing to the partner's creator profile */}
        {onNavigateToCreator && partnerName ? (
          <section className="mb-12 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] bg-[var(--cds-color-white)] p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between">
            <div>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] uppercase tracking-wide mb-1">More from this creator</p>
              <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">
                See videos, articles, and challenges from {partnerName}
              </p>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                Free previews, creator-led cohorts, and what they're recommending across the catalog.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToCreator(partnerName)}
              className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-5 py-2 hover:bg-[var(--cds-color-blue-25)] shrink-0"
            >
              Visit {partnerName} profile ▸
            </button>
          </section>
        ) : null}

        {/* Career path callout — links to RDP */}
        {onNavigateToRole ? (
          <section className="mb-12 rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-blue-100,var(--cds-color-blue-25))] bg-[var(--cds-color-blue-25)] p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between">
            <div>
              <p className="cds-body-tertiary text-[var(--cds-color-blue-800)] uppercase tracking-wide mb-1">Career path</p>
              <p className="cds-subtitle-md text-[var(--cds-color-grey-975)]">
                This credential leads to a Data Analyst role
              </p>
              <p className="cds-body-secondary text-[var(--cds-color-grey-700)]">
                See median salary, open jobs, and recommended next credentials.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToRole('Data Analyst')}
              className="cds-action-secondary text-[var(--cds-color-blue-700)] bg-[var(--cds-color-white)] border border-[var(--cds-color-blue-700)] rounded-[var(--cds-border-radius-100)] px-5 py-2 hover:bg-[var(--cds-color-blue-25)] shrink-0"
            >
              View role page ▸
            </button>
          </section>
        ) : null}

        {/* Syllabus */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Course syllabus</h2>
          <ol className="space-y-3">
            {SYLLABUS.map((c, i) => (
              <li
                key={c.title}
                className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-4 flex flex-col md:flex-row md:items-center gap-4"
              >
                <div className="flex items-center gap-3 md:w-2/5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)] cds-subtitle-sm shrink-0">
                    {i + 1}
                  </span>
                  <div>
                    <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{c.title}</p>
                    <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Course {i + 1} · {c.hours} hours</p>
                  </div>
                </div>
                <p className="cds-body-secondary text-[var(--cds-color-grey-700)] flex-1">{c.blurb}</p>
                <div className="flex flex-wrap gap-1.5 md:w-1/4 md:justify-end">
                  {c.skills.map((s) => (
                    <span key={s} className="px-2 py-0.5 cds-body-tertiary rounded-[var(--cds-border-radius-50)] bg-[var(--cds-color-grey-50)] text-[var(--cds-color-grey-900)]">
                      {s}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Instructor */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Instructor</h2>
          <div className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-5 flex items-center gap-4">
            <button
              type="button"
              onClick={onCreatorClick}
              disabled={!onCreatorClick}
              className="h-16 w-16 rounded-full bg-[var(--cds-color-blue-25)] text-[var(--cds-color-blue-700)] flex items-center justify-center cds-title-xs shrink-0 hover:bg-[var(--cds-color-blue-100,var(--cds-color-blue-25))] disabled:cursor-default"
            >
              {partner.charAt(0)}
            </button>
            <div className="flex-1">
              <button
                type="button"
                onClick={onCreatorClick}
                disabled={!onCreatorClick}
                className="cds-subtitle-md text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)] disabled:hover:text-[var(--cds-color-grey-975)]"
              >
                {partner}
              </button>
              <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">287 courses · 2,484,104 learners</p>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="mb-12">
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Why choose Coursera</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-[var(--cds-border-radius-200)] border border-[var(--cds-color-grey-100)] p-5">
                <p className="cds-body-secondary text-[var(--cds-color-grey-900)] italic mb-4">"{t.quote}"</p>
                <p className="cds-subtitle-sm text-[var(--cds-color-grey-975)]">{t.name}</p>
                <p className="cds-body-tertiary text-[var(--cds-color-grey-600)]">Started {t.year}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section>
          <h2 className="cds-subtitle-lg text-[var(--cds-color-grey-975)] mb-4">Frequently asked questions</h2>
          <ul className="divide-y divide-[var(--cds-color-grey-100)] border-y border-[var(--cds-color-grey-100)]">
            {FAQS.map((f, i) => {
              const open = openFaq === i;
              return (
                <li key={f.q}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="w-full flex items-center justify-between gap-4 text-left py-4 cds-subtitle-sm text-[var(--cds-color-grey-975)] hover:text-[var(--cds-color-blue-700)]"
                  >
                    <span>{f.q}</span>
                    <span aria-hidden className={`transition-transform ${open ? 'rotate-180' : ''}`}>
                      <Icons.ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  {open ? (
                    <p className="pb-4 cds-body-primary text-[var(--cds-color-grey-700)]">{f.a}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};
