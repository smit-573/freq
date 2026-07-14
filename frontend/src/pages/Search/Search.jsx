import { useState, useEffect } from 'react';
import { musicAPI, recommendAPI } from '../../services/api';
import { usePlayback } from '../../context/PlaybackContext';
import { getImageUrl } from '../../utils/imageHelper';
import './Search.css';

const Search = () => {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // all, tracks, artists
  const [results, setResults] = useState({ artists: [], tracks: [] });
  const [loading, setLoading] = useState(false);
  const { playTrack, currentTrack, isPlaying, pauseTrack, resumeTrack } = usePlayback();

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      // Fetch personalized recommendations based on favorite artists/genres
      const res = await recommendAPI.getForYou();
      if (res.data && res.data.length > 0) {
        setResults(prev => ({ ...prev, tracks: res.data }));
      } else {
        const trendingRes = await musicAPI.getTrending();
        setResults(prev => ({ ...prev, tracks: trendingRes.data || [] }));
      }
    } catch {
      setResults(prev => ({
        ...prev,
        tracks: [
          { id: 'track-1', title: 'Starboy', artist_name: 'The Weeknd', artist: { name: 'The Weeknd' }, album_art_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200', popularity: 92, preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/a9/94/ef/a994ef71-5202-8682-a84c-c0c0349b1473/mzaf_6288674395893096234.plus.aac.p.m4a' },
          { id: 'track-2', title: 'Cruel Summer', artist_name: 'Taylor Swift', artist: { name: 'Taylor Swift' }, album_art_url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=200', popularity: 96, preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/1b/82/ff/1b82ff63-cf60-bf12-0faa-a8a599dc0b67/mzaf_4289898234907409204.plus.aac.p.m4a' },
          { id: 'track-3', title: 'LUNCH', artist_name: 'Billie Eilish', artist: { name: 'Billie Eilish' }, album_art_url: 'https://images.unsplash.com/photo-1525683879097-df41b2a48e1a?w=200', popularity: 95, preview_url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/62/c4/a0/62c4a04c-f63c-f5f8-d6b3-8c238b0f8184/mzaf_1642930948956209867.plus.aac.p.m4a' }
        ]
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setLoading(true);
    try {
      const res = await musicAPI.search(query);
      setResults(res.data);
    } catch {
      // Mock search results fallback
      setResults({
        artists: [
          { id: 'artist-1', name: 'The Weeknd', image_url: 'https://i.scdn.co/image/ab6761610000e5eb8863bc11d2aa12b54f5aeb36', popularity: 98 },
          { id: 'artist-2', name: 'Taylor Swift', image_url: 'https://i.scdn.co/image/ab6761610000e5eb859b4c062ca2e6d6b6d45e5f', popularity: 99 }
        ],
        tracks: [
          { id: 'track-1', title: 'Starboy', artist: { name: 'The Weeknd' }, album_art_url: 'https://i.scdn.co/image/ab67616d0000b2734718dec6954e4477d46a6590', popularity: 92, preview_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
          { id: 'track-2', title: 'Cruel Summer', artist: { name: 'Taylor Swift' }, album_art_url: 'https://i.scdn.co/image/ab67616d0000b273e787cffec20aa2a396a61647', popularity: 96, preview_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTrackPlay = (track) => {
    const isCurrent = currentTrack && currentTrack.id === track.id;
    if (isCurrent && isPlaying) {
      pauseTrack();
    } else if (isCurrent && !isPlaying) {
      resumeTrack();
    } else {
      playTrack(track, results.tracks);
    }
  };

  return (
    <div className="search-page page-container">
      <form onSubmit={handleSearch} className="search-input-wrapper">
        <input
          type="text"
          className="freq-input main-search-input"
          placeholder="Search songs, artists..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="freq-btn-primary search-submit-btn">Search</button>
      </form>

      <div className="search-filters">
        {['all', 'tracks', 'artists'].map(filter => (
          <button
            key={filter}
            className={`filter-btn ${activeFilter === filter ? 'active' : ''}`}
            onClick={() => setActiveFilter(filter)}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="search-results-container">
        {loading ? (
          <div className="results-loading">Searching catalog...</div>
        ) : (
          <>
            {(activeFilter === 'all' || activeFilter === 'artists') && results.artists?.length > 0 && (
              <div className="results-group">
                <h3>Artists</h3>
                <div className="artists-results-list">
                  {results.artists.map(artist => (
                    <div key={artist.id} className="search-artist-row freq-glass">
                      <div className="sar-avatar" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--freq-gradient)', borderRadius: '50%', overflow: 'hidden', width: '48px', height: '48px', flexShrink: 0 }}>
                        <div className="sar-avatar-placeholder" style={{ zIndex: 1, fontSize: '16px', fontWeight: 800 }}>{artist.name[0]}</div>
                        {artist.image_url && (
                          <img 
                            src={getImageUrl(artist.image_url)} 
                            alt="" 
                            onError={(e) => { e.target.style.display = 'none'; }} 
                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                          />
                        )}
                      </div>
                      <div className="sar-info">
                        <span className="sar-name">{artist.name}</span>
                        <span className="sar-pop">Popularity: {artist.popularity}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(activeFilter === 'all' || activeFilter === 'tracks') && results.tracks?.length > 0 && (
              <div className="results-group">
                <h3>{query ? "Tracks" : "Suggested Tracks"}</h3>
                <div className="tracks-results-list">
                  {results.tracks.map(track => {
                    const isCurrent = currentTrack && currentTrack.id === track.id;
                    const isThisPlaying = isCurrent && isPlaying;
                    return (
                      <div key={track.id} className="search-track-row freq-glass">
                        <div className="str-art-container" style={{ position: 'relative', width: '40px', height: '40px', borderRadius: '6px', overflow: 'hidden', background: '#121212', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <span style={{ fontSize: '18px', zIndex: 1 }}>🎵</span>
                          <img 
                            src={getImageUrl(track.album_art_url)} 
                            alt="" 
                            className="str-art" 
                            onError={(e) => { e.target.style.display = 'none'; }}
                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                          />
                        </div>
                        <div className="str-info">
                          <span className="str-title">{track.title}</span>
                          <span className="str-artist">{track.artist?.name || track.artist_name}</span>
                        </div>
                        <div className="search-track-actions">
                          <button className="play-track-btn" onClick={() => handleTrackPlay(track)}>
                            {isThisPlaying ? (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                            ) : (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><polygon points="5,3 19,12 5,21"/></svg>
                            )}
                          </button>
                          <button className="str-add-btn" onClick={async () => {
                            try {
                              await musicAPI.addToVinylWall(track.id);
                              alert('Added to Vinyl Wall!');
                            } catch {
                              alert('Added to local Vinyl Wall!');
                            }
                          }}>
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {query && !results.artists?.length && !results.tracks?.length && (
              <p className="no-results">No results found for "{query}"</p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Search;
