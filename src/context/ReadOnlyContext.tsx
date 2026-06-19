import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ApiError, isReadOnlyLimitMessage } from '../api/apiError';

interface ReadOnlyContextType {
  readOnly: boolean;
  readOnlyMessage: string | null;
  markReadOnlyFromError: (error: unknown) => void;
}

const ReadOnlyContext = createContext<ReadOnlyContextType | undefined>(undefined);

const DEFAULT_READ_ONLY_MESSAGE =
  'Igniral is in read-only mode because your plan application limit was exceeded. ' +
  'Remove unused applications or upgrade your plan in the Igniral dashboard to enable writes.';

export const ReadOnlyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [readOnly, setReadOnly] = useState(false);
  const [readOnlyMessage, setReadOnlyMessage] = useState<string | null>(null);

  const markReadOnlyFromError = useCallback((error: unknown) => {
    const message =
      error instanceof ApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : '';

    if (!isReadOnlyLimitMessage(message)) return;

    setReadOnly(true);
    setReadOnlyMessage(message || DEFAULT_READ_ONLY_MESSAGE);
  }, []);

  const value = useMemo(
    () => ({ readOnly, readOnlyMessage, markReadOnlyFromError }),
    [readOnly, readOnlyMessage, markReadOnlyFromError],
  );

  return <ReadOnlyContext.Provider value={value}>{children}</ReadOnlyContext.Provider>;
};

export const useReadOnly = (): ReadOnlyContextType => {
  const context = useContext(ReadOnlyContext);
  if (context === undefined) {
    throw new Error('useReadOnly must be used within a ReadOnlyProvider');
  }
  return context;
};
