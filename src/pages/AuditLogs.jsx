import React, { useState, useEffect, useCallback } from 'react';
import { auditApi, sessionsApi } from '../services/api';

const PERIOD_OPTIONS = [
  { label: 'Today', days: 1 },
  { label: '7 Days', days: 7 },
  { label: '30 Days', days: 30 },
  { label: '1 Year', days: 365 },
  { label: 'All Time', days: 0 },
];

const SIZE_OPTIONS = [10, 25, 50, 100];

export default function AuditLogs() {
  const [tab, setTab] = useState('overview');
  const [period, setPeriod] = useState(7);
  const [stats, setStats] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showActivePopup, setShowActivePopup] = useState(false);
  const [searchLogs, setSearchLogs] = useState('');
  const [searchSessions, setSearchSessions] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tab === 'overview') loadStats();
    else if (tab === 'logs') loadAudit();
    else if (tab === 'sessions') loadSessions();
  }, [tab, period, page, size]);

  const loadStats = async () => { setLoading(true); try { const { data } = await auditApi.getStats(period); setStats(data); } catch (e) {} setLoading(false); };
  const loadAudit = async () => { setLoading(true); try { const { data } = await auditApi.getAll(page, size, period); setAuditLogs(data.content || []); setTotalPages(data.totalPages || 0); setTotalElements(data.totalElements || 0); } catch (e) {} setLoading(false); };
  const loadSessions = async () => { setLoading(true); try { const { data } = await sessionsApi.getAll(page, size, period); setSessions(data.content || []); setTotalPages(data.totalPages || 0); setTotalElements(data.totalElements || 0); } catch (e) {} setLoading(false); };
  const switchTab = (t) => { setTab(t); setPage(0); setSelectedItem(null); };
  const handleSizeChange = (newSize) => { setSize(newSize); setPage(0); };

  // Client-side search filter
  const filteredLogs = searchLogs.trim() ? auditLogs.filter(l => l.email?.toLowerCase().includes(searchLogs.toLowerCase()) || l.action?.toLowerCase().includes(searchLogs.toLowerCase()) || l.description?.toLowerCase().includes(searchLogs.toLowerCase())) : auditLogs;
  const filteredSessions = searchSessions.trim() ? sessions.filter(s => s.email?.toLowerCase().includes(searchSessions.toLowerCase()) || s.deviceModel?.toLowerCase().includes(searchSessions.toLowerCase()) || s.loginSource?.toLowerCase().includes(searchSessions.toLowerCase())) : sessions;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ margin: 0 }}>{'\u{1F4CB}'} Audit Trail</h1>
        <PeriodFilter period={period} onChange={(d) => { setPeriod(d); setPage(0); }} />
      </div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '2px solid #e0e0e0' }}>
        {[{ key: 'overview', label: '\u{1F4CA} Overview' }, { key: 'logs', label: '\u{1F4DD} Action Logs' }, { key: 'sessions', label: '\u{1F510} Sessions' }].map(t => (
          <button key={t.key} onClick={() => switchTab(t.key)} style={{ padding: '10px 20px', border: 'none', cursor: 'pointer', borderRadius: '6px 6px 0 0', background: tab === t.key ? '#1a237e' : '#f5f5f5', color: tab === t.key ? 'white' : '#666', fontWeight: tab === t.key ? 600 : 400 }}>{t.label}</button>
        ))}
      </div>
      {loading && <div className="card" style={{ textAlign: 'center', padding: 40 }}>Loading...</div>}
      {!loading && tab === 'overview' && stats && <OverviewTab stats={stats} period={period} onActiveClick={() => setShowActivePopup(true)} />}
      {!loading && tab === 'logs' && <LogsTab logs={filteredLogs} page={page} setPage={setPage} size={size} handleSizeChange={handleSizeChange} totalPages={totalPages} totalElements={totalElements} setSelectedItem={setSelectedItem} search={searchLogs} setSearch={setSearchLogs} />}
      {!loading && tab === 'sessions' && <SessionsTab sessions={filteredSessions} page={page} setPage={setPage} size={size} handleSizeChange={handleSizeChange} totalPages={totalPages} totalElements={totalElements} setSelectedItem={setSelectedItem} search={searchSessions} setSearch={setSearchSessions} />}
      {selectedItem && <DetailModal item={selectedItem} type={tab} onClose={() => setSelectedItem(null)} />}
      {showActivePopup && stats && <ActiveUsersPopup sessions={stats.activeSessionsList || []} onClose={() => setShowActivePopup(false)} />}
    </div>
  );
}

