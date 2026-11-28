import React, { useState, useEffect } from 'react';
import { FaSearch, FaFilter, FaClock, FaUserMd, FaFileMedical } from 'react-icons/fa';
import { chatAPI } from '../../services/api';
import styles from './History.module.css';

const History = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    chatAPI
      .getAllHistory()
      .then((data) => setConversations(data || []))
      .catch(() => setConversations([]))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredConversations = conversations.filter((conv) => {
    const q = searchTerm.toLowerCase();
    return (
      !searchTerm ||
      conv.question?.toLowerCase().includes(q) ||
      conv.answer?.toLowerCase().includes(q) ||
      conv.patient_name?.toLowerCase().includes(q)
    );
  });

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(dateString));
    } catch {
      return 'Invalid date';
    }
  };

  return (
    <div className={styles.historyPage}>
      <div className={styles.header}>
        <h1>Conversation History</h1>
        <p>Review past clinical consultations and their evidence</p>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchWrapper}>
          <FaSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.filterWrapper}>
          <FaFilter className={styles.filterIcon} />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All Conversations</option>
            <option value="high">High Confidence</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className={styles.emptyState}><p>Loading...</p></div>
      ) : filteredConversations.length === 0 ? (
        <div className={styles.emptyState}>
          <FaFileMedical size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p>No conversations yet.</p>
          <p style={{ fontSize: '0.875rem', opacity: 0.7, marginTop: 8 }}>
            Go to the Chat page and ask a question to see history here.
          </p>
        </div>
      ) : (
        <div className={styles.conversationsList}>
          {filteredConversations.map((conv) => (
            <div
              key={conv.id}
              className={`${styles.conversationCard} ${selectedConversation === conv.id ? styles.selected : ''}`}
              onClick={() => setSelectedConversation(conv.id)}
            >
              <div className={styles.cardHeader}>
                <div className={styles.patientInfo}>
                  <div className={styles.patientAvatar}><FaUserMd /></div>
                  <div>
                    <h4>{conv.patient_name || 'Unknown patient'}</h4>
                    <span className={styles.patientId}>ID: {conv.patient_id}</span>
                  </div>
                </div>
                <div className={styles.cardMeta}>
                  <span className={styles.date}>
                    <FaClock /> {formatDate(conv.created_at)}
                  </span>
                  <span
                    className={`${styles.confidence} ${
                      conv.confidence >= 80
                        ? styles.high
                        : conv.confidence >= 60
                        ? styles.medium
                        : styles.low
                    }`}
                  >
                    {Math.round(conv.confidence)}% Confidence
                  </span>
                </div>
              </div>

              <div className={styles.questionSection}>
                <span className={styles.questionLabel}>Question</span>
                <p className={styles.question}>{conv.question}</p>
              </div>

              <div className={styles.answerSection}>
                <span className={styles.answerLabel}>Answer</span>
                <p className={styles.answer}>{conv.answer}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
