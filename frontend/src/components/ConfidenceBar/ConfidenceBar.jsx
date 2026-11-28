// src/components/ConfidenceBar/ConfidenceBar.jsx
import React from 'react';
import { motion } from 'framer-motion';
import styles from './ConfidenceBar.module.css';

const ConfidenceBar = ({ confidence, size = 'medium', showLabel = true }) => {
  const getColor = (value) => {
    if (value >= 80) return 'var(--success)';
    if (value >= 60) return 'var(--warning)';
    return 'var(--danger)';
  };

  const getLabel = (value) => {
    if (value >= 80) return 'High Confidence';
    if (value >= 60) return 'Moderate Confidence';
    return 'Low Confidence';
  };

  const getEmoji = (value) => {
    if (value >= 80) return '✅';
    if (value >= 60) return '⚠️';
    return '❌';
  };

  return (
    <div className={`${styles.container} ${styles[size]}`}>
      <div className={styles.barWrapper}>
        <motion.div
          className={styles.bar}
          initial={{ width: 0 }}
          animate={{ width: `${confidence}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ backgroundColor: getColor(confidence) }}
        />
      </div>
      {showLabel && (
        <div className={styles.label}>
          <span className={styles.emoji}>{getEmoji(confidence)}</span>
          <span className={styles.text}>{getLabel(confidence)}</span>
          <span className={styles.value}>{confidence}%</span>
        </div>
      )}
    </div>
  );
};

export default ConfidenceBar;