function PeriodFilter({ period, onChange }) {
  return (<div style={{ display: 'flex', gap: 6 }}>{PERIOD_OPTIONS.map(opt => (<button key={opt.days} onClick={() => onChange(opt.days)} style={{ padding: '6px 14px', borderRadius: 20, border: '1px solid #ddd', cursor: 'pointer', background: period === opt.days ? '#1a237e' : 'white', color: period === opt.days ? 'white' : '#333', fontSize: 12, fontWeight: 500 }}>{opt.label}</button>))}</div>);
}

function OverviewTab({ stats, period, onActiveClick }) {
  const chartData = stats.dailyLogins || [];
  const maxCount = Math.max(...chartData.map(d => d.count), 1);
  const barWidth = period > 30 ? 16 : period > 7 ? 24 : 36;
  const chartMinWidth = chartData.length * (barWidth + 4);
  return (
    <div>
      <div className="stats" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card" style={{ borderBottom: '3px solid #2e7d32', textAlign: 'center', cursor: 'pointer' }} onClick={onActiveClick}>
          <div style={{ fontSize: 18, marginBottom: 2 }}>{'\u{1F7E2}'}</div>
          <h3 style={{ color: '#2e7d32', fontSize: 26, margin: 0 }}>{stats.activeUsers ?? 0}</h3>
          <p style={{ color: '#666', marginTop: 4, fontSize: 11 }}>Live Active Users</p>
          <p style={{ color: '#2e7d32', fontSize: 9, marginTop: 2 }}>Click to view</p>
        </div>
        <StatCard icon={'\u{1F4E5}'} value={stats.todayLogins} label="Today's Unique Users" color="#e65100" />
        <StatCard icon={'\u{1F4CA}'} value={stats.periodLogins} label={`Unique Users (${period}d)`} color="#1565c0" />
        <StatCard icon={'\u26A1'} value={stats.periodActions} label={`Actions (${period}d)`} color="#6a1b9a" />
      </div>

      {/* Compact chart - half height with horizontal scroll */}
      <div className="card" style={{ marginBottom: 16, padding: '14px 16px' }}>
        <h3 style={{ marginBottom: 10, color: '#1a237e', fontSize: 13 }}>{'\u{1F4C8}'} Daily Unique User Logins</h3>
        <div style={{ overflowX: 'auto', overflowY: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 120, minWidth: chartMinWidth, padding: '0 4px' }}>
            {chartData.map((d, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: barWidth, flexShrink: 0 }}>
                <span style={{ fontSize: 9, color: '#666', marginBottom: 2 }}>{d.count > 0 ? d.count : ''}</span>
                <div style={{ width: barWidth - 6, height: `${Math.max((d.count / maxCount) * 90, 3)}px`, background: d.count > 0 ? 'linear-gradient(180deg, #1a237e, #3949ab)' : '#e0e0e0', borderRadius: '3px 3px 0 0' }} title={`${d.date}: ${d.count} users`} />
                <span style={{ fontSize: 8, color: '#aaa', marginTop: 4, whiteSpace: 'nowrap', transform: period > 7 ? 'rotate(-55deg)' : 'none', transformOrigin: 'top center' }}>{formatShortDate(d.date)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        <BreakdownCard title={'\u{1F4F1} Users by Platform'} data={stats.loginsBySource} renderKey={k => `${sourceIcon(k)} ${k}`} />
        <BreakdownCard title={'\u26A1 Top Actions'} data={stats.topActions} renderKey={k => <span className="badge" style={{ background: actionColor(k), color: 'white', fontSize: 10 }}>{k}</span>} limit={8} />
        <BreakdownCard title={'\u{1F5C2}\uFE0F By Module'} data={stats.moduleBreakdown} renderKey={k => `${moduleIcon(k)} ${k}`} />
      </div>
    </div>
  );
}

function BreakdownCard({ title, data, renderKey, limit }) {
  const entries = Object.entries(data || {}).slice(0, limit || 99);
  return (
    <div className="card">
      <h3 style={{ marginBottom: 10, color: '#1a237e', fontSize: 13 }}>{title}</h3>
      {entries.length === 0 ? <p style={{ color: '#999', fontSize: 12 }}>No data</p> : entries.map(([k, v]) => (
        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #f5f5f5' }}>
          <span style={{ fontSize: 12 }}>{renderKey(k)}</span>
          <span style={{ fontWeight: 600, color: '#333', fontSize: 12 }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

function ActiveUsersPopup({ sessions, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 12, padding: 24, width: 560, maxHeight: '70vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, color: '#2e7d32', fontSize: 18 }}>{'\u{1F7E2}'} Live Active Users ({sessions.length})</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#999' }}>{'\u2715'}</button>
        </div>
        {sessions.length === 0 ? <p style={{ color: '#999', textAlign: 'center', padding: 20 }}>No active users right now</p> : (
          <table style={{ width: '100%' }}><thead><tr><th>User</th><th>Device</th><th>Source</th><th>Login Time</th><th>Duration</th></tr></thead><tbody>
            {sessions.map(s => (<tr key={s.id}><td style={{ fontSize: 12 }}>{s.email}</td><td style={{ fontSize: 11 }}>{s.deviceModel || s.deviceName || 'Browser'}</td><td style={{ fontSize: 11 }}>{sourceIcon(s.loginSource)} {s.loginSource}</td><td style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{formatDateTime(s.loginAt)}</td><td style={{ fontSize: 11 }}>{getSessionDuration(s)}</td></tr>))}
          </tbody></table>
        )}
      </div>
    </div>
  );
}

function LogsTab({ logs, page, setPage, size, handleSizeChange, totalPages, totalElements, setSelectedItem, search, setSearch }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: '#666', fontSize: 13 }}>Total: <strong>{totalElements}</strong> records</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 12, color: '#999' }}>Show:</span>
            {SIZE_OPTIONS.map(s => (
              <button key={s} onClick={() => handleSizeChange(s)} style={{ padding: '3px 8px', fontSize: 11, borderRadius: 4, cursor: 'pointer', border: size === s ? '1px solid #1a237e' : '1px solid #ddd', background: size === s ? '#1a237e' : 'white', color: size === s ? 'white' : '#333' }}>{s}</button>
            ))}
          </div>
        </div>
        <input type="text" placeholder="Search by email, action, description..." value={search} onChange={e => setSearch(e.target.value)} style={{ padding: '7px 12px', border: '1px solid #ddd', borderRadius: 6, width: 260, fontSize: 12 }} />
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table><thead><tr><th>Time</th><th>User</th><th>Action</th><th>Module</th><th>Description</th><th>Source</th><th>Actions</th></tr></thead><tbody>
          {logs.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#999', padding: 30 }}>No audit logs found</td></tr>}
          {logs.map(log => (<tr key={log.id}><td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatDateTime(log.createdAt)}</td><td style={{ fontSize: 12 }}>{log.email}</td><td><span className="badge" style={{ background: actionColor(log.action), color: 'white', fontSize: 10 }}>{log.action}</span></td><td style={{ fontSize: 12 }}>{moduleIcon(log.module)} {log.module}</td><td style={{ fontSize: 11, color: '#555', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.description || '-'}</td><td style={{ fontSize: 11 }}>{sourceIcon(log.source)} {log.source}</td><td><button onClick={() => setSelectedItem(log)} style={{ padding: '4px 8px', fontSize: 10, background: '#e3f2fd', color: '#1565c0', border: '1px solid #90caf9', borderRadius: 4, cursor: 'pointer' }}>{'\u{1F441}\uFE0F'} View</button></td></tr>))}
        </tbody></table>
      </div>
      <FullPagination page={page} setPage={setPage} size={size} totalPages={totalPages} totalElements={totalElements} />
    </div>
  );
}

function SessionsTab({ sessions, page, setPage, size, handleSizeChange, totalPages, totalElements, setSelectedItem, search, setSearch }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: '#666', fontSize: 13 }}>Total: <strong>{totalElements}</strong> sessions</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 12, color: '#999' }}>Show:</span>
            {SIZE_OPTIONS.map(s => (
              <button key={s} onClick={() => handleSizeChange(s)} style={{ padding: '3px 8px', fontSize: 11, borderRadius: 4, cursor: 'pointer', border: size === s ? '1px solid #1a237e' : '1px solid #ddd', background: size === s ? '#1a237e' : 'white', color: size === s ? 'white' : '#333' }}>{s}</button>
            ))}
          </div>
        </div>
        <input type="text" placeholder="Search by email, device, source..." value={search} onChange={e => setSearch(e.target.value)} style={{ padding: '7px 12px', border: '1px solid #ddd', borderRadius: 6, width: 260, fontSize: 12 }} />
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table><thead><tr><th>Login Time</th><th>User</th><th>Device</th><th>Source</th><th>Duration</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {sessions.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#999', padding: 30 }}>No sessions found</td></tr>}
          {sessions.map(s => (<tr key={s.id}><td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatDateTime(s.loginAt)}</td><td style={{ fontSize: 12 }}>{s.email}</td><td style={{ fontSize: 11 }}>{s.deviceModel || s.deviceName || 'Browser'}</td><td style={{ fontSize: 11 }}>{sourceIcon(s.loginSource)} {s.loginSource || '-'}</td><td style={{ fontSize: 11 }}>{getSessionDuration(s)}</td><td><StatusBadge status={s.status} /></td><td><button onClick={() => setSelectedItem(s)} style={{ padding: '4px 8px', fontSize: 10, background: '#e3f2fd', color: '#1565c0', border: '1px solid #90caf9', borderRadius: 4, cursor: 'pointer' }}>{'\u{1F441}\uFE0F'} Journey</button></td></tr>))}
        </tbody></table>
      </div>
      <FullPagination page={page} setPage={setPage} size={size} totalPages={totalPages} totalElements={totalElements} />
    </div>
  );
}

