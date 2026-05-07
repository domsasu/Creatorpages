import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { VERSIONS, DEFAULT_VERSION, VersionConfig } from './versionConfig';

const VERSION_STORAGE_KEY = 'prototype-version';
const CONCEPT_STORAGE_KEY = 'prototype-concepts';

interface VersionContextValue {
  version: number;
  config: VersionConfig;
  setVersion: (v: number) => void;
  /** Active concept id for a given track on the current version, or undefined. */
  getConcept: (trackId: string) => string | undefined;
  /** Set the active concept id for a given track on the current version. */
  setConcept: (trackId: string, optionId: string) => void;
}

const fallbackConfig = VERSIONS[0];

const VersionContext = createContext<VersionContextValue>({
  version: DEFAULT_VERSION,
  config: fallbackConfig,
  setVersion: () => {},
  getConcept: () => undefined,
  setConcept: () => {},
});

type ConceptStore = Record<number, Record<string, string>>;

function readConceptStore(): ConceptStore {
  try {
    const raw = localStorage.getItem(CONCEPT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as ConceptStore;
  } catch {
    /* ignore */
  }
  return {};
}

export const VersionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [version, setVersionState] = useState<number>(() => {
    try {
      const stored = localStorage.getItem(VERSION_STORAGE_KEY);
      if (stored) {
        const parsed = Number(stored);
        if (VERSIONS.some((v) => v.id === parsed)) return parsed;
      }
    } catch {
      /* ignore */
    }
    return DEFAULT_VERSION;
  });

  const [conceptStore, setConceptStore] = useState<ConceptStore>(() => readConceptStore());

  useEffect(() => {
    try {
      localStorage.setItem(VERSION_STORAGE_KEY, String(version));
    } catch {
      /* ignore quota / private mode */
    }
  }, [version]);

  useEffect(() => {
    try {
      localStorage.setItem(CONCEPT_STORAGE_KEY, JSON.stringify(conceptStore));
    } catch {
      /* ignore */
    }
  }, [conceptStore]);

  const setVersion = useCallback((v: number) => {
    if (VERSIONS.some((ver) => ver.id === v)) setVersionState(v);
  }, []);

  const config = useMemo(
    () => VERSIONS.find((v) => v.id === version) || fallbackConfig,
    [version]
  );

  const getConcept = useCallback(
    (trackId: string): string | undefined => {
      const track = config.concepts?.[trackId];
      if (!track) return undefined;
      const stored = conceptStore[config.id]?.[trackId];
      if (stored && track.options.some((o) => o.id === stored)) return stored;
      return track.default;
    },
    [config, conceptStore]
  );

  const setConcept = useCallback(
    (trackId: string, optionId: string) => {
      const track = config.concepts?.[trackId];
      if (!track) return;
      if (!track.options.some((o) => o.id === optionId)) return;
      setConceptStore((prev) => ({
        ...prev,
        [config.id]: { ...(prev[config.id] ?? {}), [trackId]: optionId },
      }));
    },
    [config]
  );

  const value = useMemo(
    () => ({ version, config, setVersion, getConcept, setConcept }),
    [version, config, setVersion, getConcept, setConcept]
  );

  return <VersionContext.Provider value={value}>{children}</VersionContext.Provider>;
};

export function useVersion(): VersionContextValue {
  return useContext(VersionContext);
}

export function useFeature(key: string): boolean | string | number | undefined {
  const { config } = useVersion();
  return config.features[key];
}

/**
 * Returns the active concept id for a given track on the current version.
 * Returns `undefined` if the current version has no concept track by that id.
 */
export function useConcept(trackId: string): string | undefined {
  const { getConcept } = useVersion();
  return getConcept(trackId);
}
