import React from 'react';

export interface LoginViewProps {
  onLogin: () => void;
  onCancel?: () => void;
  /** Optional context line — e.g. "Sign in to like videos." */
  prompt?: string;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, onCancel, prompt }) => {
  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--cds-color-white)]">
      <div className="max-w-[440px] mx-auto px-6 pt-16 pb-12">
        <h1 className="cds-title-sm text-[var(--cds-color-grey-975)] mb-2">Welcome back</h1>
        <p className="cds-body-primary text-[var(--cds-color-grey-700)] mb-8">
          {prompt ?? 'Sign in to keep learning where you left off.'}
        </p>

        <label className="block mb-4">
          <span className="cds-body-secondary text-[var(--cds-color-grey-975)] block mb-2">
            Email
          </span>
          <input
            type="email"
            defaultValue="priya@example.com"
            className="w-full p-3 border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
          />
        </label>

        <label className="block mb-6">
          <span className="cds-body-secondary text-[var(--cds-color-grey-975)] block mb-2">
            Password
          </span>
          <input
            type="password"
            defaultValue="••••••••"
            className="w-full p-3 border border-[var(--cds-color-grey-400)] rounded-[var(--cds-border-radius-100)] bg-[var(--cds-color-white)] cds-body-primary text-[var(--cds-color-grey-975)] placeholder:text-[var(--cds-color-grey-600)] hover:bg-[var(--cds-color-blue-25)] hover:border-[var(--cds-color-blue-800)] focus:outline-none focus:border-[var(--cds-color-blue-700)]"
          />
        </label>

        <button
          type="button"
          onClick={onLogin}
          className="w-full cds-action-primary text-[var(--cds-color-white)] bg-[var(--cds-color-blue-700)] hover:bg-[var(--cds-color-blue-800)] rounded-[var(--cds-border-radius-100)] px-4 py-3 mb-3"
        >
          Sign in
        </button>

        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="w-full cds-action-secondary text-[var(--cds-color-grey-700)] bg-transparent rounded-[var(--cds-border-radius-100)] px-4 py-2 hover:text-[var(--cds-color-blue-700)]"
          >
            Cancel
          </button>
        ) : null}

        <p className="cds-body-tertiary text-[var(--cds-color-grey-600)] mt-6 text-center">
          New to Coursera? <span className="text-[var(--cds-color-blue-700)]">Join for free</span>
        </p>
      </div>
    </div>
  );
};
