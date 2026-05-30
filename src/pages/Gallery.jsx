import React, { useState, useEffect } from 'react';
import { galleryApi, facebookApi, instagramApi, configApi } from '../services/api';

export default function Gallery() {
  const [galleryItems, setGalleryItems] = useState([]);
  const [galleryPage, setGalleryPage] = useState(0);
  const [galleryTotalPages, setGalleryTotalPages] = useState(0);
  const [galleryTotalElements, setGalleryTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fbConfigured, setFbConfigured] = useState(false);
  const [activeTab, setActiveTab] = useState('instagram');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenResult, setTokenResult] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewType, setPreviewType] = useState(null);

  // Instagram state
  const [igMedia, setIgMedia] = useState([]);
  const [igSyncing, setIgSyncing] = useState(false);
  const [igMessage, setIgMessage] = useState('');
  const [igGroupedByDate, setIgGroupedByDate] = useState({});
  const [igHasMore, setIgHasMore] = useState(false);
  const [igOffset, setIgOffset] = useState(0);
  const [igLoadingMore, setIgLoadingMore] = useState(false);

  // Facebook state - merged
  const [fbAllMedia, setFbAllMedia] = useState([]);
  const [fbVisibleDates, setFbVisibleDates] = useState(5);

  const loadGallery = (page = galleryPage) => galleryApi.getAll(page, 10).then(r => {
    const data = r.data;
    setGalleryItems(data.content || []);
    setGalleryTotalPages(data.totalPages || 0);
    setGalleryTotalElements(data.totalElements || 0);
    setGalleryPage(data.currentPage || 0);
  }).catch(() => {});

  const loadFacebook = async () => {
    try {
      const [v, r, p, ph] = await Promise.all([
        facebookApi.getVideos(50, 0),
        facebookApi.getReels(50, 0),
        facebookApi.getPosts(50, 0),
        facebookApi.getPhotos(50, 0)
      ]);
      const videos = (v.data.items || []).map(i => ({ ...i, _fbType: 'VIDEO', _url: i.videoUrl }));
      const reels = (r.data.items || []).map(i => ({ ...i, _fbType: 'REEL', _url: i.videoUrl }));
      const posts = (p.data.items || []).map(i => ({ ...i, _fbType: 'PHOTO', _url: i.imageUrl }));
      const photos = (ph.data.items || []).map(i => ({ ...i, _fbType: 'PHOTO', _url: i.imageUrl }));
      const all = [...videos, ...reels, ...photos, ...posts];
      const unique = all.filter((item, idx, arr) => arr.findIndex(i => i.id === item.id) === idx);
      setFbAllMedia(unique);
      setFbConfigured(true);
    } catch { setFbConfigured(false); setFbAllMedia([]); }
  };

  const loadInstagram = async (offset = 0, append = false) => {
    try {
      const { data } = await instagramApi.getMediaByDate(offset, 5);
      const result = data.data || data;
      const grouped = result.groupedByDate || {};
      if (append) {
        setIgGroupedByDate(prev => ({ ...prev, ...grouped }));
      } else {
        setIgGroupedByDate(grouped);
      }
      setIgHasMore(result.hasMore || false);
      setIgOffset(offset + 5);
      const allItems = Object.values(append ? { ...igGroupedByDate, ...grouped } : grouped).flat();
      setIgMedia(allItems);
    } catch { setIgMedia([]); setIgGroupedByDate({}); setIgHasMore(false); }
  };

  useEffect(() => {
    Promise.all([loadGallery(0), loadFacebook(), loadInstagram(0, false)]).finally(() => setLoading(false));
  }, []);

  const isInGallery = (url) => galleryItems.some(g => g.url === url);

  const addFbToGallery = async (item) => {
    if (isInGallery(item._url)) return;
    try {
      if (item._fbType === 'PHOTO') {
        await galleryApi.create({ title: (item.caption || 'Photo').substring(0, 100), url: item._url, mediaType: 'IMAGE', source: 'FACEBOOK', thumbnailUrl: '' });
      } else {
        await galleryApi.create({ title: item.title || 'Video', url: item._url, mediaType: 'VIDEO', source: 'FACEBOOK', thumbnailUrl: item.thumbnail || '', embedUrl: item.embedUrl || '' });
      }
      await loadGallery(0);
    } catch (e) { alert(e.response?.data?.error || 'Already exists'); }
  };

  const addInstagramToGallery = async (item) => {
    if (item.addedToApp) return;
    try {
      const mediaType = (item.mediaType === 'VIDEO' || item.mediaType === 'REEL') ? 'VIDEO' : 'IMAGE';
      await galleryApi.create({
        title: (item.caption || item.mediaType || 'Instagram').substring(0, 100),
        url: item.mediaUrl, mediaType, source: 'INSTAGRAM',
        thumbnailUrl: item.thumbnailUrl || '', embedUrl: item.permalink || ''
      });
      if (item.instagramMediaId) await instagramApi.markAdded(item.instagramMediaId);
      await Promise.all([loadGallery(0), loadInstagram(0, false)]);
    } catch (e) { alert(e.response?.data?.error || 'Already exists'); }
  };

  const removeFromGallery = async (id) => {
    if (confirm('Remove from mobile app?')) {
      await galleryApi.delete(id);
      await Promise.all([loadGallery(galleryPage), loadInstagram(0, false)]);
    }
  };

  const handleTokenExchange = async () => {
    if (!tokenInput) return;
    try {
      const { data } = await facebookApi.exchangeToken(tokenInput);
      if (data.longLivedToken) { setTokenResult('✅ Token saved!'); await configApi.upsert({ configKey: 'FB_ACCESS_TOKEN', configValue: data.longLivedToken }); }
      else setTokenResult('❌ ' + (data.error || 'Failed'));
    } catch { setTokenResult('❌ Exchange failed'); }
  };

  const handleInstagramSync = async () => {
    setIgSyncing(true); setIgMessage('');
    try {
      const { data } = await instagramApi.sync();
      setIgMessage(`✅ ${data.message || 'Synced successfully'}`);
      setIgOffset(0);
      await Promise.all([loadInstagram(0, false), loadGallery(0)]);
    } catch (e) { setIgMessage(`❌ ${e.response?.data?.message || 'Sync failed'}`); }
    setIgSyncing(false);
  };

  const handleInstagramRefresh = async () => {
    setIgSyncing(true); setIgMessage('');
    try {
      await instagramApi.refresh();
      setIgOffset(0);
      await Promise.all([loadInstagram(0, false), loadGallery(0)]);
      setIgMessage('✅ Refreshed successfully');
    } catch (e) { setIgMessage(`❌ ${e.response?.data?.message || 'Refresh failed'}`); }
    setIgSyncing(false);
  };

  const handleShowMore = async () => {
    setIgLoadingMore(true);
    await loadInstagram(igOffset, true);
    setIgLoadingMore(false);
  };

  if (loading) return <div><h1>🖼️ Gallery Management</h1><p>Loading...</p></div>;

  const notAddedFb = fbAllMedia.filter(i => !isInGallery(i._url));
  const notAddedIg = igMedia.filter(item => !item.addedToApp);

  // Instagram date groups from API
  const igDates = Object.keys(igGroupedByDate).sort((a, b) => b.localeCompare(a));

  // Facebook date grouping (client-side from created_time)
  const fbGroupedByDate = fbAllMedia.reduce((acc, item) => {
    const date = item.createdTime ? item.createdTime.split('T')[0] : (item.created_time ? item.created_time.split('T')[0] : 'Unknown');
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {});
  const fbDates = Object.keys(fbGroupedByDate).sort((a, b) => b.localeCompare(a));
  const visibleFbDates = fbDates.slice(0, fbVisibleDates);

  const tabs = [
    { key: 'instagram', label: `📷 Instagram (${notAddedIg.length} new)` },
    { key: 'facebook', label: `📘 Facebook (${notAddedFb.length} new)` },
    { key: 'gallery', label: `📱 In App (${galleryTotalElements})` },
  ];

  return (
    <div>
      <h1>🖼️ Gallery Management</h1>

      {/* Status */}
      <div className="card" style={{ borderLeft: `4px solid ${fbConfigured ? '#2e7d32' : '#c62828'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong style={{ color: fbConfigured ? '#2e7d32' : '#c62828' }}>
            {fbConfigured ? '✅ Facebook Connected' : '❌ Facebook Not Connected'}
          </strong>
          <p style={{ fontSize: 12, color: '#666', margin: 0 }}>
            {fbConfigured ? `${fbAllMedia.length} total FB media | ${igMedia.length} Instagram media` : 'Configure FB credentials in Settings'}
          </p>
        </div>
        {fbConfigured && <button className="btn-primary" onClick={() => { setLoading(true); Promise.all([loadGallery(0), loadFacebook(), loadInstagram(0, false)]).finally(() => setLoading(false)); }}>🔄 Refresh All</button>}
      </div>

      {/* Token setup */}
      {!fbConfigured && (
        <div className="card" style={{ borderLeft: '4px solid #1877F2', background: '#e3f2fd' }}>
          <h3 style={{ color: '#1877F2', marginBottom: 8 }}>🔑 Setup Facebook Connection</h3>
          <p style={{ fontSize: 13 }}>Get token from <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noreferrer">Graph API Explorer</a>:</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input placeholder="Paste short-lived token..." value={tokenInput} onChange={e => setTokenInput(e.target.value)} style={{ flex: 1 }} />
            <button className="btn-primary" onClick={handleTokenExchange}>Exchange</button>
          </div>
          {tokenResult && <p style={{ marginTop: 8, fontSize: 12 }}>{tokenResult}</p>}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderBottom: '2px solid #eee', flexWrap: 'wrap' }}>
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding: '10px 16px', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
            background: activeTab === tab.key ? '#1a237e' : 'transparent',
            color: activeTab === tab.key ? '#fff' : '#666',
            borderRadius: '4px 4px 0 0'
          }}>{tab.label}</button>
        ))}
      </div>

      {/* Instagram Tab */}
      {activeTab === 'instagram' && (
        <div className="card">
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16}}>
            <h3 style={{margin:0}}>📷 Instagram Media ({igMedia.length} total, {notAddedIg.length} new)</h3>
            <div style={{display:'flex', gap:8}}>
              <button className="btn-primary" onClick={handleInstagramRefresh} disabled={igSyncing}>
                🔄 Refresh
              </button>
              <button className="btn-primary" onClick={handleInstagramSync} disabled={igSyncing}>
                {igSyncing ? '⏳ Syncing...' : '☁️ Sync from Instagram'}
              </button>
            </div>
          </div>
          {igMessage && <p style={{fontSize:13, marginBottom:12}}>{igMessage}</p>}
          {igMedia.length === 0 ? <p style={{color:'#999'}}>No Instagram media. Click Sync to fetch.</p> : (
            <div>
              {igDates.map(date => (
                <div key={date} style={{marginBottom:24}}>
                  <h4 style={{fontSize:13, color:'#800000', marginBottom:10, borderBottom:'1px solid #eee', paddingBottom:6}}>
                    📅 {formatDate(date)} — {igGroupedByDate[date].length} {igGroupedByDate[date].length === 1 ? 'item' : 'items'}
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                    {igGroupedByDate[date].map(item => (
                      <div key={item.id} style={{ border: '1px solid #ddd', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
                        {item.mediaType === 'IMAGE' || item.mediaType === 'CAROUSEL_ALBUM' ? (
                          <img src={item.mediaUrl} alt="" style={{ width: '100%', height: 160, objectFit: 'cover' }} onError={e => e.target.style.display='none'} />
                        ) : (
                          <div style={{position:'relative', height:160, background:'#000'}}>
                            <video src={item.mediaUrl} muted style={{width:'100%', height:'100%', objectFit:'cover'}} />
                            <span style={{position:'absolute', top:6, right:6, background:'rgba(0,0,0,0.7)', color:'#fff', padding:'2px 6px', borderRadius:4, fontSize:9}}>🎬 {item.mediaType}</span>
                          </div>
                        )}
                        <div style={{ padding: 8 }}>
                          <p style={{ fontSize: 10, color: '#333', margin: 0, maxHeight: 28, overflow: 'hidden' }}>{item.caption ? item.caption.substring(0, 50) : 'No caption'}</p>
                          <div style={{display:'flex', gap:4, marginTop:6, alignItems:'center', justifyContent:'space-between'}}>
                            <span style={{fontSize:9, color:'#888'}}>@{item.username}</span>
                            {!item.addedToApp ? (
                              <button className="btn-success" style={{ fontSize: 10, padding: '2px 6px' }} onClick={() => addInstagramToGallery(item)}>➕ Add</button>
                            ) : (
                              <span style={{fontSize:9, color:'#2e7d32', fontWeight:600}}>✅ Added</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {igHasMore && (
                <div style={{textAlign:'center', padding:16}}>
                  <button className="btn-primary" style={{padding:'8px 24px', fontSize:13}} onClick={handleShowMore} disabled={igLoadingMore}>
                    {igLoadingMore ? '⏳ Loading...' : '📅 Show More'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Facebook Tab - Merged & Date Grouped */}
      {activeTab === 'facebook' && (
        <div className="card">
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16}}>
            <h3 style={{margin:0}}>📘 Facebook Media ({fbAllMedia.length} total, {notAddedFb.length} new)</h3>
            <button className="btn-primary" onClick={() => { setLoading(true); loadFacebook().finally(() => setLoading(false)); }}>🔄 Refresh</button>
          </div>
          {!fbConfigured ? <p style={{color:'#999'}}>Facebook not connected. Configure in Settings.</p> : fbAllMedia.length === 0 ? <p style={{color:'#999'}}>No Facebook media found.</p> : (
            <div>
              {visibleFbDates.map(date => {
                const items = fbGroupedByDate[date];
                return (
                  <div key={date} style={{marginBottom:24}}>
                    <h4 style={{fontSize:13, color:'#1565c0', marginBottom:10, borderBottom:'1px solid #eee', paddingBottom:6}}>
                      📅 {formatDate(date)} — {items.length} {items.length === 1 ? 'item' : 'items'}
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                      {items.map(item => {
                        const added = isInGallery(item._url);
                        return (
                          <div key={item.id} style={{ border: '1px solid #ddd', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
                            {item._fbType === 'PHOTO' ? (
                              <img src={item._url} alt="" style={{ width: '100%', height: 160, objectFit: 'cover' }} onError={e => e.target.style.display='none'} />
                            ) : (
                              <div style={{position:'relative', height:160, background:'#000'}}>
                                {item.thumbnail ? (
                                  <img src={item.thumbnail} alt="" style={{width:'100%', height:'100%', objectFit:'cover'}} />
                                ) : (
                                  <div style={{display:'flex', alignItems:'center', justifyContent:'center', height:'100%'}}>
                                    <span style={{fontSize:36}}>{item._fbType === 'REEL' ? '🎞️' : '🎬'}</span>
                                  </div>
                                )}
                                <span style={{position:'absolute', top:6, right:6, background:'rgba(0,0,0,0.7)', color:'#fff', padding:'2px 6px', borderRadius:4, fontSize:9}}>
                                  {item._fbType === 'REEL' ? '🎞️ Reel' : '🎬 Video'}
                                </span>
                              </div>
                            )}
                            <div style={{ padding: 8 }}>
                              <p style={{ fontSize: 10, color: '#333', margin: 0, maxHeight: 28, overflow: 'hidden' }}>
                                {(item.title || item.caption || 'No caption').substring(0, 50)}
                              </p>
                              <div style={{display:'flex', gap:4, marginTop:6, alignItems:'center', justifyContent:'space-between'}}>
                                <span style={{fontSize:9, color:'#1565c0', fontWeight:600}}>{item._fbType}</span>
                                {!added ? (
                                  <button className="btn-success" style={{ fontSize: 10, padding: '2px 6px' }} onClick={() => addFbToGallery(item)}>➕ Add</button>
                                ) : (
                                  <span style={{fontSize:9, color:'#2e7d32', fontWeight:600}}>✅ Added</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              {fbDates.length > fbVisibleDates && (
                <div style={{textAlign:'center', padding:16}}>
                  <button className="btn-primary" style={{padding:'8px 24px', fontSize:13}} onClick={() => setFbVisibleDates(fbVisibleDates + 5)}>
                    📅 Show More ({fbDates.length - fbVisibleDates} more days)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* In App Tab */}
      {activeTab === 'gallery' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>📱 Currently in Mobile App ({galleryTotalElements})</h3>
            <span style={{ fontSize: 12, color: '#999' }}>Showing {galleryPage * 10 + 1}-{Math.min((galleryPage + 1) * 10, galleryTotalElements)} of {galleryTotalElements}</span>
          </div>
          {galleryItems.length === 0 ? <p style={{color:'#999'}}>No items. Add from other tabs.</p> : (
            <>
              <table>
                <thead><tr><th>Preview</th><th>Title</th><th>Type</th><th>Actions</th></tr></thead>
                <tbody>
                  {galleryItems.map(item => (
                    <tr key={item.id}>
                      <td style={{ width: 80 }}>
                        {item.mediaType === 'IMAGE' ? (
                          <img src={item.url} style={{ width: 70, height: 50, objectFit: 'cover', borderRadius: 4, cursor: 'pointer' }} alt="" onClick={() => { setPreviewUrl(item.url); setPreviewType('IMAGE'); }} />
                        ) : (
                          <div style={{ width: 70, height: 50, background: '#1a1a1a', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }} onClick={() => { setPreviewUrl(item.url); setPreviewType('VIDEO'); }}>
                            {item.thumbnailUrl ? <img src={item.thumbnailUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 4 }} alt="" /> : <span style={{ color: '#fff' }}>🎬</span>}
                          </div>
                        )}
                      </td>
                      <td>
                        <strong style={{ fontSize: 13 }}>{item.title}</strong>
                        <div style={{ fontSize: 10, color: '#888', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.url}</div>
                      </td>
                      <td>
                        <span style={{ background: item.mediaType === 'VIDEO' ? '#e3f2fd' : '#e8f5e9', color: item.mediaType === 'VIDEO' ? '#1565c0' : '#2e7d32', padding: '3px 8px', borderRadius: 4, fontSize: 11 }}>
                          {item.mediaType === 'VIDEO' ? '🎬 Video' : '📷 Photo'}
                        </span>
                      </td>
                      <td>
                        <button className="btn-primary" style={{ fontSize: 11, padding: '4px 8px', marginRight: 4 }} onClick={() => { setPreviewUrl(item.url); setPreviewType(item.mediaType); }}>👁️</button>
                        <button className="btn-danger" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => removeFromGallery(item.id)}>🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {galleryTotalPages > 1 && (
                <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#999' }}>
                    Page {galleryPage + 1} of {galleryTotalPages}
                  </span>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <button disabled={galleryPage === 0} onClick={() => loadGallery(0)} style={pgBtnStyle(false)}>{'«'}</button>
                    <button disabled={galleryPage === 0} onClick={() => loadGallery(galleryPage - 1)} style={pgBtnStyle(false)}>{'‹'} Prev</button>
                    {getPageNumbers(galleryPage, galleryTotalPages).map((p, i) => (
                      p === '...' ? <span key={`dot-${i}`} style={{ padding: '0 4px', color: '#999' }}>...</span> :
                      <button key={p} onClick={() => loadGallery(p)} style={pgBtnStyle(galleryPage === p)}>{p + 1}</button>
                    ))}
                    <button disabled={galleryPage >= galleryTotalPages - 1} onClick={() => loadGallery(galleryPage + 1)} style={pgBtnStyle(false)}>Next {'›'}</button>
                    <button disabled={galleryPage >= galleryTotalPages - 1} onClick={() => loadGallery(galleryTotalPages - 1)} style={pgBtnStyle(false)}>{'»'}</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewUrl && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => { setPreviewUrl(null); setPreviewType(null); }}>
          <div style={{ maxWidth: '90%', maxHeight: '90%', position: 'relative' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => { setPreviewUrl(null); setPreviewType(null); }} style={{ position: 'absolute', top: -30, right: 0, background: '#fff', border: 'none', borderRadius: '50%', width: 30, height: 30, cursor: 'pointer', fontSize: 16 }}>✕</button>
            {previewType === 'VIDEO' ? (
              <video src={previewUrl} controls autoPlay style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 8 }} />
            ) : (
              <img src={previewUrl} alt="Preview" style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 8 }} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(dateStr) {
  if (!dateStr || dateStr === 'Unknown') return 'Unknown Date';
  try {
    const d = new Date(dateStr);
    const today = new Date();
    const diff = Math.floor((today - d) / (1000 * 60 * 60 * 24));
    const formatted = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    if (diff === 0) return `Today — ${formatted}`;
    if (diff === 1) return `Yesterday — ${formatted}`;
    return formatted;
  } catch { return dateStr; }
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
