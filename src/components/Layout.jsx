import React from 'react';
import { NavLink } from 'react-router-dom';

export default function Layout({ children, onLogout }) {
  return (
    <div className="layout">
      <nav className="sidebar">
        <h2>🙏 Chehar Temple</h2>
        <NavLink to="/">📊 Dashboard</NavLink>
        <NavLink to="/events">📅 Events</NavLink>
        <NavLink to="/news">📰 News</NavLink>
        <NavLink to="/gallery">🖼️ Gallery</NavLink>
        <NavLink to="/timings">🕐 Temple Timings</NavLink>
        <NavLink to="/config">⚙️ Configuration</NavLink>
        <NavLink to="/users">👥 Users</NavLink>
        <NavLink to="/sponsors">🎯 Sponsors</NavLink>
        <NavLink to="/audit">📋 Audit Trail</NavLink>
        <a href="#" onClick={onLogout} style={{marginTop:'auto', borderTop:'1px solid #283593', paddingTop:'12px'}}>🚪 Logout</a>
      </nav>
      <main className="content">{children}</main>
    </div>
  );
}
