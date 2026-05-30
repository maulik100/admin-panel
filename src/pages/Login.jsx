import React, { useState } from 'react';
import { authApi, saveTokens } from '../services/api';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authApi.login({ email, password });
      if (data.role !== 'ADMIN') {
        setError('This account does not have admin access. Please use an admin account.');
        setLoading(false);
        return;
      }
      saveTokens(data.accessToken, data.refreshToken, data.sessionToken);
      onLogin();
    } catch (err) {
      const res = err.response?.data;
      if (res?.message) {
        setError(res.message);
      } else if (res?.fieldErrors) {
        setError(Object.values(res.fieldErrors).join('. '));
      } else if (err.response?.status === 401) {
        setError('Invalid email or password. Please try again.');
      } else if (err.response?.status === 403) {
        setError('Access denied. Please verify your email first.');
      } else if (err.code === 'ERR_NETWORK') {
        setError('Unable to connect to server. Please check if the server is running.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="login-container">
      <form className="login-box" onSubmit={handleSubmit}>
        <img src="/chehar-maa.png" alt="Chehar Maa" style={{ width: 140, height: 140, objectFit: 'contain', borderRadius: 16, margin: '0 auto 16px', display: 'block' }} />
        <h2>Admin Login</h2>
        {error && <p style={{color:'red', marginBottom:12}}>{error}</p>}
        <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} disabled={loading} />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} disabled={loading} />
        <button className="btn-primary" style={{width:'100%', marginTop:12}} disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}
