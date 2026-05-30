import React, { useState, useEffect } from 'react';
import { configApi } from '../services/api';

const configGroups = [
  {
    key: 'google',
    title: '🔐 Google OAuth',
    color: '#4285F4',
    bg: '#e8f0fe',
    fields: [
      { key: 'GOOGLE_CLIENT_ID', label: 'Web Client ID', placeholder: 'xxxxx.apps.googleusercontent.com', help: 'Google OAuth Web Client ID from Google Cloud Console' },
      { key: 'GOOGLE_CLIENT_SECRET', label: 'Client Secret', placeholder: 'GOCSPX-xxxxx', help: 'Google OAuth Client Secret' },
      { key: 'GOOGLE_ANDROID_CLIENT_ID', label: 'Android Client ID', placeholder: 'xxxxx.apps.googleusercontent.com', help: 'Google OAuth Android Client ID for mobile app' },
    ]
  },
  {
    key: 'facebook',
    title: '📘 Facebook',
    color: '#1877F2',
    bg: '#e3f2fd',
    fields: [
      { key: 'FB_APP_ID', label: 'App ID', placeholder: '1234567890', help: 'Facebook App ID from developers.facebook.com' },
      { key: 'FB_APP_SECRET', label: 'App Secret', placeholder: 'abc123...', help: 'Facebook App Secret' },
      { key: 'FB_ACCESS_TOKEN', label: 'Page Access Token', placeholder: 'EAAxxxxxxx...', help: 'Long-lived Page Access Token. Required for loading videos/photos.' },
      { key: 'FB_PAGE_ID', label: 'Page ID', placeholder: '1135734172953738', help: 'Facebook Page numeric ID' },
    ]
  },
  {
    key: 'instagram',
    title: '📷 Instagram',
    color: '#E1306C',
    bg: '#fce4ec',
    fields: [
      { key: 'IG_ACCESS_TOKEN', label: 'Access Token', placeholder: 'EAAxxxxxxx...', help: 'Instagram Graph API access token (same as FB page token for business accounts)' },
      { key: 'IG_USER_ID', label: 'User ID', placeholder: '17841431063532990', help: 'Instagram Business Account User ID' },
    ]
  },
  {
    key: 'social',
    title: '🔗 Social Media Links',
    color: '#2e7d32',
    bg: '#e8f5e9',
    fields: [
      { key: 'FACEBOOK_URL', label: 'Facebook Page URL', placeholder: 'https://www.facebook.com/YourPage', help: 'Shown in app "Follow Us" section' },
      { key: 'INSTAGRAM_URL', label: 'Instagram URL', placeholder: 'https://instagram.com/yourpage', help: 'Instagram profile link' },
      { key: 'YOUTUBE_URL', label: 'YouTube URL', placeholder: 'https://youtube.com/@yourchannel', help: 'YouTube channel link' },
    ]
  },
  {
    key: 'streaming',
    title: '📺 Live Stream',
    color: '#e65100',
    bg: '#fff3e0',
    fields: [
      { key: 'LIVE_STREAM_URL', label: 'Live Stream Video URL', placeholder: 'https://video.xx.fbcdn.net/...mp4', help: 'Direct MP4 URL for live darshan. Leave empty to auto-fetch latest FB video.' },
    ]
  },
  {
    key: 'contact',
    title: '📞 Contact Information',
    color: '#6A1B9A',
    bg: '#f3e5f5',
    fields: [
      { key: 'CONTACT_EMAIL', label: 'Email', placeholder: 'info@chehartemple.com', help: 'Temple contact email shown in app' },
      { key: 'CONTACT_PHONE', label: 'Phone', placeholder: '+91-XXXXX-XXXXX', help: 'Temple contact phone number' },
      { key: 'TEMPLE_ADDRESS', label: 'Address', placeholder: 'Chehar Temple, Gujarat, India', help: 'Temple full address' },
    ]
  }
];

const allKnownKeys = configGroups.flatMap(g => g.fields.map(f => f.key));

