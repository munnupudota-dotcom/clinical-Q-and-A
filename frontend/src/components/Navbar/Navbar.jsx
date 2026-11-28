// src/components/Navbar/Navbar.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaSearch,
  FaBell,
  FaUserCircle,
  FaSignOutAlt,
  FaCog,
  FaSun,
  FaMoon,
  FaUser,
} from 'react-icons/fa';
import { useAuth } from '../../hooks/useAuth';
import styles from './Navbar.module.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState(
    () => localStorage.getItem('theme') || 'light'
  );
  const dropdownRef = useRef(null);

  // Sync theme to <html data-theme>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const displayName = user?.full_name || user?.name || 'User';
  const userInitial = displayName.trim().charAt(0).toUpperCase();

  return (
    <nav className={styles.navbar}>
      <div className={styles.container}>
        {/* ---------- LEFT ---------- */}
        <div className={styles.leftSection}>
          <Link to="/dashboard" className={styles.brand}>
            <div className={styles.brandIcon}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className={styles.brandName}>ClinicalQA</span>
            <span className={styles.brandTag}>Healthcare AI</span>
          </Link>

          <form onSubmit={handleSearch} className={styles.searchForm}>
            <div className={styles.searchWrapper}>
              <FaSearch className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search medical records…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
                aria-label="Search"
              />
            </div>
          </form>
        </div>

        {/* ---------- RIGHT ---------- */}
        <div className={styles.rightSection}>
          {/* Theme toggle */}
          <button
            className={styles.iconButton}
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <FaMoon /> : <FaSun />}
          </button>

          {/* Notifications */}
          <button className={styles.iconButton} aria-label="Notifications">
            <FaBell />
            <span className={styles.notificationBadge}>3</span>
          </button>

          {/* User menu */}
          <div className={styles.userMenu} ref={dropdownRef}>
            <button
              className={styles.userButton}
              onClick={() => setIsDropdownOpen((v) => !v)}
              aria-label="User menu"
              aria-expanded={isDropdownOpen}
            >
              <FaUserCircle className={styles.userIcon} />
              <span className={styles.userName}>{displayName}</span>
            </button>

            {isDropdownOpen && (
              <div className={styles.dropdown}>
                <div className={styles.dropdownHeader}>
                  <div className={styles.dropdownUserInfo}>
                    <div className={styles.dropdownAvatar}>{userInitial}</div>
                    <div>
                      <div className={styles.dropdownUserName}>{displayName}</div>
                      <div className={styles.dropdownUserEmail}>{user?.email}</div>
                    </div>
                  </div>
                </div>

                <ul className={styles.dropdownMenu}>
                  <li>
                    <Link
                      to="/profile"
                      className={styles.dropdownItem}
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <FaUser /> Profile
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/settings"
                      className={styles.dropdownItem}
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <FaCog /> Settings
                    </Link>
                  </li>
                  <li className={styles.dropdownDivider} />
                  <li>
                    <button onClick={handleLogout} className={styles.dropdownItem}>
                      <FaSignOutAlt /> Logout
                    </button>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;