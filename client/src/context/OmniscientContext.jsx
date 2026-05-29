import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from './AppContext';
import { contextAPI } from '../services/api';

const OmniscientContext = createContext();

export const useOmniscient = () => {
  const context = useContext(OmniscientContext);
  if (!context) {
    throw new Error('useOmniscient must be used within an OmniscientProvider');
  }
  return context;
};

/* ── Constants ──────────────────────────────────────────────────── */
const REFRESH_INTERVAL_MS = 60000;
const STALE_THRESHOLD_MS = 120000;

export const OmniscientProvider = ({ children }) => {
  const { user } = useApp();
  const [liveContext, setLiveContext] = useState({
    tier0_identity: null,
    tier1_mood_pulse: null,
    tier2_clinical: null,
    tier3_journal: null,
    tier4_forum: null,
    tier5_appointments: null,
    tier6_engagement: null,
    tier7_narrative: null,
    promptBlock: '',
  });
  const [loading, setLoading] = useState(false);
  const [activeModule, setActiveModuleState] = useState(null);
  const [lastFetchedAt, setLastFetchedAt] = useState(null);
  const intervalRef = useRef(null);
  const moduleTimerRef = useRef(null);
  const moduleStartRef = useRef(null);

  // Track time-on-page for the active module
  const getTimeOnPage = useCallback(() => {
    if (!moduleStartRef.current) return 0;
    return Math.floor((Date.now() - moduleStartRef.current) / 1000);
  }, []);

  const fetchLiveContext = useCallback(async (module) => {
    if (!user?._id || user._id.startsWith('temp-')) return;

    setLoading(true);
    try {
      const currentModule = module || activeModule;
      const timeOnPage = getTimeOnPage();
      const { data } = await contextAPI.getLive(user._id, currentModule, timeOnPage);
      setLiveContext(data);
      setLastFetchedAt(Date.now());
    } catch (error) {
      console.error('[OmniscientContext] Fetch failed:', error);
    } finally {
      setLoading(false);
    }
  }, [user, activeModule, getTimeOnPage]);

  // Initial fetch
  useEffect(() => {
    fetchLiveContext();
  }, [fetchLiveContext]);

  // Periodic background refresh
  useEffect(() => {
    if (!user?._id || user._id.startsWith('temp-')) return;

    intervalRef.current = setInterval(() => {
      fetchLiveContext();
    }, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [user, fetchLiveContext]);

  // Refresh on visibility change
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && lastFetchedAt) {
        const elapsed = Date.now() - lastFetchedAt;
        if (elapsed > STALE_THRESHOLD_MS) {
          fetchLiveContext();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [lastFetchedAt, fetchLiveContext]);

  // Set active module + start timer
  const setActiveModule = useCallback((moduleName) => {
    setActiveModuleState(moduleName);
    moduleStartRef.current = Date.now();
    fetchLiveContext(moduleName);
  }, [fetchLiveContext]);

  const refreshContext = useCallback(() => {
    fetchLiveContext();
  }, [fetchLiveContext]);

  const contextReady = !!(liveContext.tier0_identity || liveContext.tier1_mood_pulse);
  const isStale = lastFetchedAt ? (Date.now() - lastFetchedAt > STALE_THRESHOLD_MS) : true;

  const value = {
    liveContext,
    loading,
    activeModule,
    setActiveModule,
    refreshContext,
    contextReady,
    isStale,
    lastFetchedAt,
    getTimeOnPage,
  };

  return (
    <OmniscientContext.Provider value={value}>
      {children}
    </OmniscientContext.Provider>
  );
};
