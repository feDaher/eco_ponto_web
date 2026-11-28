'use client';

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

type CollectorPointContextValue = {
  selectedPointId: string | null;
  setSelectedPointId: Dispatch<SetStateAction<string | null>>;
};

const CollectorPointContext = createContext<CollectorPointContextValue | null>(
  null
);

export function CollectorPointProvider({ children }: { children: ReactNode }) {
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const value = useMemo(
    () => ({ selectedPointId, setSelectedPointId }),
    [selectedPointId]
  );

  return (
    <CollectorPointContext.Provider value={value}>
      {children}
    </CollectorPointContext.Provider>
  );
}

export function useCollectorPoint() {
  const context = useContext(CollectorPointContext);
  if (!context) {
    throw new Error(
      'useCollectorPoint precisa estar dentro de <CollectorPointProvider>'
    );
  }
  return context;
}