export default function Config() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(null); // { key, label, currentValue, newValue }
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ configKey: '', configValue: '' });

  const load = () => {
    setLoading(true);
    configApi.getAll().then(r => { setConfigs(r.data); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const getValue = (key) => configs.find(c => c.configKey === key)?.configValue || '';

  const openEdit = (key, label) => {
    setEditModal({ key, label, currentValue: getValue(key), newValue: getValue(key) });
  };

  const confirmSave = async () => {
    if (!editModal) return;
    setSaving(true);
    await configApi.upsert({ configKey: editModal.key, configValue: editModal.newValue });
    setSaving(false);
    setEditModal(null);
    load();
  };

  const handleAddCustom = async () => {
    if (!form.configKey) return;
    setEditModal({ key: form.configKey, label: form.configKey, currentValue: '', newValue: form.configValue, isNew: true });
  };

  const confirmAddCustom = async () => {
    if (!editModal) return;
    setSaving(true);
    await configApi.upsert({ configKey: editModal.key, configValue: editModal.newValue });
    setSaving(false);
    setEditModal(null);
    setForm({ configKey: '', configValue: '' });
    load();
  };

  if (loading) return <div><h1>⚙️ Configuration</h1><p>Loading...</p></div>;

  const otherConfigs = configs.filter(c => !allKnownKeys.includes(c.configKey));

  return (
    <div>
      <h1>⚙️ Configuration</h1>

      {configGroups.map(group => (
        <div key={group.key} className="card" style={{ borderLeft: `4px solid ${group.color}`, background: group.bg, marginBottom: 16 }}>
          <h3 style={{ color: group.color, marginBottom: 12 }}>{group.title}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {group.fields.map(field => (
              <div key={field.key}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: '#333' }}>{field.label}</label>
                  <span style={{ fontSize: 10, color: '#999' }}>({field.key})</span>
                </div>
                {field.help && <p style={{ fontSize: 11, color: '#666', margin: '0 0 4px 0' }}>{field.help}</p>}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    value={getValue(field.key) || ''}
                    disabled
                    placeholder={field.placeholder}
                    style={{ flex: 1, padding: '8px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, background: '#f5f5f5', color: '#555' }}
                  />
                  <button
                    className="btn-primary"
                    style={{ fontSize: 11, padding: '6px 12px', whiteSpace: 'nowrap' }}
                    onClick={() => openEdit(field.key, field.label)}
                  >✏️ Edit</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Other configs */}
      {otherConfigs.length > 0 && (
        <div className="card" style={{ borderLeft: '4px solid #666' }}>
          <h3 style={{ marginBottom: 12 }}>🔧 Other Configurations</h3>
          {otherConfigs.map(c => (
            <div key={c.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
              <strong style={{ minWidth: 180, fontSize: 12, color: '#333' }}>{c.configKey}</strong>
              <input
                value={c.configValue || ''}
                disabled
                style={{ flex: 1, padding: '6px 8px', border: '1px solid #ccc', borderRadius: 4, fontSize: 12, background: '#f5f5f5', color: '#555' }}
              />
              <button
                className="btn-primary"
                style={{ fontSize: 11, padding: '5px 10px' }}
                onClick={() => openEdit(c.configKey, c.configKey)}
              >✏️</button>
            </div>
          ))}
        </div>
      )}

      {/* Add Custom */}
      <div className="card" style={{ borderLeft: '4px solid #1a237e' }}>
        <h3 style={{ marginBottom: 12 }}>➕ Add Custom Config</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 8 }}>
          <input placeholder="CONFIG_KEY" value={form.configKey} onChange={e => setForm({ ...form, configKey: e.target.value })} style={{ padding: '8px 10px', border: '1px solid #ccc', borderRadius: 4 }} />
          <input placeholder="Value" value={form.configValue} onChange={e => setForm({ ...form, configValue: e.target.value })} style={{ padding: '8px 10px', border: '1px solid #ccc', borderRadius: 4 }} />
          <button className="btn-primary" onClick={handleAddCustom}>Save</button>
        </div>
      </div>

      {/* Edit Confirmation Modal */}
      {editModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setEditModal(null)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '90%', maxWidth: 500, boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 4px 0', color: '#1a237e' }}>✏️ Edit Configuration</h3>
            <p style={{ fontSize: 12, color: '#666', margin: '0 0 16px 0' }}>
              <strong>{editModal.label}</strong> ({editModal.key})
            </p>

            {!editModal.isNew && (
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 11, color: '#888', display: 'block', marginBottom: 4 }}>Current Value:</label>
                <div style={{ padding: '8px 10px', background: '#f5f5f5', borderRadius: 4, fontSize: 12, color: '#555', wordBreak: 'break-all', maxHeight: 60, overflow: 'auto' }}>
                  {editModal.currentValue || <span style={{ color: '#ccc' }}>Empty</span>}
                </div>
              </div>
            )}

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: '#333', display: 'block', marginBottom: 4, fontWeight: 600 }}>New Value:</label>
              <textarea
                value={editModal.newValue}
                onChange={e => setEditModal({ ...editModal, newValue: e.target.value })}
                rows={3}
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #ccc', borderRadius: 4, fontSize: 13, resize: 'vertical' }}
                autoFocus
              />
            </div>

            <div style={{ background: '#fff3e0', border: '1px solid #ffcc02', borderRadius: 6, padding: '8px 12px', marginBottom: 16 }}>
              <p style={{ fontSize: 11, color: '#e65100', margin: 0 }}>
                ⚠️ This is a sensitive configuration. Are you sure you want to update this value?
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setEditModal(null)}
                style={{ padding: '8px 16px', border: '1px solid #ccc', borderRadius: 4, background: '#fff', cursor: 'pointer', fontSize: 13 }}
              >Cancel</button>
              <button
                className="btn-primary"
                onClick={editModal.isNew ? confirmAddCustom : confirmSave}
                disabled={saving || (!editModal.isNew && editModal.newValue === editModal.currentValue)}
                style={{ padding: '8px 16px', fontSize: 13 }}
              >
                {saving ? '⏳ Saving...' : '✅ Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
