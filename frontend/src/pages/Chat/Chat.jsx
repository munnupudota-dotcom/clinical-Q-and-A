// src/pages/Chat/Chat.jsx
import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import ChatWindow from '../../components/ChatWindow/ChatWindow';
import Timeline from '../../components/Timeline/Timeline';
import { useTimeline } from '../../hooks/useTimeline';
import styles from './Chat.module.css';

const Chat = () => {
  const { patientId } = useParams();
  const [selectedPatient, setSelectedPatient] = useState(patientId || 'PAT001');
  const [showTimeline, setShowTimeline] = useState(true);
  const { timeline, isLoading } = useTimeline(selectedPatient);

  const handleEvidenceClick = (evidence) => {
    console.log('Evidence clicked:', evidence);
  };

  return (
    <div className={styles.chatPage}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>Clinical Consultation</h1>
          <select 
            value={selectedPatient} 
            onChange={(e) => setSelectedPatient(e.target.value)}
            className={styles.patientSelect}
          >
            <option value="PAT001">Patient PAT001 - John Doe</option>
            <option value="PAT002">Patient PAT002 - Jane Smith</option>
            <option value="PAT003">Patient PAT003 - Robert Johnson</option>
          </select>
        </div>
        <button 
          className={styles.toggleButton}
          onClick={() => setShowTimeline(!showTimeline)}
        >
          {showTimeline ? 'Hide Timeline' : 'Show Timeline'}
        </button>
      </div>

      <div className={styles.chatLayout}>
        <div className={styles.chatContainer}>
          <ChatWindow 
            patientId={selectedPatient} 
            onEvidenceClick={handleEvidenceClick}
          />
        </div>
        {showTimeline && (
          <div className={styles.timelineContainer}>
            <div className={styles.timelineWrapper}>
              <Timeline events={timeline} isLoading={isLoading} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;