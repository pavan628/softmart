import { createContext, ReactNode, useContext, useState } from 'react';

const STORAGE_KEY = 'softmart_compare_slugs';
const MAX_COMPARE_PRODUCTS = 4;

interface CompareContextValue {
  slugs: string[];
  toggleCompare: (slug: string) => void;
  removeCompare: (slug: string) => void;
  clearCompare: () => void;
  isComparing: (slug: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved) as unknown;
      return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE_PRODUCTS) : [];
    } catch {
      return [];
    }
  });

  function persist(next: string[]) {
    setSlugs(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }

  function toggleCompare(slug: string) {
    if (slugs.includes(slug)) {
      persist(slugs.filter((s) => s !== slug));
      return;
    }
    if (slugs.length >= MAX_COMPARE_PRODUCTS) {
      return;
    }
    persist([...slugs, slug]);
  }

  function removeCompare(slug: string) {
    persist(slugs.filter((s) => s !== slug));
  }

  function clearCompare() {
    persist([]);
  }

  function isComparing(slug: string) {
    return slugs.includes(slug);
  }

  return (
    <CompareContext.Provider
      value={{ slugs, toggleCompare, removeCompare, clearCompare, isComparing }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
