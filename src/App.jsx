import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import News from './pages/News';
import Gallery from './pages/Gallery';
import Timings from './pages/Timings';
import Config from './pages/Config';
import Users from './pages/Users';
import Sponsors from './pages/Sponsors';
import AuditLogs from './pages/AuditLogs';
import Layout from './components/Layout';
import { setLogoutCallback, clearTokens, hasValidSession, authApi, getSessionToken } from './services/api';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(hasValidSession());

  useEffect(() => {
    setLogoutCallback(() => {
      setIsLoggedIn(false);
    });
  }, []);

  const handleLogin = () => setIsLoggedIn(true);

  const handleLogout = async () => {
    try {
      const sessionToken = getSessionToken();
      if (sessionToken) await authApi.logout(sessionToken);
    } catch (e) { /* ignore */ }
    clearTokens();
    setIsLoggedIn(false);
  };

  if (!isLoggedIn) return <BrowserRouter><Login onLogin={handleLogin} /></BrowserRouter>;

  return (
    <BrowserRouter>
      <Layout onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/events" element={<Events />} />
          <Route path="/news" element={<News />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/timings" element={<Timings />} />
          <Route path="/config" element={<Config />} />
          <Route path="/users" element={<Users />} />
          <Route path="/sponsors" element={<Sponsors />} />
          <Route path="/audit" element={<AuditLogs />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
