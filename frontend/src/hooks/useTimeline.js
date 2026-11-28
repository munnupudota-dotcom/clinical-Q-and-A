// src/hooks/useTimeline.js
import { useState, useEffect, useCallback } from 'react';
import { evidenceAPI } from '../services/api';
import toast from 'react-hot-toast';

export const useTimeline = (patientId) => {
  const [timeline, setTimeline] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTimeline = useCallback(async () => {
    if (!patientId) return;
    
    setIsLoading(true);
    setError(null);
    try {
      const response = await evidenceAPI.getTimeline(patientId);
      setTimeline(response.data);
    } catch (error) {
      setError(error.message);
      toast.error('Failed to fetch timeline');
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  const addEvent = useCallback((event) => {
    setTimeline(prev => [...prev, event]);
  }, []);

  const refetch = useCallback(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  return {
    timeline,
    isLoading,
    error,
    refetch,
    addEvent,
  };
};