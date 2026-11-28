// src/components/EvidenceCard/EvidenceCard.jsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FaFile, FaExpand, FaCopy, FaCheck } from 'react-icons/fa';
import styles from './EvidenceCard.module.css';

const EvidenceCard = ({ evidence, onClick, compact = false }) => {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    const text = `${evidence.source}\nPage ${evidence.page}\n${evidence.text}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      txt: '📃',
      jpg: '🖼️',
      jpeg: '🖼️',
      png: '🖼️',
    };
    return icons[ext] || '📄';
  };

  return (
    <motion.div
      className={`${styles.card} ${compact ? styles.compact : ''}`}
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <div className={styles.header}>
        <div className={styles.fileInfo}>
          <span className={styles.fileIcon}>{getFileIcon(evidence.source)}</span>
          <div className={styles.fileDetails}>
            <span className={styles.fileName}>{evidence.source}</span>
            <span className={styles.fileMeta}>
              Page {evidence.page} • Paragraph {evidence.paragraph}
            </span>
          </div>
        </div>
        <div className={styles.actions}>
          <button
            className={styles.actionButton}
            onClick={() => setExpanded(!expanded)}
            title="Expand"
          >
            <FaExpand />
          </button>
          <button
            className={styles.actionButton}
            onClick={handleCopy}
            title="Copy"
          >
            {copied ? <FaCheck className={styles.copied} /> : <FaCopy />}
          </button>
        </div>
      </div>

      <div className={styles.content}>
        <p className={styles.text}>
          {expanded || compact ? evidence.text : `${evidence.text.slice(0, 150)}...`}
          {!compact && !expanded && evidence.text.length > 150 && (
            <span 
              className={styles.readMore}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(true);
              }}
            >
              Read more
            </span>
          )}
        </p>
      </div>

      {evidence.highlights && evidence.highlights.length > 0 && (
        <div className={styles.highlights}>
          {evidence.highlights.map((highlight, index) => (
            <span key={index} className={styles.highlightTag}>
              {highlight}
            </span>
          ))}
        </div>
      )}

      {evidence.confidence !== undefined && (() => {
        // Backend sends a 0-1 float; convert to 0-100 for display
        const pct = Math.round((evidence.confidence || 0) * 100);
        const color =
          pct >= 80 ? 'var(--success)' :
          pct >= 60 ? 'var(--warning)' :
          'var(--danger)';
        return (
          <div className={styles.confidenceIndicator}>
            <div className={styles.confidenceBar}>
              <div
                className={styles.confidenceFill}
                style={{ width: `${pct}%`, background: color }}
              />
            </div>
            <span className={styles.confidenceText}>
              {pct}% confidence
            </span>
          </div>
        );
      })()}
    </motion.div>
  );
};

export default EvidenceCard;