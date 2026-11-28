// src/hooks/useUpload.js
import { useState, useCallback } from 'react';
import { uploadAPI } from '../services/api';
import toast from 'react-hot-toast';

export const useUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const uploadFiles = useCallback(async (files, patientId, documentType = 'prescription') => {
    if (!files || files.length === 0) {
      toast.error('No files selected');
      return [];
    }
    if (!patientId) {
      toast.error('Patient ID is required');
      return [];
    }

    setIsUploading(true);
    setProgress(0);

    const results = [];
    let successCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const res = await uploadAPI.uploadPDF(patientId, file, documentType);
          results.push({ ...res, name: file.name, status: 'uploaded' });
          successCount++;
        } catch (err) {
          results.push({ name: file.name, status: 'failed', error: err.message });
        }
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }

      setUploadedFiles(results);

      if (successCount === files.length) {
        toast.success(`${successCount} file${successCount > 1 ? 's' : ''} uploaded successfully!`);
      } else if (successCount > 0) {
        toast.warning(`${successCount} of ${files.length} files uploaded`);
      } else {
        toast.error('Upload failed');
      }

      return results;
    } finally {
      setIsUploading(false);
    }
  }, []);

  return {
    uploadFiles,
    isUploading,
    progress,
    uploadedFiles,
  };
};
