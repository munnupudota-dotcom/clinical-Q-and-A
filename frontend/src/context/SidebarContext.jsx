// src/context/SidebarContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';

const SidebarContext = createContext();

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};

export const SidebarProvider = ({ children }) => {
  // Check if window is available (for SSR)
  const getInitialState = () => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebarOpen');
      const isMobile = window.innerWidth <= 768;
      // If saved state exists, use it, otherwise default to !isMobile
      if (saved !== null) {
        return JSON.parse(saved);
      }
      return !isMobile;
    }
    return true;
  };

  const [isOpen, setIsOpen] = useState(getInitialState);

  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth <= 768;
      if (isMobile) {
        setIsOpen(false);
        localStorage.setItem('sidebarOpen', JSON.stringify(false));
      } else {
        // On desktop, open if not manually closed
        const saved = localStorage.getItem('sidebarOpen');
        if (saved === null) {
          setIsOpen(true);
          localStorage.setItem('sidebarOpen', JSON.stringify(true));
        }
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => {
    setIsOpen(prev => {
      const newState = !prev;
      localStorage.setItem('sidebarOpen', JSON.stringify(newState));
      return newState;
    });
  };

  const closeSidebar = () => {
    setIsOpen(false);
    localStorage.setItem('sidebarOpen', JSON.stringify(false));
  };

  const openSidebar = () => {
    setIsOpen(true);
    localStorage.setItem('sidebarOpen', JSON.stringify(true));
  };

  return (
    <SidebarContext.Provider value={{ isOpen, toggleSidebar, closeSidebar, openSidebar }}>
      {children}
    </SidebarContext.Provider>
  );
};