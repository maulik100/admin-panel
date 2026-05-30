import React, { useState, useEffect } from 'react';
import { timingsApi } from '../services/api';

const emptyForm = { day: 'MONDAY', openTime: '', closeTime: '', morningAartiTime: '', eveningAartiTime: '', specialNote: '' };

// Convert "07:00 AM" or "09:00 PM" to "07:00" or "21:00" for input[type=time]
function to24h(timeStr) {
  if (!timeStr) return '';
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return timeStr.includes(':') ? timeStr : '';
  let [, h, m, period] = match;
  h = parseInt(h);
  if (period.toUpperCase() === 'PM' && h !== 12) h += 12;
  if (period.toUpperCase() === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m}`;
}

// Convert "07:00" or "21:00" to "07:00 AM" or "09:00 PM"
function to12h(time24) {
  if (!time24) return '';
  const [hStr, m] = time24.split(':');
  let h = parseInt(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${String(h).padStart(2, '0')}:${m} ${period}`;
}

export default function Timings() {
  const [timings, setTimings] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  const load = () => timingsApi.getAll().then(r => setTimings(r.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      openTime: to12h(form.openTime),
      closeTime: to12h(form.closeTime),
      morningAartiTime: to12h(form.morningAartiTime),
      eveningAartiTime: to12h(form.eveningAartiTime),
    };
    if (editing) await timingsApi.update(editing, payload);
    else await timingsApi.create(payload);
    setForm(emptyForm);
    setEditing(null);
    load();
  };

  const startEdit = (t) => {
    setEditing(t.id);
    setForm({
      day: t.day,
      openTime: to24h(t.openTime),
      closeTime: to24h(t.closeTime),
      morningAartiTime: to24h(t.morningAartiTime),
      eveningAartiTime: to24h(t.eveningAartiTime),
      specialNote: t.specialNote || '',
    });
  };

  const handleDelete = async (id) => {
    if (confirm('Delete?')) { await timingsApi.delete(id); load(); }
  };

  const days = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'];

  return (
    <div>
      <h1>Temple Timings</h1>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Day</label>
            <select value={form.day} onChange={e => setForm({...form, day: e.target.value})}>
              {days.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px'}}>
            <div className="form-group">
              <label>Open Time</label>
              <input type="time" value={form.openTime} onChange={e => setForm({...form, openTime: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Close Time</label>
              <input type="time" value={form.closeTime} onChange={e => setForm({...form, closeTime: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Morning Aarti Time</label>
              <input type="time" value={form.morningAartiTime} onChange={e => setForm({...form, morningAartiTime: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Evening Aarti Time</label>
              <input type="time" value={form.eveningAartiTime} onChange={e => setForm({...form, eveningAartiTime: e.target.value})} />
            </div>
          </div>
          <div className="form-group">
            <label>Special Note</label>
            <input placeholder="Optional note" value={form.specialNote} onChange={e => setForm({...form, specialNote: e.target.value})} />
          </div>
          <button className="btn-primary">{editing ? 'Update' : 'Add'}</button>
          {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); }} style={{marginLeft:8}}>Cancel</button>}
        </form>
      </div>
      <div className="card">
        <table>
          <thead>
            <tr><th>Day</th><th>Open</th><th>Close</th><th>Morning Aarti</th><th>Evening Aarti</th><th>Note</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {timings.map(t => (
              <tr key={t.id}>
                <td>{t.day}</td>
                <td>{t.openTime}</td>
                <td>{t.closeTime}</td>
                <td>{t.morningAartiTime || '-'}</td>
                <td>{t.eveningAartiTime || '-'}</td>
                <td>{t.specialNote || '-'}</td>
                <td>
                  <button className="btn-primary" onClick={() => startEdit(t)}>Edit</button>
                  <button className="btn-danger" onClick={() => handleDelete(t.id)} style={{marginLeft:4}}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
