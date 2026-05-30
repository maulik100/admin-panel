import React, { useState, useEffect } from 'react';
import { eventsApi, usersApi, newsApi, galleryApi } from '../services/api';

export default function Dashboard() {
  const [todayEvents, setTodayEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
  const [userCount, setUserCount] = useState(0);
  const [newsCount, setNewsCount] = useState(0);
  const [galleryCount, setGalleryCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      eventsApi.getAll(),
      usersApi.getAll(),
      newsApi.getAll(),
      galleryApi.getAll()
    ]).then(([e, u, n, g]) => {
      setTodayEvents(e.data.today || []);
      setUpcomingEvents(e.data.upcoming || []);
      setPastEvents(e.data.past || []);
      setUserCount(u.data.totalElements || 0);
      setNewsCount(n.data.length);
      setGalleryCount(g.data.totalElements || 0);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const totalEvents = todayEvents.length + upcomingEvents.length + pastEvents.length;

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
  };

  if (loading) return <div><h1>Dashboard</h1><p>Loading...</p></div>;

  return (
    <div>
      <h1>Dashboard</h1>

      {/* Stats Cards */}
      <div className="stats">
        <div className="stat-card">
          <h3>{totalEvents}</h3>
          <p>Total Events</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid #e65100' }}>
          <h3 style={{ color: '#e65100' }}>{todayEvents.length}</h3>
          <p>Today's Events</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid #2e7d32' }}>
          <h3 style={{ color: '#2e7d32' }}>{upcomingEvents.length}</h3>
          <p>Upcoming Events</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid #1565c0' }}>
          <h3 style={{ color: '#1565c0' }}>{newsCount}</h3>
          <p>News Articles</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid #6a1b9a' }}>
          <h3 style={{ color: '#6a1b9a' }}>{galleryCount}</h3>
          <p>Gallery Items</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid #1a237e' }}>
          <h3>{userCount}</h3>
          <p>Registered Users</p>
        </div>
      </div>

      {/* Today's Events Section */}
      <div className="card" style={{ borderLeft: '4px solid #e65100' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ color: '#e65100' }}>🔴 Today's Events</h3>
          <span className="badge" style={{ background: '#fff3e0', color: '#e65100', fontWeight: 600 }}>
            {todayEvents.length} event{todayEvents.length !== 1 ? 's' : ''}
          </span>
        </div>

        {todayEvents.length === 0 ? (
          <p style={{ color: '#999', fontStyle: 'italic' }}>No events scheduled for today</p>
        ) : (
          <table>
            <thead><tr><th>Event</th><th>Time Slot</th><th>Description</th></tr></thead>
            <tbody>
              {todayEvents.map(ev => (
                <tr key={ev.id}>
                  <td><strong>{ev.title}</strong></td>
                  <td>
                    {ev.allDayEvent
                      ? <span className="badge badge-allday">🕐 All Day</span>
                      : <span className="badge badge-timed">⏰ {ev.startTime || '-'} → {ev.endTime || '-'}</span>
                    }
                  </td>
                  <td style={{ color: '#666', fontSize: 13 }}>{ev.description ? ev.description.substring(0, 80) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Upcoming Events Preview */}
      <div className="card" style={{ borderLeft: '4px solid #2e7d32' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ color: '#2e7d32' }}>📅 Upcoming Events</h3>
          <span className="badge" style={{ background: '#e8f5e9', color: '#2e7d32', fontWeight: 600 }}>
            {upcomingEvents.length} event{upcomingEvents.length !== 1 ? 's' : ''}
          </span>
        </div>

        {upcomingEvents.length === 0 ? (
          <p style={{ color: '#999', fontStyle: 'italic' }}>No upcoming events</p>
        ) : (
          <table>
            <thead><tr><th>Event</th><th>Date</th><th>Time Slot</th></tr></thead>
            <tbody>
              {upcomingEvents.slice(0, 5).map(ev => (
                <tr key={ev.id}>
                  <td><strong>{ev.title}</strong></td>
                  <td>{formatDate(ev.eventDate)}</td>
                  <td>
                    {ev.allDayEvent
                      ? <span className="badge badge-allday">🕐 All Day</span>
                      : <span className="badge badge-timed">⏰ {ev.startTime || '-'} → {ev.endTime || '-'}</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {upcomingEvents.length > 5 && (
          <p style={{ marginTop: 10, fontSize: 13, color: '#2e7d32' }}>+ {upcomingEvents.length - 5} more → Go to Events page</p>
        )}
      </div>
    </div>
  );
}
