import React, { useState, useEffect } from 'react';
import { newsApi } from '../services/api';

const emptyForm = { title: '', content: '', imageUrl: '' };

export default function News() {
  const [news, setNews] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    newsApi.getAll().then(r => { setNews(r.data); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editing) await newsApi.update(editing, form);
    else await newsApi.create(form);
    setForm(emptyForm);
    setEditing(null);
    load();
  };

  const handleEdit = (item) => {
    setEditing(item.id);
    setForm({ title: item.title, content: item.content || '', imageUrl: item.imageUrl || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this news?')) { await newsApi.delete(id); load(); }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div>
      <h1>📰 News Management</h1>

      {/* Form */}
      <div className="card" style={{ borderLeft: '4px solid #1a237e' }}>
        <h3 style={{ marginBottom: 12 }}>{editing ? '✏️ Edit News' : '➕ Add News'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input placeholder="News title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>Content</label>
            <textarea placeholder="News content" value={form.content} onChange={e => setForm({...form, content: e.target.value})} rows={4} />
          </div>
          <div className="form-group">
            <label>Image URL (optional)</label>
            <input placeholder="https://..." value={form.imageUrl} onChange={e => setForm({...form, imageUrl: e.target.value})} />
          </div>
          <button className="btn-primary">{editing ? 'Update' : 'Add'} News</button>
          {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); }}>Cancel</button>}
        </form>
      </div>

      {/* List */}
      <div className="card">
        <h3 style={{ marginBottom: 12 }}>All News ({news.length})</h3>
        {loading ? <p>Loading...</p> : news.length === 0 ? <p style={{color:'#999'}}>No news added yet</p> : (
          <table>
            <thead><tr><th>Title</th><th>Content</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              {news.map(item => (
                <tr key={item.id}>
                  <td><strong>{item.title}</strong></td>
                  <td style={{maxWidth:300, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{item.content}</td>
                  <td style={{fontSize:12}}>{formatDate(item.createdAt)}</td>
                  <td>
                    <button className="btn-primary" onClick={() => handleEdit(item)}>Edit</button>
                    <button className="btn-danger" onClick={() => handleDelete(item.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
