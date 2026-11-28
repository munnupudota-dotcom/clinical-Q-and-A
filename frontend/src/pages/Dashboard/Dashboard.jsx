import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaFileMedical, FaComments, FaChartLine, FaDatabase,
  FaArrowRight, FaClock, FaCheckCircle, FaExclamationTriangle,
  FaUpload, FaQuestionCircle, FaFileAlt, FaStethoscope, FaCheck, FaExclamation
} from 'react-icons/fa';
import { useAuth } from '../../hooks/useAuth';
import { patientAPI, evidenceAPI } from '../../services/api';
import styles from './Dashboard.module.css';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    patientAPI.getAll().then((list) => {
      setPatients(list);
      if (list.length > 0) setSelectedPatient(list[0].patient_id);
    }).catch(() => {});
  }, []);

  const stats = [
    { icon: <FaFileMedical />, label: 'Total Records', value: '1,284', change: '+12%' },
    { icon: <FaComments />, label: 'Questions Answered', value: '342', change: '+8%' },
    { icon: <FaChartLine />, label: 'Avg Confidence', value: '94%', change: '+3%' },
    { icon: <FaDatabase />, label: 'Vector Embeddings', value: '12.5K', change: '+23%' },
  ];

  const recentActivity = [
    { id: 1, description: 'Uploaded MRI report for Patient PAT001', time: '2 minutes ago', status: 'completed' },
    { id: 2, description: 'Asked about diabetes diagnosis', time: '15 minutes ago', status: 'completed' },
    { id: 3, description: 'Abnormal lab result detected', time: '1 hour ago', status: 'warning' },
  ];

  const quickActions = [
    { label: 'Upload Records', icon: <FaUpload />, path: '/upload', color: '#0284c7' },
    { label: 'Ask Question', icon: <FaQuestionCircle />, path: '/chat', color: '#059669' },
    { label: 'View Reports', icon: <FaFileAlt />, path: '/reports', color: '#d97706' },
  ];

  const systemStatus = [
    { label: 'Vector Database', status: 'online' },
    { label: 'LLM Service', status: 'online' },
    { label: 'Embedding Model', status: 'online' },
    { label: 'Cross-Encoder', status: 'online' },
  ];

  // High-Fidelity Mock Timeline Data
  const timelineEvents = [
    {
      id: 1,
      title: 'Patient Checked In',
      time: 'Today, 09:15 AM',
      desc: 'Routine follow-up for Type-II Diabetes management.',
      icon: <FaCheck />,
      color: '#0284c7',
      bg: '#e0f2fe',
      tags: [{ label: 'Low Risk', type: 'Low' }]
    },
    {
      id: 2,
      title: 'LSTM Risk Assessment Completed',
      time: 'Today, 09:20 AM',
      desc: 'AI model analyzed longitudinal lab results. Diabetic neuropathy risk: 12%.',
      icon: <FaStethoscope />,
      color: '#059669',
      bg: '#dcfce7',
      tags: [{ label: 'AI Analysis', type: 'Low' }]
    },
    {
      id: 3,
      title: 'FastAPI Prediction Generated',
      time: 'Today, 09:22 AM',
      desc: 'Cross-encoder reranked 5 patient records. Confidence score: 94%.',
      icon: <FaExclamation />,
      color: '#d97706',
      bg: '#fef3c7',
      tags: [{ label: 'Moderate Risk', type: 'High' }]
    },
    {
      id: 4,
      title: 'Prescription Extracted',
      time: 'Yesterday, 14:30 PM',
      desc: 'Metformin 500mg, Lisinopril 10mg extracted from amma mri.pdf.',
      icon: <FaFileMedical />,
      color: '#7c3aed',
      bg: '#ede9fe',
      tags: [{ label: 'Verified', type: 'Low' }]
    }
  ];

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>Welcome back, {user?.full_name || user?.name || 'Doctor'}!</h1>
          <p>Manage patient records and clinical insights</p>
        </div>
        <div className={styles.headerRight}>
          <select
            value={selectedPatient}
            onChange={(e) => setSelectedPatient(e.target.value)}
            className={styles.patientSelect}
          >
            {patients.length === 0 && <option value="">No patients yet</option>}
            {patients.map((p) => (
              <option key={p.patient_id} value={p.patient_id}>
                {p.patient_id} - {p.first_name} {p.last_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.statsGrid}>
        {stats.map((stat, i) => (
          <div key={i} className={styles.statCard}>
            <div className={styles.statIcon}>{stat.icon}</div>
            <div className={styles.statInfo}>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>{stat.label}</div>
              <div className={`${styles.statChange} ${styles.positive}`}>{stat.change}</div>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.mainGrid}>
        {/* HIGH FIDELITY TIMELINE */}
        <div className={styles.timelineSection}>
          <div className={styles.sectionHeader}>
            <h2>Patient Timeline</h2>
            <button className={styles.viewAllButton} onClick={() => navigate('/history')}>
              View All <FaArrowRight />
            </button>
          </div>
          <div className={styles.timelineContent}>
            {timelineEvents.map((event, index) => (
              <div key={event.id} className={styles.timelineItem}>
                <div className={styles.timelineNode} style={{ background: event.bg, color: event.color }}>
                  {event.icon}
                </div>
                <div className={styles.timelineContentBox}>
                  <div className={styles.timelineHeader}>
                    <span className={styles.timelineTitle}>{event.title}</span>
                    <span className={styles.timelineTime}>{event.time}</span>
                  </div>
                  <div className={styles.timelineDesc}>{event.desc}</div>
                  <div className={styles.timelineTags}>
                    {event.tags.map((tag, i) => (
                      <span key={i} className={`${styles.tag} ${tag.type === 'Low' ? styles.tagLow : styles.tagHigh}`}>
                        {tag.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.sidebar}>
          <div className={styles.card}>
            <h3>Quick Actions</h3>
            <div className={styles.actionList}>
              {quickActions.map((a, i) => (
                <button key={i} className={styles.actionButton} onClick={() => navigate(a.path)}>
                  <span className={styles.actionIcon} style={{ color: a.color }}>{a.icon}</span>
                  <span>{a.label}</span>
                  <FaArrowRight className={styles.actionArrow} />
                </button>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <h3>Recent Activity</h3>
            <div className={styles.activityList}>
              {recentActivity.map((a) => (
                <div key={a.id} className={styles.activityItem}>
                  <div className={styles.activityStatus}>
                    {a.status === 'completed' && <FaCheckCircle className={styles.statusCompleted} />}
                    {a.status === 'warning' && <FaExclamationTriangle className={styles.statusWarning} />}
                    {a.status === 'processing' && <FaClock className={styles.statusProcessing} />}
                  </div>
                  <div className={styles.activityContent}>
                    <div className={styles.activityDescription}>{a.description}</div>
                    <div className={styles.activityTime}>{a.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <h3>System Health</h3>
            <div className={styles.statusList}>
              {systemStatus.map((s, i) => (
                <div key={i} className={styles.statusItem}>
                  <span className={styles.statusLabel}>{s.label}</span>
                  <span className={`${styles.statusDot} ${styles.online}`}>Online</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
