/**
 * ═══════════════════════════════════════════════════════════════════════════
 * ReadOnlyContext.tsx — UI state when Igniral blocks writes (plan limits)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * When Igniral returns "read-only mode" or "application limit exceeded",
 * this context disables create/edit/delete actions and shows a banner.
 */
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

/**
 * Provides read-only mode state derived from Igniral plan limit errors.
 * Wrap the app alongside AuthProvider so pages can disable write actions.
 */
export const ReadOnlyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [readOnly, setReadOnly] = useState(false);
  const [readOnlyMessage, setReadOnlyMessage] = useState<string | null>(null);

  /**
   * Inspects an API error and enables read-only mode when Igniral blocks writes.
   * @param error - Caught error from a failed POST/PUT/DELETE
   */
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

/**
 * Access read-only mode state and error handler.
 * @returns readOnly flag, message, and markReadOnlyFromError callback
 * @throws When used outside ReadOnlyProvider
 */
export const useReadOnly = (): ReadOnlyContextType => {
  const context = useContext(ReadOnlyContext);
  if (context === undefined) {
    throw new Error('useReadOnly must be used within a ReadOnlyProvider');
  }
  return context;
};
