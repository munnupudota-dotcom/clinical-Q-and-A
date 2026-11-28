import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaTools } from 'react-icons/fa';
import styles from './ComingSoon.module.css';

const ComingSoon = () => {
  const navigate = useNavigate();

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.iconWrapper}>
          <FaTools className={styles.icon} />
        </div>
        <h1>Module Under Construction</h1>
        <p>
          We are currently building this feature to bring you the best clinical experience. 
          It will be available in the next update.
        </p>
        <button className={styles.backButton} onClick={() => navigate('/dashboard')}>
          <FaArrowLeft /> Back to Dashboard
        </button>
      </div>
    </div>
  );
};

export default ComingSoon;
