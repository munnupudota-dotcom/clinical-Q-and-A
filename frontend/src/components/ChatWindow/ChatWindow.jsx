// src/components/ChatWindow/ChatWindow.jsx
import React, { useState, useRef, useEffect } from 'react';
import { FaPaperPlane, FaMicrophone, FaSpinner } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useChat } from '../../hooks/useChat';
import ConfidenceBar from '../ConfidenceBar/ConfidenceBar';
import EvidenceCard from '../EvidenceCard/EvidenceCard';
import styles from './ChatWindow.module.css';

const ChatWindow = ({ patientId, onEvidenceClick }) => {
  const { messages, sendMessage, isProcessing } = useChat(patientId);
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isProcessing || !patientId) {
      if (!patientId) toast.error('Please select a patient first');
      return;
    }
    const userMessage = input.trim();
    setInput('');
    try {
      await sendMessage(patientId, userMessage);
    } catch (err) {
      console.error('Send failed:', err);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window)) {
      toast.error('Voice input not supported in this browser');
      return;
    }
    setIsRecording(true);
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join('');
      setInput(transcript);
    };
    recognition.onend = () => setIsRecording(false);
    recognition.start();
  };

  const suggestions = [
    'What medications is the patient on?',
    'When was the patient diagnosed?',
    'What is the diagnosis?',
    'Show me the prescription details',
  ];

  return (
    <div className={styles.chatWindow}>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <h3>Clinical Consultation</h3>
          <span className={styles.status}>
            <span className={styles.statusDot}></span>
            Patient: {patientId || 'none'} — {isProcessing ? 'Processing...' : 'Ready'}
          </span>
        </div>
      </div>

      <div className={styles.messagesContainer}>
        <div className={styles.messages}>
          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>💬</div>
              <h3>Start a Clinical Consultation</h3>
              <p>Ask any question about the patient's medical history</p>
              <div className={styles.suggestions}>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    className={styles.suggestionChip}
                    onClick={() => setInput(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={index}
                className={`${styles.message} ${
                  message.role === 'user' ? styles.user : styles.assistant
                }`}
              >
                <div className={styles.messageAvatar}>
                  {message.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className={styles.messageContent}>
                  <div className={styles.messageText}>{message.content}</div>

                  {message.evidence && message.evidence.length > 0 && (
                    <div className={styles.evidenceSection}>
                      <div className={styles.evidenceHeader}>
                        <span>📄 Supporting Evidence</span>
                        <span className={styles.evidenceCount}>
                          {message.evidence.length} sources
                        </span>
                      </div>
                      <div className={styles.evidenceList}>
                        {message.evidence.map((ev, idx) => (
                          <EvidenceCard
                            key={idx}
                            evidence={ev}
                            onClick={() => onEvidenceClick?.(ev)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {message.confidence !== undefined && message.confidence < 100 && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <ConfidenceBar confidence={message.confidence} />
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isProcessing && (
            <div className={`${styles.message} ${styles.assistant}`}>
              <div className={styles.messageAvatar}>🤖</div>
              <div className={styles.messageContent}>
                <div className={styles.typingIndicator}>
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className={styles.inputArea}>
        <form onSubmit={handleSubmit} className={styles.inputForm}>
          <div className={styles.inputWrapper}>
            <button
              type="button"
              className={styles.voiceButton}
              onClick={handleVoiceInput}
              disabled={isRecording}
            >
              <FaMicrophone className={isRecording ? styles.recording : ''} />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={patientId ? 'Ask a clinical question...' : 'Select a patient first'}
              className={styles.input}
              disabled={isProcessing || !patientId}
            />

            <button
              type="submit"
              className={styles.sendButton}
              disabled={!input.trim() || isProcessing || !patientId}
            >
              {isProcessing ? <FaSpinner className={styles.spinner} /> : <FaPaperPlane />}
            </button>
          </div>
        </form>
        <div className={styles.inputFooter}>
          <span className={styles.footerText}>
            AI responses are grounded in medical evidence from the patient's records
          </span>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
