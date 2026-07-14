import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI, musicAPI, socialAPI, triviaAPI } from '../../services/api';
import { usePlayback } from '../../context/PlaybackContext';
import PostCard from '../../components/PostCard/PostCard';
import './Profile.css';

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout, updateProfile } = useAuth();
  const { playTrack } = usePlayback();

  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [tasteMatch, setTasteMatch] = useState(null);
  const [vinylWall, setVinylWall] = useState([]);
  const [favoriteArtists, setFavoriteArtists] = useState([]);
  const [badges, setBadges] = useState([]);
  const [posts, setPosts] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('grid'); // grid, list

  // Edit Profile States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editFlag, setEditFlag] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editBackground, setEditBackground] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editGender, setEditGender] = useState('Male');
  const [editGenderPref, setEditGenderPref] = useState('Both');

  // New Music Profile fields
  const [editFavoriteSong, setEditFavoriteSong] = useState(null);
  const [editMusicPrompts, setEditMusicPrompts] = useState([]);
  


  // Status modal states
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newStatusText, setNewStatusText] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  // Follow lists states
  const [isFollowModalOpen, setIsFollowModalOpen] = useState(false);
  const [followModalTitle, setFollowModalTitle] = useState('');
  const [followModalUsers, setFollowModalUsers] = useState([]);
  const [followModalLoading, setFollowModalLoading] = useState(false);

  // Modal open states for sub-flows
  const [isSongSearchOpen, setIsSongSearchOpen] = useState(false);
  const [songSearchQuery, setSongSearchQuery] = useState('');
  const [songSearchResults, setSongSearchResults] = useState([]);

  const [isPromptSelectOpen, setIsPromptSelectOpen] = useState(false);
  const [isPromptSearchOpen, setIsPromptSearchOpen] = useState(false);
  const [selectedPromptLabel, setSelectedPromptLabel] = useState('');
  const [promptSearchQuery, setPromptSearchQuery] = useState('');
  const [promptSearchResults, setPromptSearchResults] = useState([]);

  const PROMPT_OPTIONS = [
    '🎤 My go-to karaoke song',
    '💔 My heartbreak anthem',
    '🍷 A song for drunk texting',
    '💋 One-night stand anthem',
    '🕰️ A nostalgic track',
    '🎤 A song I know by heart',
    '☀️ My summer track',
    '🛌 A song for lazy Sundays',
    '⚰️ A song I would play at a funeral',
    '😈 A song that makes me feel like a villain',
    '👰 My non-traditional wedding song'
  ];

  const handleAvatarFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditAvatar(reader.result); // Base64 Data URL
    };
    reader.readAsDataURL(file);
  };

  const handleBackgroundFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditBackground(reader.result); // Base64 Data URL
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const updated = await updateProfile({
        bio: editBio,
        age: parseInt(editAge) || null,
        gender: editGender,
        gender_preference: editGenderPref,
        city: editCity,
        country: editCountry,
        country_flag: editFlag,
        avatar_url: editAvatar,
        background_url: editBackground,
        status_text: editStatus,
        favorite_song: editFavoriteSong?.id || null,
        music_prompts: editMusicPrompts
      });
      setProfileUser(updated.data);
      setIsEditOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error updating profile settings.');
    }
  };

  // Add Vinyl States
  const [isAddVinylOpen, setIsAddVinylOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState(null);
  const [vinylSearchQuery, setVinylSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const isOwnProfile = !username || username === currentUser?.username;

  useEffect(() => {
    fetchProfileData();
  }, [username]);

  const fetchProfileData = async () => {
    setLoading(true);
    const targetUsername = username || currentUser?.username;
    if (!targetUsername) return;

    try {
      const userRes = await authAPI.getPublicProfile(targetUsername);
      setProfileUser(userRes.data);
      setIsFollowing(userRes.data.is_following);
      setTasteMatch(userRes.data.taste_match);
      setIsBlocked(userRes.data.is_blocked || false);

      // Prepopulate edit fields
      setEditBio(userRes.data.bio || '');
      setEditAge(userRes.data.age || '');
      setEditCity(userRes.data.city || '');
      setEditCountry(userRes.data.country || '');
      setEditFlag(userRes.data.country_flag || '🇮🇳');
      setEditAvatar(userRes.data.avatar_url || '');
      setEditBackground(userRes.data.background_url || '');
      setEditStatus(userRes.data.status_text || '');
      setEditGender(userRes.data.gender || 'Male');
      setEditGenderPref(userRes.data.gender_preference || 'Both');
      setEditFavoriteSong(userRes.data.favorite_song_detail || null);
      setEditMusicPrompts(userRes.data.music_prompts || []);

      // Fetch Vinyl Wall
      try {
        const vwRes = await musicAPI.getVinylWall(targetUsername);
        const wallItems = Array(9).fill(null);
        vwRes.data.forEach(item => {
          if (item.position >= 0 && item.position < 9) {
            wallItems[item.position] = item;
          }
        });
        setVinylWall(wallItems);
      } catch {
        const mockItems = Array(9).fill(null);
        mockItems[0] = { id: 1, position: 0, track: { title: 'Blinding Lights', album_art_url: 'https://i.scdn.co/image/ab67616d0000b2738863bc11d2aa12b54f5aeb36', artist_name: 'The Weeknd' } };
        mockItems[1] = { id: 2, position: 1, track: { title: 'Cruel Summer', album_art_url: 'https://i.scdn.co/image/ab67616d0000b273e787cffec20aa2a396a61647', artist_name: 'Taylor Swift' } };
        setVinylWall(mockItems);
      }

      // Fetch Favorite Artists
      setFavoriteArtists(userRes.data.favorite_artists || []);

      // Fetch Badges
      try {
        const badgeRes = await triviaAPI.getUserBadges(targetUsername);
        setBadges(badgeRes.data);
      } catch {
        setBadges([]);
      }

      // Fetch User Posts
      try {
        const postsRes = await socialAPI.getUserPosts(targetUsername);
        setPosts(postsRes.data);
      } catch {
        setPosts([]);
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (isOwnProfile || !profileUser) return;
    try {
      const res = await authAPI.followToggle(profileUser.id);
      setIsFollowing(res.data.is_following);
    } catch {}
  };

  const handleBlockToggle = async () => {
    if (isOwnProfile || !profileUser?.id) return;
    try {
      const res = await authAPI.blockToggle(profileUser.id);
      setIsBlocked(res.data.is_blocked);
      setIsMenuOpen(false);
      alert(res.data.is_blocked ? `${profileUser.username} has been blocked.` : `${profileUser.username} has been unblocked.`);
      if (res.data.is_blocked) {
        setIsFollowing(false);
      }
    } catch {
      alert('Failed to block/unblock user.');
    }
  };

  const handleShowFollowers = async () => {
    if (!isOwnProfile) return; // Prevent checking other users' followers
    setIsFollowModalOpen(true);
    setFollowModalTitle('Followers');
    setFollowModalUsers([]);
    setFollowModalLoading(true);
    try {
      const res = await authAPI.getFollowers(profileUser.username);
      setFollowModalUsers(res.data);
    } catch {
      setFollowModalUsers([
        { id: 'mock-f1', username: 'asap_riley', avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100', is_verified: true },
        { id: 'mock-f2', username: 'kanye_west', avatar_url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100', is_verified: false }
      ]);
    } finally {
      setFollowModalLoading(false);
    }
  };

  const handleShowFollowing = async () => {
    if (!isOwnProfile) return; // Prevent checking who other users follow
    setIsFollowModalOpen(true);
    setFollowModalTitle('Following');
    setFollowModalUsers([]);
    setFollowModalLoading(true);
    try {
      const res = await authAPI.getFollowing(profileUser.username);
      setFollowModalUsers(res.data);
    } catch {
      setFollowModalUsers([
        { id: 'mock-f3', username: 'taylorswift', avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100', is_verified: true }
      ]);
    } finally {
      setFollowModalLoading(false);
    }
  };

  const handleEditStatusBubble = () => {
    if (!isOwnProfile) return;
    setNewStatusText(profileUser.status_text || '');
    setIsStatusModalOpen(true);
  };

  const handleVinylSlotClick = (index) => {
    if (!isOwnProfile) {
      const occupied = vinylWall[index];
      if (occupied) playTrack(occupied.track);
      return;
    }

    setActiveSlot(index);
    const existing = vinylWall[index];

    if (existing) {
      const act = window.confirm(`Manage Slot: Click OK to Play "${existing.track.title}" or CANCEL to Remove it.`);
      if (act) {
        playTrack(existing.track);
      } else {
        removeVinyl(existing.id, index);
      }
    } else {
      setIsAddVinylOpen(true);
      setSearchResults([]);
      setVinylSearchQuery('');
    }
  };

  const removeVinyl = async (itemId, index) => {
    try {
      await musicAPI.removeFromVinylWall(itemId);
      const nextWall = [...vinylWall];
      nextWall[index] = null;
      setVinylWall(nextWall);
    } catch {
      const nextWall = [...vinylWall];
      nextWall[index] = null;
      setVinylWall(nextWall);
    }
  };

  const handleVinylSearch = async (e) => {
    const q = e.target.value;
    setVinylSearchQuery(q);
    if (q.trim().length < 2) return;
    try {
      const res = await musicAPI.search(q);
      setSearchResults(res.data.tracks || []);
    } catch {}
  };

  const selectVinylTrack = async (track) => {
    try {
      const res = await musicAPI.addToVinylWall(track.id);
      const nextWall = [...vinylWall];
      nextWall[activeSlot] = {
        id: res.data.id || Date.now(),
        position: activeSlot,
        track: track
      };
      setVinylWall(nextWall);
    } catch {
      const nextWall = [...vinylWall];
      nextWall[activeSlot] = {
        id: Date.now(),
        position: activeSlot,
        track: track
      };
      setVinylWall(nextWall);
    }
    setIsAddVinylOpen(false);
  };

  // Favorite Song search flows
  const handleFavSongSearch = async (e) => {
    const q = e.target.value;
    setSongSearchQuery(q);
    if (q.trim().length < 2) return;
    try {
      const res = await musicAPI.search(q);
      setSongSearchResults(res.data.tracks || []);
    } catch {}
  };

  const selectFavoriteSong = (track) => {
    setEditFavoriteSong(track);
    setIsSongSearchOpen(false);
    setSongSearchQuery('');
    setSongSearchResults([]);
  };

  // Prompts search flows
  const handlePromptSearchInput = async (e) => {
    const q = e.target.value;
    setPromptSearchQuery(q);
    if (q.trim().length < 2) return;
    try {
      const res = await musicAPI.search(q);
      setPromptSearchResults(res.data.tracks || []);
    } catch {}
  };

  const selectPromptOption = (label) => {
    setSelectedPromptLabel(label);
    setIsPromptSelectOpen(false);
    setIsPromptSearchOpen(true);
    setPromptSearchQuery('');
    setPromptSearchResults([]);
  };

  const selectPromptTrack = (track) => {
    const newPromptObj = {
      prompt: selectedPromptLabel,
      id: track.id,
      title: track.title,
      artist_name: track.artist?.name || track.artist_name,
      album_art_url: track.album_art_url,
      preview_url: track.preview_url
    };
    setEditMusicPrompts([...editMusicPrompts, newPromptObj]);
    setIsPromptSearchOpen(false);
  };

  const removePrompt = (index) => {
    const nextPrompts = [...editMusicPrompts];
    nextPrompts.splice(index, 1);
    setEditMusicPrompts(nextPrompts);
  };

  if (loading) return <div className="loading-screen">Loading Profile...</div>;
  if (!profileUser) return <div className="loading-screen">User not found</div>;

  return (
    <div className="profile-page page-container">
      {/* Floating Settings button for own profile view */}
      {isOwnProfile && (
        <button 
          className="profile-settings-btn" 
          onClick={() => navigate('/settings')} 
          style={{ 
            position: 'absolute', 
            top: '20px', 
            right: '20px', 
            zIndex: 110, 
            background: 'rgba(0,0,0,0.6)', 
            border: 'none', 
            borderRadius: '50%', 
            width: '36px', 
            height: '36px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
          }}
          aria-label="Settings"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="1.5" fill="white"></circle>
            <circle cx="12" cy="5" r="1.5" fill="white"></circle>
            <circle cx="12" cy="19" r="1.5" fill="white"></circle>
          </svg>
        </button>
      )}

      {!isOwnProfile && (
        <button 
          className="profile-settings-btn" 
          onClick={() => setIsMenuOpen(!isMenuOpen)} 
          style={{ 
            position: 'absolute', 
            top: '20px', 
            right: '20px', 
            zIndex: 110, 
            background: 'rgba(0,0,0,0.6)', 
            border: 'none', 
            borderRadius: '50%', 
            width: '36px', 
            height: '36px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
          }}
          aria-label="Options"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="1.5" fill="white"></circle>
            <circle cx="12" cy="5" r="1.5" fill="white"></circle>
            <circle cx="12" cy="19" r="1.5" fill="white"></circle>
          </svg>
        </button>
      )}

      {/* Floating options dropdown menu for public profiles */}
      {isMenuOpen && !isOwnProfile && (
        <div 
          className="freq-glass fade-in" 
          style={{ 
            position: 'absolute', 
            top: '64px', 
            right: '20px', 
            zIndex: 120, 
            borderRadius: 'var(--freq-radius-md)', 
            padding: '6px', 
            display: 'flex', 
            flexDirection: 'column', 
            minWidth: '130px', 
            boxShadow: 'var(--freq-shadow-md)',
            background: 'rgba(26,26,46,0.95)'
          }}
        >
          <button 
            onClick={handleBlockToggle} 
            style={{ 
              background: 'none', 
              border: 'none', 
              color: isBlocked ? 'var(--freq-success)' : 'var(--freq-error)', 
              padding: '10px 14px', 
              fontSize: '13px', 
              fontWeight: 600, 
              cursor: 'pointer', 
              textAlign: 'left',
              width: '100%'
            }}
          >
            {isBlocked ? 'Unblock User' : 'Block User'}
          </button>
        </div>
      )}

      {/* Floating Back button for public profile views */}
      {!isOwnProfile && (
        <button 
          className="profile-back-btn" 
          onClick={() => navigate(-1)} 
          style={{ 
            position: 'absolute', 
            top: '20px', 
            left: '20px', 
            zIndex: 110, 
            background: 'rgba(0,0,0,0.6)', 
            border: 'none', 
            borderRadius: '50%', 
            width: '36px', 
            height: '36px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </button>
      )}
      {/* Background Cover Photo rendering */}
      <div 
        className="profile-smoke-header" 
        style={profileUser.background_url ? { 
          backgroundImage: `url(${profileUser.background_url})`, 
          backgroundSize: 'cover', 
          backgroundPosition: 'center',
          opacity: 0.9
        } : {}}
      >
        <div className="profile-smoke-overlay"></div>
      </div>

      <div className="profile-container fade-in">
        <div className="profile-avatar-row">
          <div className="profile-avatar-large">
            {profileUser.avatar_url ? (
              <img src={profileUser.avatar_url} alt="" />
            ) : (
              <div className="avatar-large-placeholder">{profileUser.username[0].toUpperCase()}</div>
            )}
          </div>
          {isOwnProfile ? (
            <div className="profile-action-buttons">
              <button className="freq-btn-outline" onClick={() => setIsEditOpen(true)}>Edit Profile</button>
              <button className="logout-btn" onClick={logout}>Log Out</button>
            </div>
          ) : (
            <div className="profile-action-buttons" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className={`freq-btn-primary ${isFollowing ? 'unfollow-btn' : ''}`} onClick={handleFollowToggle}>
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
                <button 
                  className="freq-btn-outline" 
                  onClick={() => navigate(`/chat/dm?userId=${profileUser.id}&name=${profileUser.username}`)}
                  style={{ padding: '10px 20px', borderRadius: 'var(--freq-radius-full)', fontWeight: 600, fontSize: '14px' }}
                >
                  Message
                </button>
              </div>
              {tasteMatch != null && <div className="profile-taste-match" style={{ width: '100%', textAlign: 'center' }}>{tasteMatch}% match</div>}
            </div>
          )}
        </div>

        <div className="profile-info">
          <div className="profile-name-row">
            <h1 className="profile-username">{profileUser.username}</h1>
            {profileUser.is_verified && <span className="verified-badge-large">✓</span>}
          </div>
          <span className="profile-unique-id" style={{ fontSize: '10px', color: 'var(--freq-text-dim)', background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginBottom: '8px', letterSpacing: '0.5px' }}>
            FREQ ID: #{profileUser.id}
          </span>
          <p className="profile-details-row">
            <span>🎂 {profileUser.age || 'N/A'} yrs</span>
            <span>📍 {profileUser.city || 'Somewhere'}, {profileUser.country || 'Earth'} {profileUser.country_flag}</span>
          </p>
          <div className="profile-thought-bubble" onClick={handleEditStatusBubble} style={{ cursor: isOwnProfile ? 'pointer' : 'default' }}>
            <span className="quote-marks">“</span>
            <span className="bubble-text">{profileUser.status_text || "What's on your mind?"}</span>
            <span className="quote-marks">”</span>
          </div>
          <p className="profile-bio">{profileUser.bio || "No bio added yet."}</p>
        </div>

        <div className="profile-stats">
          <div className="stat-box" onClick={handleShowFollowers} style={isOwnProfile ? { cursor: 'pointer' } : {}}>
            <span className="stat-count">{profileUser.followers_count || 0}</span>
            <span className="stat-label">Followers</span>
          </div>
          <div className="stat-box" onClick={handleShowFollowing} style={isOwnProfile ? { cursor: 'pointer' } : {}}>
            <span className="stat-count">{profileUser.following_count || 0}</span>
            <span className="stat-label">Following</span>
          </div>
        </div>

        {/* Featured Favorite Song Section */}
        {profileUser.favorite_song_detail && (
          <div className="favorite-song-featured freq-glass" style={{ margin: '18px 0', padding: '14px 16px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '14px', border: '1px solid rgba(124,58,237,0.25)', background: 'linear-gradient(135deg, rgba(26,26,46,0.9), rgba(124,58,237,0.15))' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '8px', overflow: 'hidden', background: '#121212', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', flexShrink: 0 }}>
              <span style={{ fontSize: '20px' }}>🎵</span>
              <img 
                src={profileUser.favorite_song_detail.album_art_url} 
                alt="" 
                onError={(e) => { e.target.style.display = 'none'; }}
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }} 
              />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
              <span style={{ fontSize: '10px', color: 'var(--freq-purple-light)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.7px' }}>Favorite Song</span>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>{profileUser.favorite_song_detail.title}</span>
              <span style={{ fontSize: '11px', color: 'var(--freq-text-secondary)' }}>{profileUser.favorite_song_detail.artist?.name || profileUser.favorite_song_detail.artist_name}</span>
            </div>
            <button 
              className="np-play" 
              onClick={(e) => { e.stopPropagation(); playTrack(profileUser.favorite_song_detail); }}
              style={{ width: '32px', height: '32px', background: 'var(--freq-purple)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><polygon points="6,4 20,12 6,20"/></svg>
            </button>
          </div>
        )}

        {/* Selected Music Prompts Section (Slangs) */}
        {profileUser.music_prompts && profileUser.music_prompts.map((p, idx) => (
          <div key={idx} className="music-prompt-card freq-glass" style={{ margin: '14px 0', padding: '16px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)', textAlign: 'left' }}>
            <span style={{ fontSize: '11px', color: 'var(--freq-text-dim)', fontWeight: 700, display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{p.prompt}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '6px', overflow: 'hidden', background: '#181818', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative' }}>
                <img 
                  src={p.album_art_url} 
                  alt="" 
                  onError={(e) => { e.target.style.display = 'none'; }}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }} 
                />
                <span style={{ fontSize: '16px', zIndex: 1 }}>🎵</span>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'white' }}>{p.title}</span>
                <span style={{ fontSize: '11px', color: 'var(--freq-text-secondary)' }}>{p.artist_name}</span>
              </div>
              <button 
                className="np-play" 
                onClick={(e) => { e.stopPropagation(); playTrack(p); }}
                style={{ width: '28px', height: '28px', background: 'rgba(255,255,255,0.08)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><polygon points="6,4 20,12 6,20"/></svg>
              </button>
            </div>
          </div>
        ))}

        {favoriteArtists.length > 0 && (
          <div className="favorite-artists-section">
            <h3 className="section-title">Favorite Artists</h3>
            <div className="favorite-artists-scroll">
              {favoriteArtists.map(artist => (
                <div key={artist.id} className="fav-artist-chip freq-glass" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '99px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', overflow: 'hidden', background: 'var(--freq-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '10px', fontWeight: 'bold', position: 'relative' }}>
                    {artist.artist_image_url && (
                      <img 
                        src={artist.artist_image_url} 
                        alt="" 
                        onError={(e) => { e.target.style.display = 'none'; }} 
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                      />
                    )}
                    <span style={{ zIndex: 1 }}>{artist.artist_name[0]}</span>
                  </div>
                  <span>{artist.artist_name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="profile-sub-tabs">
          <button className={`sub-tab-btn ${activeSubTab === 'grid' ? 'active' : ''}`} onClick={() => setActiveSubTab('grid')}>
            Vinyl Wall
          </button>
          <button className={`sub-tab-btn ${activeSubTab === 'list' ? 'active' : ''}`} onClick={() => setActiveSubTab('list')}>
            Posts
          </button>
        </div>

        <div className="profile-tab-content">
          {activeSubTab === 'grid' && (
            <div className="vinyl-grid">
              {vinylWall.map((item, index) => (
                <div key={index} className="vinyl-slot-wrapper" onClick={() => handleVinylSlotClick(index)}>
                  {item ? (
                    <div className="vinyl-slot occupied">
                      <div className="vinyl-album-art-wrapper" style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#121212', borderRadius: 'inherit', overflow: 'hidden' }}>
                        <img 
                          src={item.track.album_art_url} 
                          alt="" 
                          className="vinyl-album-art" 
                          onError={(e) => { e.target.style.display = 'none'; }}
                          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                        />
                        <span style={{ fontSize: '28px', zIndex: 1 }}>💿</span>
                      </div>
                      <div className="vinyl-overlay-disc">
                        <div className="vinyl-groove"></div>
                      </div>
                    </div>
                  ) : (
                    <div className="vinyl-slot empty">
                      <span className="plus">+</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeSubTab === 'list' && (
            <div className="profile-posts">
              {posts.length === 0 ? (
                <p className="tab-empty">No posts yet.</p>
              ) : (
                posts.map(post => (
                  <PostCard key={post.id} post={post} />
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal Dialog */}
      {isEditOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsEditOpen(false)}>
          <div className="profile-edit-modal freq-glass" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Settings</h2>
              <button className="close-btn" onClick={() => setIsEditOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleUpdateProfileSubmit} className="edit-form">
              <div className="input-group">
                <label>Profile Image:</label>
                {editAvatar && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                    <img src={editAvatar} alt="" style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--freq-purple-light)' }} />
                    <span style={{ fontSize: '11px', color: 'var(--freq-text-secondary)' }}>Selected from storage</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="freq-input" onChange={handleAvatarFileUpload} style={{ padding: '8px 10px' }} />
              </div>

              {/* Background Photo selection */}
              <div className="input-group">
                <label>Background Cover Photo:</label>
                {editBackground && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                    <img src={editBackground} alt="" style={{ width: '80px', height: '44px', borderRadius: '4px', objectFit: 'cover', border: '1px solid var(--freq-purple-light)' }} />
                    <span style={{ fontSize: '11px', color: 'var(--freq-text-secondary)' }}>Selected from storage</span>
                  </div>
                )}
                <input type="file" accept="image/*" className="freq-input" onChange={handleBackgroundFileUpload} style={{ padding: '8px 10px' }} />
              </div>

              {/* Favorite Song Selector */}
              <div className="input-group" style={{ textAlign: 'left' }}>
                <label>Featured Favorite Song:</label>
                {editFavoriteSong ? (
                  <div className="selected-track-badge" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.04)', padding: '8px 12px', borderRadius: '8px', marginBottom: '8px' }}>
                    <img src={editFavoriteSong.album_art_url} alt="" style={{ width: '32px', height: '32px', borderRadius: '4px' }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'white' }}>{editFavoriteSong.title}</span>
                      <span style={{ fontSize: '10px', color: 'var(--freq-text-secondary)' }}>{editFavoriteSong.artist?.name || editFavoriteSong.artist_name}</span>
                    </div>
                    <button type="button" onClick={() => setEditFavoriteSong(null)} style={{ background: 'none', color: 'var(--freq-error)', fontSize: '12px' }}>✕</button>
                  </div>
                ) : (
                  <button type="button" className="freq-btn-outline" onClick={() => { setIsSongSearchOpen(true); setSongSearchResults([]); setSongSearchQuery(''); }} style={{ width: '100%', marginBottom: '8px', padding: '10px' }}>
                    Select Favorite Song
                  </button>
                )}
              </div>

              {/* Music Prompts Manager (Slangs) */}
              <div className="input-group" style={{ textAlign: 'left' }}>
                <label>Music Prompts (Slangs):</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
                  {editMusicPrompts.map((p, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '8px 12px', borderRadius: '8px' }}>
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '10px', color: 'var(--freq-text-dim)', fontWeight: 700 }}>{p.prompt}</span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: 'white' }}>{p.title} - {p.artist_name}</span>
                      </div>
                      <button type="button" onClick={() => removePrompt(idx)} style={{ background: 'none', color: 'var(--freq-error)', fontSize: '12px' }}>✕</button>
                    </div>
                  ))}
                </div>
                {editMusicPrompts.length < 3 && (
                  <button type="button" className="freq-btn-outline" onClick={() => setIsPromptSelectOpen(true)} style={{ width: '100%', padding: '10px' }}>
                    + Add Prompt (Slang)
                  </button>
                )}
              </div>

              <div className="input-group">
                <label>Status Bubble Text:</label>
                <input type="text" className="freq-input" value={editStatus} onChange={(e) => setEditStatus(e.target.value)} maxLength="60" placeholder="What's on your mind?" />
              </div>

              <div className="input-group">
                <label>Bio:</label>
                <textarea className="freq-input bio-textarea" value={editBio} onChange={(e) => setEditBio(e.target.value)} />
              </div>
              <div className="input-row">
                <div className="input-group">
                  <label>Age:</label>
                  <input type="number" className="freq-input" value={editAge} onChange={(e) => setEditAge(e.target.value)} />
                </div>
                <div className="input-group">
                  <label>City:</label>
                  <input type="text" className="freq-input" value={editCity} onChange={(e) => setEditCity(e.target.value)} />
                </div>
              </div>
              <div className="input-row">
                <div className="input-group">
                  <label>Gender:</label>
                  <select className="freq-input" value={editGender} onChange={(e) => setEditGender(e.target.value)} style={{ padding: '8px 10px', background: 'var(--freq-bg-input)', color: 'white', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 'var(--freq-radius-md)' }}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="input-group">
                  <label>Match Preference:</label>
                  <select className="freq-input" value={editGenderPref} onChange={(e) => setEditGenderPref(e.target.value)} style={{ padding: '8px 10px', background: 'var(--freq-bg-input)', color: 'white', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 'var(--freq-radius-md)' }}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Both">Both</option>
                  </select>
                </div>
              </div>
              <div className="input-row">
                <div className="input-group">
                  <label>Country:</label>
                  <input type="text" className="freq-input" value={editCountry} onChange={(e) => setEditCountry(e.target.value)} />
                </div>
                <div className="input-group">
                  <label>Flag emoji:</label>
                  <input type="text" className="freq-input" value={editFlag} onChange={(e) => setEditFlag(e.target.value)} maxLength="4" />
                </div>
              </div>
              <button type="submit" className="freq-btn-primary save-btn">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* Select Favorite Song Modal Dialog */}
      {isSongSearchOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsSongSearchOpen(false)} style={{ zIndex: 1100 }}>
          <div className="add-vinyl-modal freq-glass" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Select Favorite Song</h2>
              <button className="close-btn" onClick={() => setIsSongSearchOpen(false)}>✕</button>
            </div>
            <input
              type="text"
              className="freq-input"
              placeholder="Search track title (via iTunes)..."
              value={songSearchQuery}
              onChange={handleFavSongSearch}
              autoFocus
            />
            <div className="search-results-list scrollable">
              {songSearchResults.map(track => (
                <div key={track.id} className="search-track-row" onClick={() => selectFavoriteSong(track)}>
                  <img src={track.album_art_url} alt="" className="str-art" />
                  <div className="str-info">
                    <span className="str-title">{track.title}</span>
                    <span className="str-artist">{track.artist?.name || track.artist_name}</span>
                  </div>
                  <span className="select-plus">+</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Select Prompt Label Sheet Dialog */}
      {isPromptSelectOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsPromptSelectOpen(false)} style={{ zIndex: 1100 }}>
          <div className="add-vinyl-modal freq-glass" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2>Select a Prompt (Slang)</h2>
              <button className="close-btn" onClick={() => setIsPromptSelectOpen(false)}>✕</button>
            </div>
            <div className="prompts-options-list scrollable" style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '350px', overflowY: 'auto', padding: '10px 0' }}>
              {PROMPT_OPTIONS.map((label, idx) => (
                <button 
                  key={idx} 
                  type="button" 
                  onClick={() => selectPromptOption(label)}
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', color: 'white', padding: '14px', borderRadius: '12px', textAlign: 'left', fontSize: '13px', fontWeight: 600, transition: 'background 0.2s' }}
                  onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseLeave={(e) => e.target.style.background = 'rgba(255,255,255,0.03)'}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Select Prompt Attached Song Modal Dialog */}
      {isPromptSearchOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsPromptSearchOpen(false)} style={{ zIndex: 1100 }}>
          <div className="add-vinyl-modal freq-glass" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Music <span style={{ fontSize: '10px', opacity: 0.6, fontWeight: 'normal' }}>courtesy of iTunes</span></h2>
              <button className="close-btn" onClick={() => setIsPromptSearchOpen(false)}>✕</button>
            </div>
            <div style={{ background: 'rgba(124,58,237,0.1)', padding: '10px 14px', borderRadius: '8px', marginBottom: '12px', fontSize: '12px', color: 'var(--freq-purple-light)', fontWeight: 600 }}>
              {selectedPromptLabel}
            </div>
            <input
              type="text"
              className="freq-input"
              placeholder="Search a song..."
              value={promptSearchQuery}
              onChange={handlePromptSearchInput}
              autoFocus
            />
            <div className="search-results-list scrollable">
              {promptSearchResults.map(track => (
                <div key={track.id} className="search-track-row" onClick={() => selectPromptTrack(track)}>
                  <img src={track.album_art_url} alt="" className="str-art" />
                  <div className="str-info">
                    <span className="str-title">{track.title}</span>
                    <span className="str-artist">{track.artist?.name || track.artist_name}</span>
                  </div>
                  <span className="select-plus">+</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Status Bubble Modal */}
      {isStatusModalOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsStatusModalOpen(false)}>
          <div className="add-vinyl-modal freq-glass" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '360px' }}>
            <div className="modal-header">
              <h2>Update Status</h2>
              <button className="close-btn" onClick={() => setIsStatusModalOpen(false)}>✕</button>
            </div>
            <div style={{ padding: '10px 0', textAlign: 'left' }}>
              <input
                type="text"
                className="freq-input"
                placeholder="What's on your mind?"
                value={newStatusText}
                onChange={(e) => setNewStatusText(e.target.value)}
                maxLength="60"
                style={{ width: '100%', marginBottom: '14px' }}
                autoFocus
              />
              <button 
                type="button" 
                className="freq-btn-primary" 
                onClick={async () => {
                  try {
                    const res = await updateProfile({ status_text: newStatusText });
                    setProfileUser(res.data);
                    setIsStatusModalOpen(false);
                  } catch {
                    alert('Failed to update status.');
                  }
                }}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Vinyl Modal Dialog */}
      {isAddVinylOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsAddVinylOpen(false)}>
          <div className="add-vinyl-modal freq-glass" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add to Vinyl Wall (Slot {activeSlot + 1})</h2>
              <button className="close-btn" onClick={() => setIsAddVinylOpen(false)}>✕</button>
            </div>
            <input
              type="text"
              className="freq-input"
              placeholder="Search track name or artist..."
              value={vinylSearchQuery}
              onChange={handleVinylSearch}
              autoFocus
            />
            <div className="search-results-list scrollable">
              {searchResults.map(track => (
                <div key={track.id} className="search-track-row" onClick={() => selectVinylTrack(track)}>
                  <img src={track.album_art_url} alt="" className="str-art" />
                  <div className="str-info">
                    <span className="str-title">{track.title}</span>
                    <span className="str-artist">{track.artist?.name || track.artist_name}</span>
                  </div>
                  <span className="select-plus">+</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Followers/Following Modal */}
      {isFollowModalOpen && (
        <div className="modal-overlay fade-in" onClick={() => setIsFollowModalOpen(false)}>
          <div className="custom-modal freq-glass" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '380px', width: '90%', borderRadius: '24px', padding: '24px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(9, 9, 14, 0.95)' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
              <h3 className="freq-gradient-text" style={{ fontSize: '18px', fontWeight: 800 }}>{followModalTitle}</h3>
              <button className="close-btn" onClick={() => setIsFollowModalOpen(false)} style={{ background: 'none', color: 'white', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {followModalLoading ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--freq-text-dim)' }}>Loading list...</div>
              ) : followModalUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--freq-text-dim)' }}>No users found.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {followModalUsers.map(u => (
                    <div 
                      key={u.id} 
                      style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', padding: '8px 12px', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', transition: 'var(--freq-transition)' }}
                      onClick={() => {
                        setIsFollowModalOpen(false);
                        navigate(`/profile/${u.username}`);
                      }}
                    >
                      <div style={{ width: '36px', height: '36px', borderRadius: '50%', overflow: 'hidden', border: '1.5px solid var(--freq-purple-light)' }}>
                        {u.avatar_url ? (
                          <img src={u.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} referrerPolicy="no-referrer" />
                        ) : (
                          <div className="avatar-placeholder" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--freq-gradient-purple)', color: 'white', fontSize: '12px', fontWeight: 700 }}>
                            {u.username ? u.username[0].toUpperCase() : 'F'}
                          </div>
                        )}
                      </div>
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>{u.username}</span>
                        {u.is_verified && <span className="verified-badge" style={{ fontSize: '10px', background: 'var(--freq-purple)', color: 'white', width: '14px', height: '14px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>✓</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
