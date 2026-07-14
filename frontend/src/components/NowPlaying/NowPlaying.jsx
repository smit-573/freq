import { useState } from 'react';
import { usePlayback } from '../../context/PlaybackContext';
import './NowPlaying.css';

const NowPlaying = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    pauseTrack,
    resumeTrack,
    seek,
    playNext,
    playPrevious,
  } = usePlayback();

  const [isExpanded, setIsExpanded] = useState(false);

  // If no track has been loaded yet, do not show the bar
  if (!currentTrack) return null;

  const handlePlayPause = (e) => {
    e.stopPropagation();
    if (isPlaying) {
      pauseTrack();
    } else {
      resumeTrack();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleSeekChange = (e) => {
    seek(parseFloat(e.target.value));
  };

  return (
    <>
      {/* Mini Bar Player */}
      <div className="now-playing" onClick={() => setIsExpanded(true)}>
        <div className="np-left">
          <div className="np-art" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#121212', borderRadius: '50%', overflow: 'hidden', width: '40px', height: '40px', flexShrink: 0 }}>
            <span style={{ fontSize: '18px', zIndex: 1 }}>🎵</span>
            <img 
              src={currentTrack.album_art_url || ''} 
              alt="" 
              onError={(e) => { e.target.style.display = 'none'; }}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
            />
          </div>
          <div className="np-waveform">
            {[...Array(4)].map((_, i) => (
              <span key={i} className={`wave-bar ${isPlaying ? 'animate' : ''}`} style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
        <div className="np-info">
          <span className="np-title">{currentTrack.title}</span>
          <span className="np-artist">{currentTrack.artist_name || currentTrack.artist?.name}</span>
        </div>
        <button className="np-play" onClick={handlePlayPause} aria-label="Play/Pause">
          {isPlaying ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><polygon points="5,3 19,12 5,21"/></svg>
          )}
        </button>
      </div>

      {/* Expanded Player Sheet Modal */}
      {isExpanded && (
        <div className="expanded-player-overlay fade-in" onClick={() => setIsExpanded(false)}>
          <div className="expanded-player freq-glass" onClick={(e) => e.stopPropagation()}>
            <button className="player-close-btn" onClick={() => setIsExpanded(false)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M19 9l-7 7-7-7"/></svg>
            </button>

            <div className="player-disc-container">
              <div className={`player-disc ${isPlaying ? 'spinning' : ''}`}>
                <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#121212' }}>
                  <span style={{ fontSize: '72px', zIndex: 1 }}>💿</span>
                  <img 
                    src={currentTrack.album_art_url || ''} 
                    alt="" 
                    className="player-art" 
                    onError={(e) => { e.target.style.display = 'none'; }}
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                  />
                </div>
                <div className="player-center-hole"></div>
              </div>
            </div>

            <div className="player-meta">
              <h2 className="player-title">{currentTrack.title}</h2>
              <p className="player-artist">{currentTrack.artist_name || currentTrack.artist?.name}</p>
            </div>

            <div className="player-scrubber-box">
              <input
                type="range"
                className="player-scrubber"
                min="0"
                max={duration || 30}
                step="0.1"
                value={currentTime}
                onChange={handleSeekChange}
              />
              <div className="player-times">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="player-controls">
              <button className="p-control-btn secondary" onClick={playPrevious}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M19 20L9 12l10-8v16zM5 19V5"/></svg>
              </button>
              <button className="p-control-btn play-pause-main" onClick={handlePlayPause}>
                {isPlaying ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="black"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="black"><polygon points="5,3 19,12 5,21"/></svg>
                )}
              </button>
              <button className="p-control-btn secondary" onClick={playNext}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M5 4l10 8-10 8V4zM19 5v14"/></svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default NowPlaying;
