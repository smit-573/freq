import { createContext, useContext, useState, useEffect, useRef } from 'react';

const PlaybackContext = createContext(null);

export const PlaybackProvider = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [trackQueue, setTrackQueue] = useState([]);
  const audioRef = useRef(null);

  // Refs to prevent stale closures inside event listeners
  const queueRef = useRef([]);
  const currentTrackRef = useRef(null);

  // References to log listening play time details
  const playStartTimeRef = useRef(null);
  const accumulatedTimeRef = useRef(0);

  // Sync state with refs so listeners can access the latest state
  useEffect(() => {
    queueRef.current = trackQueue;
  }, [trackQueue]);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      reportListeningDuration();
    };
  }, []);

  const reportListeningDuration = async (trackIdReport = currentTrack?.id) => {
    if (!trackIdReport) return;
    
    let elapsed = 0;
    if (playStartTimeRef.current) {
      elapsed = Date.now() - playStartTimeRef.current;
    }
    const totalMs = accumulatedTimeRef.current + elapsed;
    const durationSec = Math.round(totalMs / 1000);
    
    if (durationSec > 0) {
      try {
        const { socialAPI } = await import('../services/api');
        await socialAPI.logListening(trackIdReport, durationSec);
      } catch (err) {
        console.error('Error logging listening duration:', err);
      }
    }
    
    // Reset tracker fields for subsequent queries
    accumulatedTimeRef.current = 0;
    playStartTimeRef.current = null;
  };

  const playTrack = (track, queue = []) => {
    if (!track) return;

    // Report accumulated listening duration of the previous track before swapping
    if (currentTrackRef.current) {
      reportListeningDuration(currentTrackRef.current.id);
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    setCurrentTrack(track);
    currentTrackRef.current = track;
    setIsPlaying(true);
    setCurrentTime(0);

    const nextQueue = queue && queue.length > 0 ? queue : [track];
    setTrackQueue(nextQueue);
    queueRef.current = nextQueue;

    // Track play session timing
    playStartTimeRef.current = Date.now();
    accumulatedTimeRef.current = 0;

    const url = track.preview_url || 'https://p.scdn.co/mp3-preview/dbcb07ae25f4fb49df7d8be7ea5f6b8b0e8c8a1d';
    const audio = new Audio(url);
    audioRef.current = audio;

    audio.play().catch((err) => {
      console.warn('Audio play failed:', err);
      setIsPlaying(false);
      playStartTimeRef.current = null;
    });

    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration || 30); // fallback 30s
    });

    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      setCurrentTime(0);
      reportListeningDuration(track.id);
      
      // Auto play next track in queue!
      playNext();
    });
  };

  const playNext = () => {
    const queue = queueRef.current;
    const current = currentTrackRef.current;
    if (queue.length === 0 || !current) return;
    const currentIndex = queue.findIndex(t => t.id === current.id);
    if (currentIndex !== -1 && currentIndex < queue.length - 1) {
      playTrack(queue[currentIndex + 1], queue);
    } else {
      // Loop back to beginning
      playTrack(queue[0], queue);
    }
  };

  const playPrevious = () => {
    const queue = queueRef.current;
    const current = currentTrackRef.current;
    if (queue.length === 0 || !current) return;
    const currentIndex = queue.findIndex(t => t.id === current.id);
    if (currentIndex > 0) {
      playTrack(queue[currentIndex - 1], queue);
    } else {
      // Loop back to end
      playTrack(queue[queue.length - 1], queue);
    }
  };

  const pauseTrack = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      // Log active duration on pause
      if (currentTrackRef.current) {
        reportListeningDuration(currentTrackRef.current.id);
      }
    }
  };

  const resumeTrack = () => {
    if (audioRef.current && currentTrackRef.current) {
      audioRef.current.play().catch(() => setIsPlaying(false));
      setIsPlaying(true);
      // Restart session timer
      playStartTimeRef.current = Date.now();
    }
  };

  const seek = (time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  return (
    <PlaybackContext.Provider
      value={{
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        trackQueue,
        playTrack,
        pauseTrack,
        resumeTrack,
        seek,
        playNext,
        playPrevious,
      }}
    >
      {children}
    </PlaybackContext.Provider>
  );
};

export const usePlayback = () => {
  const ctx = useContext(PlaybackContext);
  if (!ctx) throw new Error('usePlayback must be used within PlaybackProvider');
  return ctx;
};
