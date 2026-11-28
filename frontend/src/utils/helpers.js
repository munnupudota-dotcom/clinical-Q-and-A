// src/utils/helpers.js
import { format, parseISO, differenceInDays, isToday, isYesterday } from 'date-fns';

export const formatDate = (date, formatString = 'MMM d, yyyy') => {
  if (!date) return 'N/A';
  try {
    return format(parseISO(date), formatString);
  } catch {
    return 'Invalid date';
  }
};

export const formatDateTime = (date) => {
  if (!date) return 'N/A';
  try {
    const parsed = parseISO(date);
    if (isToday(parsed)) {
      return `Today at ${format(parsed, 'h:mm a')}`;
    }
    if (isYesterday(parsed)) {
      return `Yesterday at ${format(parsed, 'h:mm a')}`;
    }
    return format(parsed, 'MMM d, yyyy h:mm a');
  } catch {
    return 'Invalid date';
  }
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const getConfidenceLevel = (confidence) => {
  if (confidence >= 80) return 'high';
  if (confidence >= 60) return 'medium';
  return 'low';
};

export const getConfidenceColor = (confidence) => {
  if (confidence >= 80) return 'var(--success)';
  if (confidence >= 60) return 'var(--warning)';
  return 'var(--danger)';
};

export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};

export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
};