import React, { useState, useEffect } from 'react';
import { eventsApi } from '../services/api';

const emptyForm = { title: '', description: '', eventDate: '', startTime: '', endTime: '', allDayEvent: false };

export default function Events() {
  const [todayEvents, setTodayEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  const load = () => {
    eventsApi.getAll().then(r => {
      setTodayEvents(r.data.today || []);
      setUpcomingEvents(r.data.upcoming || []);
      setPastEvents(r.data.past || []);
    });
  };
  useEffect(() => { load(); }, []);

  const to12h = (time24) => {
    if (!time24) return '';
    const [h, m] = time24.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    return `${String(hour % 12 || 12).padStart(2,'0')}:${m} ${ampm}`;
  };

  const to24h = (time12) => {
    if (!time12) return '';
    const match = time12.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!match) return '';
    let h = parseInt(match[1]);
    const m = match[2];
    if (match[3].toUpperCase() === 'PM' && h !== 12) h += 12;
    if (match[3].toUpperCase() === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2,'0')}:${m}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      startTime: form.allDayEvent ? null : to12h(form.startTime),
      endTime: form.allDayEvent ? null : to12h(form.endTime),
    };
    if (editing) await eventsApi.update(editing, payload);
    else await eventsApi.create(payload);
    setForm(emptyForm);
    setEditing(null);
    load();
  };

  const handleEdit = (ev) => {
    setEditing(ev.id);
    setForm({
      title: ev.title,
      description: ev.description || '',
      eventDate: ev.eventDate || '',
      startTime: to24h(ev.startTime),
      endTime: to24h(ev.endTime),
      allDayEvent: ev.allDayEvent || false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this event?')) { await eventsApi.delete(id); load(); }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  };

  const daysUntil = (dateStr) => {
    if (!dateStr) return '';
    const diff = Math.ceil((new Date(dateStr) - new Date().setHours(0,0,0,0)) / 86400000);
    if (diff === 0) return '';
    if (diff === 1) return '(Tomorrow)';
    return `(in ${diff} days)`;
  };

  const EventSection = ({ events, title, icon, borderColor, titleColor, type }) => (
    <div className="card" style={{ borderLeft: `4px solid ${borderColor}`, marginBottom: 16 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 14 }}>
        <h3 style={{ color: titleColor }}>{icon} {title}</h3>
        <span className="badge" style={{ background: borderColor + '20', color: borderColor, fontWeight: 600 }}>
          {events.length} event{events.length !== 1 ? 's' : ''}
        </span>
      </div>

      {events.length === 0 ? (
        <p style={{ color: '#999', fontStyle: 'italic' }}>No {title.toLowerCase()} events</p>
      ) : (
        <table>
          <thead>
            <tr><th>Event</th><th>Date</th><th>Time Slot</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {events.map(ev => (
              <tr key={ev.id} style={{ opacity: type === 'past' ? 0.55 : 1 }}>
                <td>
                  <strong>{ev.title}</strong>
                  {ev.description && <div style={{fontSize:12, color:'#666', marginTop:2}}>{ev.description.substring(0, 60)}{ev.description.length > 60 ? '...' : ''}</div>}
                </td>
                <td>
                  <div>{formatDate(ev.eventDate)}</div>
                  {type === 'upcoming' && <div style={{fontSize:11, color:'#2e7d32', fontWeight:500}}>{daysUntil(ev.eventDate)}</div>}
                </td>
                <td>
                  {ev.allDayEvent
                    ? <span className="badge badge-allday">🕐 All Day</span>
                    : <span className="badge badge-timed">⏰ {ev.startTime || '-'} → {ev.endTime || '-'}</span>
                  }
                </td>
                <td>
                  <button className="btn-primary" onClick={() => handleEdit(ev)}>Edit</button>
                  <button className="btn-danger" onClick={() => handleDelete(ev.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  return (
    <div>
      <h1>Events Management</h1>

      {/* Add/Edit Form */}
      <div className="card" style={{ borderLeft: '4px solid #1a237e' }}>
        <h3 style={{ marginBottom: 12, color: '#1a237e' }}>{editing ? '✏️ Edit Event' : '➕ Add New Event'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Event Title</label>
            <input placeholder="Enter event title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea placeholder="Event description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={3} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label>Event Date</label>
              <input type="date" value={form.eventDate} onChange={e => setForm({...form, eventDate: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Start Time</label>
              <input type="time" value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} disabled={form.allDayEvent} style={{ opacity: form.allDayEvent ? 0.4 : 1 }} />
            </div>
            <div className="form-group">
              <label>End Time</label>
              <input type="time" value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} disabled={form.allDayEvent} style={{ opacity: form.allDayEvent ? 0.4 : 1 }} />
            </div>
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input type="checkbox" id="allDay" checked={form.allDayEvent}
              onChange={e => setForm({...form, allDayEvent: e.target.checked, startTime: '', endTime: ''})}
              style={{ width: 'auto' }} />
            <label htmlFor="allDay" style={{ margin: 0 }}>All Day Event (no specific time slot)</label>
          </div>
          <button className="btn-primary">{editing ? 'Update' : 'Add'} Event</button>
          {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); }}>Cancel</button>}
        </form>
      </div>

      {/* Today's Events */}
      <EventSection events={todayEvents} title="Today" icon="🔴" borderColor="#e65100" titleColor="#e65100" type="today" />

      {/* Upcoming / Future Events */}
      <EventSection events={upcomingEvents} title="Upcoming" icon="📅" borderColor="#2e7d32" titleColor="#2e7d32" type="upcoming" />

      {/* Past Events */}
      <EventSection events={pastEvents} title="Past" icon="📋" borderColor="#9e9e9e" titleColor="#757575" type="past" />
    </div>
  );
}
