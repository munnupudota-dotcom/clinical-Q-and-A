import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { FaUpload, FaFile, FaTrash, FaCheck, FaSpinner } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useUpload } from '../../hooks/useUpload';
import { useAuth } from '../../hooks/useAuth';
import { patientAPI } from '../../services/api';
import styles from './Upload.module.css';

const Upload = () => {
  const { user } = useAuth();
  const { uploadFiles, isUploading, progress, uploadedFiles } = useUpload();
  const [files, setFiles] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [documentType, setDocumentType] = useState('prescription');
  const [uploadComplete, setUploadComplete] = useState(false);

  useEffect(() => {
    patientAPI
      .getAll()
      .then((list) => {
        setPatients(list);
        if (list.length > 0) setPatientId(list[0].patient_id);
      })
      .catch(() => {});
  }, []);

  const onDrop = useCallback((acceptedFiles) => {
    const fileObjects = acceptedFiles.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'pending',
    }));
    setFiles((prev) => [...prev, ...fileObjects]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxSize: 50 * 1024 * 1024,
  });

  const handleRemoveFile = (fileId) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error('Please select files to upload');
      return;
    }
    if (!patientId) {
      toast.error('Please select a patient');
      return;
    }

    const fileList = files.map((f) => f.file);
    await uploadFiles(fileList, patientId, documentType);
    setUploadComplete(true);
    setTimeout(() => {
      setFiles([]);
      setUploadComplete(false);
    }, 3000);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={styles.uploadPage}>
      <div className={styles.header}>
        <h1>Upload Patient Records</h1>
        <p>Upload medical documents to build the patient's longitudinal health timeline</p>
      </div>

      <div className={styles.content}>
        <div className={styles.uploadArea}>
          <div
            {...getRootProps()}
            className={`${styles.dropzone} ${isDragActive ? styles.active : ''}`}
          >
            <input {...getInputProps()} />
            <div className={styles.dropzoneContent}>
              <FaUpload className={styles.uploadIcon} />
              <h3>Drag & drop files here</h3>
              <p>or click to browse</p>
              <div className={styles.fileTypes}>
                <span>PDF</span>
                <span>DOC</span>
                <span>DOCX</span>
                <span>TXT</span>
                <span>JPG</span>
                <span>PNG</span>
              </div>
              <p className={styles.maxSize}>Max file size: 50MB</p>
            </div>
          </div>

          <div className={styles.uploadControls}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>
                Patient *
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className={styles.input}
                  disabled={isUploading}
                >
                  {patients.length === 0 && <option value="">No patients available</option>}
                  {patients.map((p) => (
                    <option key={p.patient_id} value={p.patient_id}>
                      {p.patient_id} - {p.first_name} {p.last_name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label}>
                Document Type
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className={styles.input}
                  disabled={isUploading}
                >
                  <option value="prescription">Prescription</option>
                  <option value="lab_report">Lab Report</option>
                  <option value="doctor_note">Doctor Note</option>
                  <option value="discharge_summary">Discharge Summary</option>
                  <option value="radiology">Radiology Report</option>
                  <option value="other">Other</option>
                </select>
              </label>
            </div>

            <button
              className={`${styles.uploadButton} ${isUploading ? styles.uploading : ''}`}
              onClick={handleUpload}
              disabled={files.length === 0 || isUploading || !patientId}
            >
              {isUploading ? (
                <>
                  <FaSpinner className={styles.spinner} />
                  Uploading... {progress}%
                </>
              ) : (
                <>
                  <FaUpload />
                  Upload Files ({files.length})
                </>
              )}
            </button>
          </div>
        </div>

        {isUploading && (
          <div className={styles.progressSection}>
            <div className={styles.progressBar}>
              <div className={styles.progressFill} style={{ width: `${progress}%` }} />
            </div>
            <span className={styles.progressText}>{progress}% Complete</span>
          </div>
        )}

        {uploadComplete && (
          <motion.div
            className={styles.successMessage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <FaCheck className={styles.successIcon} />
            <span>Upload completed! Processing in the background...</span>
          </motion.div>
        )}

        <div className={styles.fileList}>
          <h3>Selected Files ({files.length})</h3>
          {files.length === 0 ? (
            <div className={styles.emptyFiles}>
              <p>No files selected</p>
            </div>
          ) : (
            <div className={styles.files}>
              <AnimatePresence>
                {files.map((file) => (
                  <motion.div
                    key={file.id}
                    className={styles.fileItem}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <div className={styles.fileInfo}>
                      <FaFile className={styles.fileIcon} />
                      <div className={styles.fileDetails}>
                        <span className={styles.fileName}>{file.name}</span>
                        <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
                      </div>
                    </div>
                    <button
                      className={styles.removeFile}
                      onClick={() => handleRemoveFile(file.id)}
                      disabled={isUploading}
                    >
                      <FaTrash />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Upload;
