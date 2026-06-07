import React, { useState, useEffect, useCallback, useRef } from 'react';
import { sponsorsApi } from '../services/api';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api';

const STATUS_COLORS = {
  ACTIVE:    { bg: '#e8f5e9', color: '#2e7d32', label: '🟢 Active' },
  UPCOMING:  { bg: '#e3f2fd', color: '#1565c0', label: '🔵 Upcoming' },
  EXPIRED:   { bg: '#fce4ec', color: '#b71c1c', label: '🔴 Expired' },
  INACTIVE:  { bg: '#f5f5f5', color: '#616161', label: '⚫ Inactive' },
  CANCELLED: { bg: '#fff3e0', color: '#e65100', label: '🟠 Cancelled' },
};

const TABS = ['ALL', 'UPCOMING', 'ACTIVE', 'EXPIRED', 'INACTIVE', 'CANCELLED'];

const EMPTY_FORM = {
  title: '', description: '', mediaType: 'IMAGE', redirectUrl: '',
  displayStartDateTime: '', displayEndDateTime: '',
  priorityOrder: 0, displaySequence: 0, sponsorStatus: 'UPCOMING', remarks: '',
};

export default function Sponsors() {
  const [tab, setTab] = useState('ALL');
  const [sponsors, setSponsors] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 0, totalPages: 0, totalElements: 0 });
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [mediaFile, setMediaFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [thumbPreview, setThumbPreview] = useState(null);
  const [preview, setPreview] = useState(null);
  const [formError, setFormError] = useState('');
  const mediaInputRef = useRef();
  const thumbInputRef = useRef();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (search.trim()) {
        res = await sponsorsApi.search({ title: search, page, size: 10 });
      } else if (tab === 'ALL') {
        res = await sponsorsApi.list(page);
      } else {
        res = await sponsorsApi.getByStatus(tab, page);
      }
      const d = res.data.data;
      setSponsors(d.sponsors || []);
      setPagination({ currentPage: d.currentPage, totalPages: d.totalPages, totalElements: d.totalElements });
    } catch { setSponsors([]); }
    setLoading(false);
  }, [tab, page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(0); }, [tab, search]);

  const handleMediaChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const handleThumbChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setThumbnailFile(file);
    setThumbPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!editing && !mediaFile) {
      setFormError('Please select a media file to upload');
      return;
    }
    if (new Date(form.displayEndDateTime) <= new Date(form.displayStartDateTime)) {
      setFormError('End date/time must be after start date/time');
      return;
    }

    try {
      const dataPayload = {
        ...form,
        priorityOrder: parseInt(form.priorityOrder) || 0,
        displaySequence: parseInt(form.displaySequence) || 0,
        displayStartDateTime: form.displayStartDateTime ? form.displayStartDateTime + ':00' : null,
        displayEndDateTime: form.displayEndDateTime ? form.displayEndDateTime + ':00' : null,
      };

      const formData = new FormData();
      formData.append('data', JSON.stringify(dataPayload));
      if (mediaFile) formData.append('media', mediaFile);
      if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

      if (editing) await sponsorsApi.update(editing, formData);
      else await sponsorsApi.create(formData);

      resetForm();
      load();
    } catch (err) {
      setFormError(err.response?.data?.message || 'An error occurred. Please try again.');
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setMediaFile(null);
    setThumbnailFile(null);
    setMediaPreview(null);
    setThumbPreview(null);
    setFormError('');
    if (mediaInputRef.current) mediaInputRef.current.value = '';
    if (thumbInputRef.current) thumbInputRef.current.value = '';
  };

  const handleEdit = async (id) => {
    const res = await sponsorsApi.getById(id);
    const s = res.data.data;
    setEditing(id);
    setForm({
      title: s.title || '',
      description: s.description || '',
      mediaType: s.mediaType || 'IMAGE',
      redirectUrl: s.redirectUrl || '',
      displayStartDateTime: s.displayStartDateTime?.slice(0, 16) || '',
      displayEndDateTime: s.displayEndDateTime?.slice(0, 16) || '',
      priorityOrder: s.priorityOrder || 0,
      displaySequence: s.displaySequence || 0,
      sponsorStatus: s.sponsorStatus || 'UPCOMING',
      remarks: s.remarks || '',
    });
    // Show existing media as preview
    setMediaPreview(s.mediaUrl ? API_BASE.replace('/api', '') + s.mediaUrl : null);
    setThumbPreview(s.thumbnailUrl ? API_BASE.replace('/api', '') + s.thumbnailUrl : null);
    setMediaFile(null);
    setThumbnailFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this sponsor? This cannot be undone.')) return;
    await sponsorsApi.delete(id);
    load();
  };

  const handleStatusChange = async (id, status) => {
    await sponsorsApi.updateStatus(id, status);
    load();
  };

  const handlePreview = async (id) => {
    const res = await sponsorsApi.preview(id);
    setPreview(res.data.data);
  };

  const fmtDt = (dt) => dt ? new Date(dt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
  const fullUrl = (url) => url ? API_BASE.replace('/api', '') + url : null;

  return (
    <div>
      <h1>🎯 Sponsor Management</h1>

      {/* Add / Edit Form */}
      <div className="card" style={{ borderLeft: '4px solid #6a1b9a', marginBottom: 20 }}>
        <h3 style={{ color: '#6a1b9a', marginBottom: 14 }}>{editing ? '✏️ Edit Sponsor' : '➕ Add New Sponsor'}</h3>
        {formError && (
          <div style={{ background: '#ffebee', color: '#c62828', padding: '8px 12px', borderRadius: 6, marginBottom: 12, fontSize: 13 }}>
            {formError}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="Sponsor title" />
            </div>
            <div className="form-group">
              <label>Media Type *</label>
              <select value={form.mediaType} onChange={e => setForm({ ...form, mediaType: e.target.value })}>
                <option value="IMAGE">🖼️ Image</option>
                <option value="VIDEO">🎬 Video</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
          </div>

          {/* File Uploads */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Media File {!editing && '*'} {editing && <span style={{ color: '#888', fontSize: 11 }}>(leave empty to keep current)</span>}</label>
              <input ref={mediaInputRef} type="file"
                accept={form.mediaType === 'VIDEO' ? 'video/mp4,video/webm,video/ogg' : 'image/jpeg,image/png,image/webp,image/gif'}
                onChange={handleMediaChange}
                required={!editing} />
              {mediaPreview && (
                <div style={{ marginTop: 8 }}>
                  {form.mediaType === 'IMAGE'
                    ? <img src={mediaPreview} alt="preview" style={{ height: 80, borderRadius: 6, objectFit: 'cover' }} />
                    : <video src={mediaPreview} style={{ height: 80, borderRadius: 6 }} controls />
                  }
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Thumbnail (optional) {editing && <span style={{ color: '#888', fontSize: 11 }}>(leave empty to keep current)</span>}</label>
              <input ref={thumbInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleThumbChange} />
              {thumbPreview && (
                <img src={thumbPreview} alt="thumb" style={{ marginTop: 8, height: 60, borderRadius: 6, objectFit: 'cover' }} />
              )}
            </div>
          </div>

          <div className="form-group">
            <label>Redirect URL (optional)</label>
            <input value={form.redirectUrl} onChange={e => setForm({ ...form, redirectUrl: e.target.value })} placeholder="https://sponsor-website.com" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Start Date/Time *</label>
              <input type="datetime-local" value={form.displayStartDateTime} onChange={e => setForm({ ...form, displayStartDateTime: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>End Date/Time *</label>
              <input type="datetime-local" value={form.displayEndDateTime} onChange={e => setForm({ ...form, displayEndDateTime: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Priority Order</label>
              <input type="number" value={form.priorityOrder} onChange={e => setForm({ ...form, priorityOrder: e.target.value })} min={0} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.sponsorStatus} onChange={e => setForm({ ...form, sponsorStatus: e.target.value })}>
                {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Remarks</label>
            <input value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} placeholder="Optional remarks" />
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-primary" type="submit">{editing ? 'Update Sponsor' : 'Create Sponsor'}</button>
            {editing && <button type="button" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </div>

      {/* Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{ padding: '6px 14px', borderRadius: 20, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12,
                background: tab === t ? '#6a1b9a' : '#f3e5f5', color: tab === t ? '#fff' : '#6a1b9a' }}>
              {t}
            </button>
          ))}
        </div>
        <input placeholder="🔍 Search by title..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #ddd', width: 220, fontSize: 13 }} />
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>Loading sponsors...</div>
        ) : sponsors.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>No sponsors found</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Preview</th><th>Title</th><th>Type</th><th>Status</th>
                <th>Start</th><th>End</th><th>Priority</th><th>Clicks</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sponsors.map(s => {
                const sc = STATUS_COLORS[s.sponsorStatus] || STATUS_COLORS.INACTIVE;
                return (
                  <tr key={s.id}>
                    <td>
                      {s.mediaType === 'IMAGE' && s.mediaUrl ? (
                        <img src={fullUrl(s.mediaUrl)} alt="preview"
                          style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4, background: '#eee' }}
                          onError={e => { e.target.style.display = 'none'; }} />
                      ) : (
                        <span style={{ fontSize: 24 }}>🎬</span>
                      )}
                    </td>
                    <td>
                      <strong style={{ fontSize: 13 }}>{s.title}</strong>
                      {s.description && <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{s.description.substring(0, 50)}{s.description.length > 50 ? '...' : ''}</div>}
                    </td>
                    <td><span className="badge">{s.mediaType === 'IMAGE' ? '🖼️ Image' : '🎬 Video'}</span></td>
                    <td><span className="badge" style={{ background: sc.bg, color: sc.color }}>{sc.label}</span></td>
                    <td style={{ fontSize: 12 }}>{fmtDt(s.displayStartDateTime)}</td>
                    <td style={{ fontSize: 12 }}>{fmtDt(s.displayEndDateTime)}</td>
                    <td style={{ textAlign: 'center' }}>{s.priorityOrder}</td>
                    <td style={{ textAlign: 'center' }}>{s.clickCount || 0}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <button className="btn-primary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => handlePreview(s.id)}>👁 View</button>
                        <button className="btn-primary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => handleEdit(s.id)}>✏️ Edit</button>
                        <select style={{ fontSize: 11, padding: '3px 6px', borderRadius: 4, border: '1px solid #ddd' }}
                          value={s.sponsorStatus} onChange={e => handleStatusChange(s.id, e.target.value)}>
                          {Object.keys(STATUS_COLORS).map(st => <option key={st} value={st}>{st}</option>)}
                        </select>
                        <button className="btn-danger" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => handleDelete(s.id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="btn-primary" style={{ fontSize: 12 }}>← Prev</button>
          <span style={{ fontSize: 13, color: '#555' }}>Page {page + 1} of {pagination.totalPages} ({pagination.totalElements} total)</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= pagination.totalPages - 1} className="btn-primary" style={{ fontSize: 12 }}>Next →</button>
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setPreview(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, maxWidth: 520, width: '90%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, color: '#6a1b9a' }}>{preview.title}</h3>
              <button onClick={() => setPreview(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            {preview.mediaType === 'IMAGE' ? (
              <img src={fullUrl(preview.mediaUrl)} alt={preview.title}
                style={{ width: '100%', borderRadius: 8, maxHeight: 280, objectFit: 'contain', background: '#f5f5f5' }} />
            ) : (
              <video src={fullUrl(preview.mediaUrl)} controls style={{ width: '100%', borderRadius: 8, maxHeight: 280 }} />
            )}
            {preview.description && <p style={{ marginTop: 12, color: '#555', fontSize: 14 }}>{preview.description}</p>}
            {preview.redirectUrl && (
              <a href={preview.redirectUrl} target="_blank" rel="noreferrer"
                style={{ display: 'inline-block', marginTop: 10, background: '#6a1b9a', color: '#fff', padding: '8px 18px', borderRadius: 20, fontSize: 13, textDecoration: 'none' }}>
                🔗 Visit Sponsor
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
