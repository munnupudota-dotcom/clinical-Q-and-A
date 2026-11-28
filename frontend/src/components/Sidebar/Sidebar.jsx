import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  FaHome, FaUpload, FaComments, FaHistory, FaChartBar,
  FaFileMedical, FaRobot, FaDatabase, FaCog, FaServer, FaMicrochip
} from 'react-icons/fa';
import styles from './Sidebar.module.css';

const Sidebar = () => {
  const menuItems = [
    { path: '/dashboard', icon: FaHome, label: 'Dashboard' },
    { path: '/upload', icon: FaUpload, label: 'Upload Records' },
    { path: '/chat', icon: FaComments, label: 'Clinical Chat' },
    { path: '/history', icon: FaHistory, label: 'History' },
    { path: '/reports', icon: FaChartBar, label: 'Reports' },
  ];

  const bottomItems = [
    { icon: FaFileMedical, label: 'Medical Database', path: '/coming-soon' },
    { icon: FaRobot, label: 'AI Assistant', path: '/coming-soon' },
    { icon: FaDatabase, label: 'Data Sources', path: '/coming-soon' },
    { icon: FaCog, label: 'Settings', path: '/coming-soon' },
  ];

  return (
    <aside className={styles.sidebar}>
      <nav className={styles.nav}>
        <ul className={styles.menu}>
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) => 
                  `${styles.menuItem} ${isActive ? styles.active : ''}`
                }
              >
                <item.icon className={styles.icon} />
                <span className={styles.label}>{item.label}</span>
                {item.path === '/chat' && (
                  <span className={styles.badge}>Live</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={styles.divider} />

        <ul className={styles.bottomMenu}>
          {bottomItems.map((item, index) => (
            <li key={index}>
              <NavLink
                to={item.path}
                className={({ isActive }) => 
                  `${styles.menuItem} ${isActive ? styles.active : ''}`
                }
              >
                <item.icon className={styles.icon} />
                <span className={styles.label}>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={styles.statusCard}>
          <div className={styles.statusIndicator}>
            <span className={styles.statusDot}></span>
            <span className={styles.statusText}>System Online</span>
          </div>
          <div className={styles.statusDetails}>
            <div className={styles.statusItem}>
              <span><FaDatabase className={styles.statusIcon} /> Vector DB</span>
              <span className={styles.statusValue}>1,284 docs</span>
            </div>
            <div className={styles.statusItem}>
              <span><FaMicrochip className={styles.statusIcon} /> LLM Ready</span>
              <span className={styles.statusValue}>✓ Active</span>
            </div>
            <div className={styles.statusItem}>
              <span><FaServer className={styles.statusIcon} /> Status</span>
              <span className={styles.statusValue}>100%</span>
            </div>
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
