import React, { useState, useEffect, useCallback } from 'react';
import { usersApi } from '../services/api';

const SIZE_OPTIONS = [10, 25, 50, 100];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await usersApi.getAll(page, size, search);
      setUsers(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (e) {}
    setLoading(false);
  }, [page, size, search]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => { e.preventDefault(); setPage(0); setSearch(searchInput); };
  const handleSizeChange = (newSize) => { setSize(newSize); setPage(0); };
  const handleDelete = async (id) => { if (confirm('Delete this user?')) { await usersApi.delete(id); load(); } };

  return (
    <div>
      <h1>Users</h1>
      <div className="card">
        {/* Header: total + search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: '#666', fontSize: 13 }}>Total: <strong>{totalElements}</strong> users</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 12, color: '#999' }}>Show:</span>
              {SIZE_OPTIONS.map(s => (
                <button key={s} onClick={() => handleSizeChange(s)} style={{
                  padding: '3px 8px', fontSize: 11, borderRadius: 4, cursor: 'pointer',
                  border: size === s ? '1px solid #1a237e' : '1px solid #ddd',
                  background: size === s ? '#1a237e' : 'white',
                  color: size === s ? 'white' : '#333',
                }}>{s}</button>
              ))}
            </div>
          </div>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 6 }}>
            <input type="text" placeholder="Search name, email, mobile..." value={searchInput} onChange={e => setSearchInput(e.target.value)} style={{ padding: '7px 12px', border: '1px solid #ddd', borderRadius: 6, width: 220, fontSize: 12 }} />
            <button type="submit" className="btn-primary" style={{ fontSize: 12, padding: '7px 14px' }}>Search</button>
            {search && <button type="button" onClick={() => { setSearchInput(''); setSearch(''); setPage(0); }} style={{ fontSize: 12, padding: '7px 10px', border: '1px solid #ddd', borderRadius: 4, background: 'white', cursor: 'pointer' }}>Clear</button>}
          </form>
        </div>

        {/* Table */}
        {loading ? <p style={{ textAlign: 'center', padding: 20, color: '#999' }}>Loading...</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Login With</th><th>Verified</th><th>Role</th><th>Actions</th></tr></thead>
              <tbody>
                {users.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#999', padding: 30 }}>No users found</td></tr>}
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td style={{ fontSize: 12 }}>{u.email}</td>
                    <td>{u.mobile || '-'}</td>
                    <td>
                      {u.googleUser
                        ? <span style={{ background: '#e8f5e9', color: '#2e7d32', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 500 }}>Google</span>
                        : <span style={{ background: '#e3f2fd', color: '#1565c0', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 500 }}>Email</span>
                      }
                    </td>
                    <td>{u.emailVerified ? '\u2705' : '\u274C'}</td>
                    <td>{u.role}</td>
                    <td><button className="btn-danger" onClick={() => handleDelete(u.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 0 && (
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#999' }}>
              Showing {page * size + 1}-{Math.min((page + 1) * size, totalElements)} of {totalElements}
            </span>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <button disabled={page === 0} onClick={() => setPage(0)} style={pgBtnStyle(false)}>{'«'}</button>
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} style={pgBtnStyle(false)}>{'‹'} Prev</button>
              {getPageNumbers(page, totalPages).map((p, i) => (
                p === '...' ? <span key={`dot-${i}`} style={{ padding: '0 4px', color: '#999' }}>...</span> :
                <button key={p} onClick={() => setPage(p)} style={pgBtnStyle(page === p)}>{p + 1}</button>
              ))}
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} style={pgBtnStyle(false)}>Next {'›'}</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(totalPages - 1)} style={pgBtnStyle(false)}>{'»'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function pgBtnStyle(active) {
  return {
    padding: '4px 10px', fontSize: 12, borderRadius: 4, cursor: 'pointer',
    border: active ? '1px solid #1a237e' : '1px solid #ddd',
    background: active ? '#1a237e' : 'white',
    color: active ? 'white' : '#333',
    fontWeight: active ? 600 : 400,
  };
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const pages = [];
  if (current <= 3) {
    for (let i = 0; i < 5; i++) pages.push(i);
    pages.push('...', total - 1);
  } else if (current >= total - 4) {
    pages.push(0, '...');
    for (let i = total - 5; i < total; i++) pages.push(i);
  } else {
    pages.push(0, '...');
    for (let i = current - 1; i <= current + 1; i++) pages.push(i);
    pages.push('...', total - 1);
  }
  return pages;
}
