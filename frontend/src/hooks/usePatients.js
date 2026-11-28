import { useState, useEffect, useCallback } from 'react';
import { patientAPI } from '../services/api';
import toast from 'react-hot-toast';

export const usePatients = () => {
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPatients = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await patientAPI.getAll();
      setPatients(data);
    } catch (err) {
      setError(err.message);
      // toast handled by interceptor
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  return { patients, isLoading, error, refetch: fetchPatients };
};
