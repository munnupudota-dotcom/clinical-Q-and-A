// src/pages/Reports/Reports.jsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  FaChartBar, 
  FaFilePdf, 
  FaDownload, 
  FaCalendar,
  FaFilter,
  FaFileAlt,
  FaUserMd,
  FaPrescription,
  FaFlask,
  FaStethoscope
} from 'react-icons/fa';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import styles from './Reports.module.css';

const Reports = () => {
  const [dateRange, setDateRange] = useState('month');
  const [selectedReport, setSelectedReport] = useState(null);

  const confidenceData = [
    { month: 'Jan', confidence: 85 },
    { month: 'Feb', confidence: 88 },
    { month: 'Mar', confidence: 92 },
    { month: 'Apr', confidence: 90 },
    { month: 'May', confidence: 94 },
    { month: 'Jun', confidence: 96 },
  ];

  const queryTypes = [
    { name: 'Diagnosis', value: 35 },
    { name: 'Medication', value: 25 },
    { name: 'Lab Results', value: 20 },
    { name: 'Procedures', value: 12 },
    { name: 'Other', value: 8 },
  ];

  const COLORS = ['#2563eb', '#7c3aed', '#22c55e', '#f59e0b', '#ef4444'];

  const reportTemplates = [
    {
      id: 1,
      title: 'Clinical Summary Report',
      description: 'Comprehensive overview of patient health status',
      icon: <FaFileAlt />,
      type: 'summary'
    },
    {
      id: 2,
      title: 'Medication History',
      description: 'Detailed medication timeline and adherence',
      icon: <FaPrescription />,
      type: 'medication'
    },
    {
      id: 3,
      title: 'Lab Results Analysis',
      description: 'Trend analysis of laboratory findings',
      icon: <FaFlask />,
      type: 'lab'
    },
    {
      id: 4,
      title: 'Diagnostic Timeline',
      description: 'Chronological view of diagnoses and treatments',
      icon: <FaStethoscope />,
      type: 'diagnostic'
    },
  ];

  const recentReports = [
    {
      id: 1,
      title: 'Patient PAT001 - Annual Summary',
      date: '2024-01-15',
      pages: 12,
      size: '2.4 MB'
    },
    {
      id: 2,
      title: 'Patient PAT002 - Medication Review',
      date: '2024-01-10',
      pages: 8,
      size: '1.8 MB'
    },
    {
      id: 3,
      title: 'Patient PAT003 - Lab Trend Analysis',
      date: '2024-01-05',
      pages: 15,
      size: '3.1 MB'
    },
  ];

  return (
    <div className={styles.reportsPage}>
      <div className={styles.header}>
        <div>
          <h1>Reports & Analytics</h1>
          <p>Generate and view clinical reports and analytics</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.dateRange}>
            <FaCalendar className={styles.calendarIcon} />
            <select 
              value={dateRange} 
              onChange={(e) => setDateRange(e.target.value)}
              className={styles.dateSelect}
            >
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="quarter">Last 3 Months</option>
              <option value="year">Last Year</option>
            </select>
          </div>
          <button className={styles.generateButton}>
            <FaFilePdf />
            Generate Report
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statValue}>342</span>
          <span className={styles.statLabel}>Total Queries</span>
          <span className={styles.statChange}>+12% from last month</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>94%</span>
          <span className={styles.statLabel}>Average Confidence</span>
          <span className={styles.statChange}>+3% improvement</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>1,284</span>
          <span className={styles.statLabel}>Documents Processed</span>
          <span className={styles.statChange}>+23% increase</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>98.5%</span>
          <span className={styles.statLabel}>Evidence Attribution</span>
          <span className={styles.statChange}>+1.2% accuracy</span>
        </div>
      </div>

      <div className={styles.chartsGrid}>
        <div className={styles.chartCard}>
          <h3>Confidence Score Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={confidenceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis domain={[70, 100]} />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="confidence" 
                stroke="#2563eb" 
                strokeWidth={3}
                dot={{ r: 6 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className={styles.chartCard}>
          <h3>Query Type Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={queryTypes}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {queryTypes.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={styles.templatesSection}>
        <h2>Report Templates</h2>
        <div className={styles.templatesGrid}>
          {reportTemplates.map((template) => (
            <motion.div
              key={template.id}
              className={styles.templateCard}
              whileHover={{ y: -4 }}
              onClick={() => setSelectedReport(template.id)}
            >
              <div className={styles.templateIcon}>{template.icon}</div>
              <h4>{template.title}</h4>
              <p>{template.description}</p>
              <button className={styles.useTemplateButton}>
                Generate
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      <div className={styles.recentSection}>
        <div className={styles.sectionHeader}>
          <h2>Recent Reports</h2>
          <button className={styles.viewAllButton}>
            View All
            <FaFilter />
          </button>
        </div>
        <div className={styles.reportsList}>
          {recentReports.map((report) => (
            <div key={report.id} className={styles.reportItem}>
              <div className={styles.reportInfo}>
                <FaFilePdf className={styles.reportIcon} />
                <div>
                  <h4>{report.title}</h4>
                  <div className={styles.reportMeta}>
                    <span>{report.date}</span>
                    <span>• {report.pages} pages</span>
                    <span>• {report.size}</span>
                  </div>
                </div>
              </div>
              <button className={styles.downloadButton}>
                <FaDownload />
                Download
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Reports;