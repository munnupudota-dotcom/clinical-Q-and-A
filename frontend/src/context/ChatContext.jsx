import React, { createContext, useState, useCallback } from 'react';
import { chatAPI } from '../services/api';
import toast from 'react-hot-toast';

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState(null);

  const sendMessage = useCallback(async (patientId, message) => {
    if (!message.trim()) return;

    const userMsg = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    try {
      const data = await chatAPI.send(patientId, message);

      const aiMsg = {
        role: 'assistant',
        content: data.answer,
        evidence: data.evidence || [],
        confidence: data.confidence,
        timestamp: data.timestamp || new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setCurrentAnswer(aiMsg);
      return aiMsg;
    } catch (err) {
      toast.error('Chat request failed');
      const errMsg = {
        role: 'assistant',
        content:
          '⚠️ Could not reach the AI service. Check that the backend is running on http://localhost:8000.',
        evidence: [],
        confidence: 0,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
      throw err;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setCurrentAnswer(null);
  }, []);

  return (
    <ChatContext.Provider
      value={{ messages, isProcessing, currentAnswer, sendMessage, clearMessages }}
    >
      {children}
    </ChatContext.Provider>
  );
};