function DetailModal({ item, type, onClose }) {
  const isSession = type === 'sessions';
  const [journey, setJourney] = useState([]);
  const [loadingJ, setLoadingJ] = useState(false);

  useEffect(() => {
    if (isSession && item.sessionToken) {
      setLoadingJ(true);
      auditApi.getBySession(item.sessionToken).then(({ data }) => setJourney(data || [])).catch(() => {}).finally(() => setLoadingJ(false));
    }
  }, [item, isSession]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 12, padding: 24, width: 580, maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, color: '#1a237e', fontSize: 16 }}>{isSession ? '\u{1F510} Session Journey' : '\u{1F4DD} Log Details'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#999' }}>{'\u2715'}</button>
        </div>
        {isSession ? (
          <div>
            <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
              <DetailRow label="User" value={item.email} />
              <DetailRow label="Status" value={<StatusBadge status={item.status} />} />
              <DetailRow label="Source" value={`${sourceIcon(item.loginSource)} ${item.loginSource || 'Unknown'}`} />
              <DetailRow label="Login" value={formatDateTime(item.loginAt)} />
              <DetailRow label="Logout" value={item.logoutAt ? formatDateTime(item.logoutAt) : 'Still Active'} />
              <DetailRow label="Duration" value={getSessionDuration(item)} />
              <DetailRow label="Device" value={item.deviceModel || item.deviceName || 'Browser'} />
              <DetailRow label="IP" value={item.ipAddress || '-'} />
            </div>
            <div style={{ borderTop: '1px solid #eee', paddingTop: 14 }}>
              <h4 style={{ color: '#1a237e', marginBottom: 10, fontSize: 13 }}>{'\u{1F4CD}'} Activity Journey ({journey.length} events)</h4>
              {loadingJ ? <p style={{ color: '#999' }}>Loading...</p> : journey.length === 0 ? <p style={{ color: '#999', fontSize: 12 }}>No activity recorded</p> : (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {journey.map((log, i) => (
                    <div key={log.id} style={{ display: 'flex', gap: 10 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 18 }}>
                        <div style={{ width: 9, height: 9, borderRadius: '50%', background: actionColor(log.action), flexShrink: 0 }} />
                        {i < journey.length - 1 && <div style={{ width: 2, flex: 1, background: '#e0e0e0' }} />}
                      </div>
                      <div style={{ paddingBottom: 12, flex: 1 }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span className="badge" style={{ background: actionColor(log.action), color: 'white', fontSize: 9, padding: '2px 6px' }}>{log.action}</span>
                          <span style={{ fontSize: 10, color: '#999' }}>{formatDateTime(log.createdAt)}</span>
                        </div>
                        <p style={{ margin: '2px 0 0', fontSize: 11, color: '#333' }}>{log.description || log.module}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            <DetailRow label="Log ID" value={item.id} />
            <DetailRow label="User" value={item.email} />
            <DetailRow label="Action" value={<span className="badge" style={{ background: actionColor(item.action), color: 'white' }}>{item.action}</span>} />
            <DetailRow label="Module" value={`${moduleIcon(item.module)} ${item.module}`} />
            <DetailRow label="Description" value={item.description || '-'} />
            <DetailRow label="Source" value={`${sourceIcon(item.source)} ${item.source}`} />
            <DetailRow label="Session" value={item.sessionToken || '-'} mono />
            <DetailRow label="IP" value={item.ipAddress || '-'} />
            <DetailRow label="Location" value={item.location || '-'} />
            <DetailRow label="User Agent" value={item.userAgent || '-'} mono />
            <DetailRow label="Time" value={formatDateTime(item.createdAt)} />
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, color }) {
  return (<div className="stat-card" style={{ borderBottom: `3px solid ${color}`, textAlign: 'center' }}><div style={{ fontSize: 18, marginBottom: 2 }}>{icon}</div><h3 style={{ color, fontSize: 26, margin: 0 }}>{value ?? 0}</h3><p style={{ color: '#666', marginTop: 4, fontSize: 11 }}>{label}</p></div>);
}
function StatusBadge({ status }) {
  const s = { ACTIVE: { background: '#e8f5e9', color: '#2e7d32' }, LOGGED_OUT: { background: '#f5f5f5', color: '#666' }, EXPIRED: { background: '#fff3e0', color: '#e65100' } }[status] || { background: '#f5f5f5', color: '#666' };
  return <span style={{ ...s, padding: '2px 7px', borderRadius: 10, fontSize: 10, fontWeight: 500, border: '1px solid #e0e0e0' }}>{status}</span>;
}
function DetailRow({ label, value, mono }) {
  return (<div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><span style={{ minWidth: 90, fontSize: 11, color: '#666', fontWeight: 500 }}>{label}</span><span style={{ fontSize: 12, color: '#222', fontFamily: mono ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>{value}</span></div>);
}
function FullPagination({ page, setPage, size, totalPages, totalElements }) {
  if (totalPages <= 0) return null;
  return (
    <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 12, color: '#999' }}>Showing {page * size + 1}-{Math.min((page + 1) * size, totalElements)} of {totalElements}</span>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <button disabled={page === 0} onClick={() => setPage(0)} style={pgBtnStyle(false)}>{'\u00AB'}</button>
        <button disabled={page === 0} onClick={() => setPage(p => p - 1)} style={pgBtnStyle(false)}>{'\u2039'} Prev</button>
        {getPageNumbers(page, totalPages).map((p, i) => (
          p === '...' ? <span key={`dot-${i}`} style={{ padding: '0 4px', color: '#999' }}>...</span> :
          <button key={p} onClick={() => setPage(p)} style={pgBtnStyle(page === p)}>{p + 1}</button>
        ))}
        <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={pgBtnStyle(false)}>Next {'\u203A'}</button>
        <button disabled={page >= totalPages - 1} onClick={() => setPage(totalPages - 1)} style={pgBtnStyle(false)}>{'\u00BB'}</button>
      </div>
    </div>
  );
}

function pgBtnStyle(active) {
  return { padding: '4px 10px', fontSize: 12, borderRadius: 4, cursor: 'pointer', border: active ? '1px solid #1a237e' : '1px solid #ddd', background: active ? '#1a237e' : 'white', color: active ? 'white' : '#333', fontWeight: active ? 600 : 400 };
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const pages = [];
  if (current <= 3) { for (let i = 0; i < 5; i++) pages.push(i); pages.push('...', total - 1); }
  else if (current >= total - 4) { pages.push(0, '...'); for (let i = total - 5; i < total; i++) pages.push(i); }
  else { pages.push(0, '...'); for (let i = current - 1; i <= current + 1; i++) pages.push(i); pages.push('...', total - 1); }
  return pages;
}

function formatDateTime(dt) { if (!dt) return '-'; return new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function formatShortDate(s) { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }); }
function getSessionDuration(s) { if (!s.loginAt) return '-'; const start = new Date(s.loginAt).getTime(); const end = s.logoutAt ? new Date(s.logoutAt).getTime() : Date.now(); const mins = Math.floor((end - start) / 60000); if (mins < 60) return `${mins}m`; const hrs = Math.floor(mins / 60); if (hrs < 24) return `${hrs}h ${mins % 60}m`; return `${Math.floor(hrs / 24)}d ${hrs % 24}h`; }
function sourceIcon(s) { if (!s) return ''; if (s === 'MOBILE') return '\u{1F4F1}'; if (s === 'ADMIN') return '\u{1F5A5}\uFE0F'; if (s === 'USER') return '\u{1F310}'; return '\u{1F50C}'; }
function moduleIcon(m) { return { AUTH: '\u{1F510}', EVENT: '\u{1F4C5}', NEWS: '\u{1F4F0}', GALLERY: '\u{1F5BC}\uFE0F', TIMING: '\u{1F550}', CONFIG: '\u2699\uFE0F', USER: '\u{1F464}', ACTIVITY: '\u{1F4F1}' }[m] || '\u{1F4E6}'; }
function actionColor(a) { if (!a) return '#666'; if (a.includes('DELETE')) return '#c62828'; if (a.includes('CREATE')) return '#2e7d32'; if (a.includes('UPDATE')) return '#1565c0'; if (a === 'LOGIN') return '#6a1b9a'; if (a === 'LOGOUT') return '#e65100'; if (a === 'SCREEN_VIEW') return '#00695c'; if (a === 'VIEW_LIVE_STREAM') return '#0277bd'; if (a === 'OPEN_SOCIAL') return '#ad1457'; return '#455a64'; }
