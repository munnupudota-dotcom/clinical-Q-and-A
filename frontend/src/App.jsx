// src/App.jsx
import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ChatProvider } from './context/ChatContext';
import { AppProvider } from './context/AppContext';
import { SidebarProvider } from './context/SidebarContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar/Navbar';
import Sidebar from './components/Sidebar/Sidebar';
import styles from './App.module.css';

// Lazy load pages
const Login = lazy(() => import('./pages/Login/Login'));
const Register = lazy(() => import('./pages/Register/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Upload = lazy(() => import('./pages/Upload/Upload'));
const Chat = lazy(() => import('./pages/Chat/Chat'));
const History = lazy(() => import('./pages/History/History'));
const Reports = lazy(() => import('./pages/Reports/Reports'));
const ComingSoon = lazy(() => import('./pages/ComingSoon/ComingSoon'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

// Reusable layout wrapper for authenticated pages
const AppLayout = ({ children }) => (
  <div className={styles.layout}>
    <Navbar />
    <div className={styles.mainContent}>
      <Sidebar />
      <main className={styles.content}>{children}</main>
    </div>
  </div>
);

function App() {
  // Apply saved theme on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <AppProvider>
            <ChatProvider>
              <SidebarProvider>
                <div className={styles.app}>
                  <Toaster
                    position="top-right"
                    toastOptions={{
                      duration: 3500,
                      style: {
                        background: 'var(--bg-elevated)',
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                        borderRadius: '12px',
                        padding: '12px 16px',
                        fontSize: '14px',
                        fontWeight: '500',
                        boxShadow: 'var(--shadow-lg)',
                      },
                      success: {
                        duration: 3000,
                        iconTheme: {
                          primary: 'var(--success)',
                          secondary: 'var(--bg-elevated)',
                        },
                      },
                      error: {
                        duration: 4500,
                        iconTheme: {
                          primary: 'var(--danger)',
                          secondary: 'var(--bg-elevated)',
                        },
                      },
                    }}
                  />

                  <Suspense
                    fallback={
                      <div className={styles.loadingScreen}>
                        <div className={styles.loadingContent}>
                          <div className="loading-spinner" />
                          <p>Loading ClinicalQA…</p>
                        </div>
                      </div>
                    }
                  >
                    <Routes>
                      {/* Public routes */}
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />

                      {/* Protected routes */}
                      <Route path="/" element={<PrivateRoute />}>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />

                        <Route
                          path="/dashboard"
                          element={
                            <AppLayout>
                              <Dashboard />
                            </AppLayout>
                          }
                        />
                        <Route
                          path="/upload"
                          element={
                            <AppLayout>
                              <Upload />
                            </AppLayout>
                          }
                        />
                        <Route
                          path="/chat"
                          element={
                            <AppLayout>
                              <Chat />
                            </AppLayout>
                          }
                        />
                        <Route
                          path="/history"
                          element={
                            <AppLayout>
                              <History />
                            </AppLayout>
                          }
                        />
                        <Route
                          path="/reports"
                          element={
                            <AppLayout>
                              <Reports />
                            </AppLayout>
                          }
                        />
                        {/* Coming Soon Placeholder for unfinished modules */}
                        <Route
                          path="/coming-soon"
                          element={
                            <AppLayout>
                              <ComingSoon />
                            </AppLayout>
                          }
                        />
                      </Route>

                      {/* Fallback */}
                      <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                  </Suspense>
                </div>
              </SidebarProvider>
            </ChatProvider>
          </AppProvider>
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
