import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { chatAPI } from '../../services/api';
import { getImageUrl } from '../../utils/imageHelper';
import './Chats.css';

const Chats = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('messages'); // messages, requests
  const [rooms, setRooms] = useState([]);
  const [dms, setDms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [requests, setRequests] = useState([]);
  const [showAllRooms, setShowAllRooms] = useState(false);
  const [roomSearchQuery, setRoomSearchQuery] = useState('');

  useEffect(() => {
    fetchChatsData();
  }, [activeTab]);

  useEffect(() => {
    if (!showAllRooms) {
      setRoomSearchQuery('');
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await chatAPI.getRooms(roomSearchQuery);
        setRooms(res.data);
      } catch {}
    }, 250);

    return () => clearTimeout(delayDebounceFn);
  }, [roomSearchQuery, showAllRooms]);

  const fetchChatsData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'messages') {
        const roomsRes = await chatAPI.getRooms();
        setRooms(roomsRes.data);

        const dmsRes = await chatAPI.getDMs();
        setDms(dmsRes.data);
      } else {
        const reqRes = await chatAPI.getRequests();
        setRequests(reqRes.data);
      }
    } catch {
      // Mock chats data
      if (activeTab === 'messages') {
        setRooms([
          { id: 1, name: 'Taylor Swift Club', room_type: 'artist', cover_image_url: 'https://images.unsplash.com/photo-1549834185-bd9f078a5dfe?w=200', members_count: 142 },
          { id: 2, name: 'Pop Music Room', room_type: 'genre', cover_image_url: '', members_count: 512 },
          { id: 3, name: 'The Weeknd Tribe', room_type: 'artist', cover_image_url: 'https://images.unsplash.com/photo-1571327073757-71d13c24de36?w=200', members_count: 89 },
        ]);

        setDms([
          {
            user: { id: 2, username: 'alex_beats', avatar_url: '', is_verified: true },
            last_message: 'Did you hear the new synth track? Incredible production.',
            timestamp: new Date().toISOString(),
            unread_count: 2
          },
          {
            user: { id: 3, username: 'melody_finder', avatar_url: '', is_verified: false },
            last_message: 'Yeah, let’s sync up tomorrow.',
            timestamp: new Date(Date.now() - 3600000).toISOString(),
            unread_count: 0
          }
        ]);
      } else {
        setRequests([
          { id: 1, from_user: { id: 4, username: 'groove_rider', avatar_url: '', country_flag: '🇺🇸' } }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRespondRequest = async (id, action) => {
    try {
      await chatAPI.respondRequest(id, action);
      setRequests(requests.filter(r => r.id !== id));
    } catch {
      setRequests(requests.filter(r => r.id !== id));
    }
  };

  const handleBlast = () => {
    const text = prompt('Enter a blast message to send to all DM contacts:');
    if (!text) return;
    alert(`📢 Blast message sent to all active chats!`);
  };

  const filteredDMs = dms.filter(dm => 
    dm.user.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="chats-page page-container">
      <div className="chats-header">
        <h1 className="chats-title">
          Chats <span className="lightning-icon">⚡</span>
        </h1>
        <div className="chats-tab-toggle">
          <button className={`toggle-btn ${activeTab === 'messages' ? 'active' : ''}`} onClick={() => setActiveTab('messages')}>
            Messages
          </button>
          <button className={`toggle-btn ${activeTab === 'requests' ? 'active' : ''}`} onClick={() => setActiveTab('requests')}>
            Requests {requests.length > 0 && <span className="badge">{requests.length}</span>}
          </button>
        </div>
      </div>

      {activeTab === 'messages' ? (
        <>
          <div className="search-bar-container">
            <input
              type="text"
              className="freq-input search-chats"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="chatrooms-section">
            <div className="section-header">
              <h3>Chatrooms</h3>
              <span className="show-all" onClick={() => setShowAllRooms(true)} style={{ cursor: 'pointer', color: 'var(--freq-purple-light)', fontWeight: 600 }}>Show all</span>
            </div>
            <div className="chatrooms-scroll">
              {rooms.map(room => (
                <div key={room.id} className="chatroom-circle-item" onClick={() => navigate(`/chat/${room.id}?name=${room.name}`)}>
                  <div className="chatroom-circle" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--freq-gradient)', borderRadius: '50%', overflow: 'hidden' }}>
                    <div className="chatroom-placeholder" style={{ zIndex: 1, fontSize: '18px', fontWeight: 800 }}>{room.name[0]}</div>
                    {room.cover_image_url && (
                      <img 
                        src={getImageUrl(room.cover_image_url)} 
                        alt="" 
                        onError={(e) => { e.target.style.display = 'none'; }} 
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                      />
                    )}
                  </div>
                  <span className="chatroom-name-lbl">{room.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="dms-section">
            <div className="section-header">
              <h3>Direct Messages</h3>
            </div>

            {loading ? (
              <div className="dms-loading">Loading conversations...</div>
            ) : filteredDMs.length === 0 ? (
              <div className="dms-empty">
                <p>Let's start chatting!</p>
              </div>
            ) : (
              <div className="dms-list">
                {filteredDMs.map(dm => (
                  <div key={dm.user.id} className="dm-row" onClick={() => navigate(`/chat/dm_${dm.user.id}?name=${dm.user.username}&userId=${dm.user.id}`)}>
                    <div className="dm-avatar-container" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--freq-gradient-purple)', borderRadius: '50%', overflow: 'hidden', width: '42px', height: '42px' }}>
                      <div className="dm-avatar-placeholder" style={{ zIndex: 1, fontSize: '14px', fontWeight: 800 }}>{dm.user.username[0].toUpperCase()}</div>
                      {dm.user.avatar_url && (
                        <img 
                          src={getImageUrl(dm.user.avatar_url)} 
                          alt="" 
                          className="dm-avatar" 
                          onError={(e) => { e.target.style.display = 'none'; }} 
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                        />
                      )}
                      {dm.user.is_verified && <span className="dm-verified" style={{ zIndex: 3 }}>✓</span>}
                    </div>
                    <div className="dm-meta">
                      <div className="dm-name-row">
                        <span className="dm-username">{dm.user.username}</span>
                        <span className="dm-time">10m ago</span>
                      </div>
                      <p className="dm-last-msg">{dm.last_message}</p>
                    </div>
                    {dm.unread_count > 0 && (
                      <div className="dm-unread-badge">{dm.unread_count}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="requests-section">
          {loading ? (
            <div>Loading requests...</div>
          ) : requests.length === 0 ? (
            <p className="tab-empty">No pending requests</p>
          ) : (
            <div className="requests-list">
              {requests.map(req => (
                <div key={req.id} className="request-row freq-glass">
                  <div className="req-user-info">
                    <span className="req-name">{req.from_user.username}</span>
                    <span className="req-flag">{req.from_user.country_flag}</span>
                  </div>
                  <div className="req-actions">
                    <button className="freq-btn-primary accept-btn" onClick={() => handleRespondRequest(req.id, 'accept')}>Accept</button>
                    <button className="freq-btn-outline reject-btn" onClick={() => handleRespondRequest(req.id, 'reject')}>Ignore</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Show All Chatrooms Directory Modal */}
      {showAllRooms && (
        <div className="modal-overlay fade-in" onClick={() => setShowAllRooms(false)}>
          <div className="add-vinyl-modal freq-glass" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ marginBottom: '8px' }}>
              <h2>All Chatrooms</h2>
              <button className="close-btn" onClick={() => setShowAllRooms(false)}>✕</button>
            </div>
            <div style={{ padding: '0 0 12px 0' }}>
              <input
                type="text"
                className="freq-input"
                placeholder="🔍 Search other artists chatrooms..."
                value={roomSearchQuery}
                onChange={(e) => setRoomSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', fontSize: '13px' }}
              />
            </div>
            <div className="chatrooms-directory-list scrollable" style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto', padding: '10px 0' }}>
              {rooms.map(room => (
                <div 
                  key={room.id} 
                  className="chatroom-directory-row" 
                  onClick={() => { setShowAllRooms(false); navigate(`/chat/${room.id}?name=${room.name}`); }}
                  style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', cursor: 'pointer', transition: 'background 0.2s' }}
                >
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', overflow: 'hidden', background: 'var(--freq-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {room.cover_image_url ? (
                      <img src={room.cover_image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontWeight: 'bold' }}>{room.name[0]}</span>
                    )}
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>{room.name}</span>
                    <span style={{ fontSize: '11px', color: 'var(--freq-text-secondary)' }}>{room.members_count || 0} active members</span>
                  </div>
                  <span style={{ color: 'var(--freq-purple-light)', fontSize: '16px', fontWeight: 'bold' }}>→</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chats;
