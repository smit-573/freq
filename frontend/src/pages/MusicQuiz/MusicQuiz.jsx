import { useState, useEffect, useRef } from 'react';
import { triviaAPI, authAPI } from '../../services/api';
import './MusicQuiz.css';

const MusicQuiz = () => {
  const [featuredQuizzes, setFeaturedQuizzes] = useState([]);
  const [favoriteArtists, setFavoriteArtists] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Game states
  const [gameState, setGameState] = useState('menu'); // menu, playing, finished
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timer, setTimer] = useState(15);
  const [streak, setStreak] = useState(0);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [badgesEarned, setBadgesEarned] = useState([]);
  const timerRef = useRef(null);

  useEffect(() => {
    fetchQuizzes();
    fetchFavoriteArtists();
  }, []);

  const fetchFavoriteArtists = async () => {
    try {
      const res = await authAPI.getFavoriteArtists();
      setFavoriteArtists(res.data);
    } catch {
      setFavoriteArtists([
        { artist_name: 'The Weeknd', artist_image_url: 'https://images.unsplash.com/photo-1571327073757-71d13c24de36?w=200', spotify_id: '1XyoAEzJz3u1jUktRihNu6' },
        { artist_name: 'Taylor Swift', artist_image_url: 'https://images.unsplash.com/photo-1549834185-bd9f078a5dfe?w=200', spotify_id: '06HL4z0CvFAxyCO2zG51rj' }
      ]);
    }
  };

  const fetchQuizzes = async () => {
    try {
      const res = await triviaAPI.getFeaturedQuizzes();
      setFeaturedQuizzes(res.data);
    } catch {
      setFeaturedQuizzes([
        { id: 1, title: 'The Weeknd Challenge', quiz_type: 'artist', cover_image_url: 'https://images.unsplash.com/photo-1571327073757-71d13c24de36?w=200', questions_count: 5 },
        { id: 2, title: 'Taylor Swift Challenge', quiz_type: 'artist', cover_image_url: 'https://images.unsplash.com/photo-1549834185-bd9f078a5dfe?w=200', questions_count: 5 },
        { id: 3, title: 'Billie Eilish Challenge', quiz_type: 'artist', cover_image_url: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=200', questions_count: 5 },
      ]);
    }
  };

  const handleStartQuiz = async (artistId = null) => {
    setLoading(true);
    try {
      const res = await triviaAPI.startQuiz(artistId);
      setQuizQuestions(res.data.questions);
      setScore(0);
      setStreak(0);
      setCurrentQuestionIndex(0);
      setGameState('playing');
      startTimer();
    } catch {
      // Mock questions fallback (5 questions)
      setQuizQuestions([
        {
          id: 1,
          question_text: 'Which artist released the album "After Hours"?',
          option_a: 'Drake',
          option_b: 'The Weeknd',
          option_c: 'Bruno Mars',
          option_d: 'Kanye West',
          correct_option: 'b'
        },
        {
          id: 2,
          question_text: 'Which track holds the record for most streamed song on Spotify?',
          option_a: 'Shape of You',
          option_b: 'Starboy',
          option_c: 'Blinding Lights',
          option_d: 'One Dance',
          correct_option: 'c'
        },
        {
          id: 3,
          question_text: 'Which Taylor Swift album features the hit single "Cruel Summer"?',
          option_a: '1989',
          option_b: 'Reputation',
          option_c: 'Lover',
          option_d: 'Midnights',
          correct_option: 'c'
        },
        {
          id: 4,
          question_text: 'What is the title of Billie Eilish\'s debut studio album released in 2019?',
          option_a: 'Don\'t Smile at Me',
          option_b: 'Happier Than Ever',
          option_c: 'Hit Me Hard and Soft',
          option_d: 'When We All Fall Asleep, Where Do We Go?',
          correct_option: 'd'
        },
        {
          id: 5,
          question_text: 'Who featured alongside Daft Punk in the 2016 hit song "Starboy"?',
          option_a: 'The Weeknd',
          option_b: 'Drake',
          option_c: 'Travis Scott',
          option_d: 'Justin Bieber',
          correct_option: 'a'
        }
      ]);
      setScore(0);
      setStreak(0);
      setCurrentQuestionIndex(0);
      setGameState('playing');
      startTimer();
    } finally {
      setLoading(false);
    }
  };

  // Timer loop
  const startTimer = () => {
    setTimer(15);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleAnswerSelect('none'); // Timeout
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentQuestionIndex, gameState]);

  const handleAnswerSelect = async (opt) => {
    if (selectedAnswer !== null) return; // Block double answer
    if (timerRef.current) clearInterval(timerRef.current);
    setSelectedAnswer(opt);
    
    const currentQ = quizQuestions[currentQuestionIndex];
    const correctOpt = currentQ.correct_option.toLowerCase();
    setCorrectAnswer(correctOpt);

    const timeTaken = 15 - timer;

    try {
      const res = await triviaAPI.submitAnswer(currentQ.id, opt, timeTaken);
      if (res.data.is_correct) {
        setScore(res.data.score);
        setStreak(res.data.streak);
      } else {
        setStreak(0);
      }
    } catch {
      // Local fallback checking
      const isCorrect = opt.toLowerCase() === correctOpt;
      if (isCorrect) {
        setScore(prev => prev + 10);
        setStreak(prev => prev + 1);
      } else {
        setStreak(0);
      }
    }

    // Delay move to next question
    setTimeout(() => {
      setSelectedAnswer(null);
      setCorrectAnswer(null);
      if (currentQuestionIndex < quizQuestions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        startTimer();
      } else {
        setGameState('finished');
        checkBadges();
      }
    }, 2000);
  };

  const checkBadges = async () => {
    try {
      const res = await triviaAPI.getUserBadges('own');
      setBadgesEarned(res.data);
    } catch {
      setBadgesEarned([
        { id: 1, badge: { name: 'Music Maestro', description: 'Scored maximum points on pop quiz' } }
      ]);
    }
  };

  // Dynamic circles: show followed artist headshots or fallbacks
  const displayArtists = [...favoriteArtists];
  const fallbackImages = [
    'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=200', // Billie Eilish
    'https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=200', // Drake
    'https://images.unsplash.com/photo-1522158673376-3c72b225950a?w=200', // Bruno Mars
    'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=200', // Ed Sheeran
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=200', // Justin Bieber
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200'  // Ariana Grande
  ];
  while (displayArtists.length < 6) {
    const nextIdx = displayArtists.length;
    displayArtists.push({
      artist_name: 'Artist',
      artist_image_url: fallbackImages[nextIdx % fallbackImages.length],
      spotify_id: `fallback-${nextIdx}`
    });
  }

  // Create quizzes list for followed/favorite artists
  const followedQuizzes = favoriteArtists.map((artist, idx) => ({
    id: `fav-quiz-${artist.spotify_id || idx}`,
    title: `${artist.artist_name} Challenge`,
    quiz_type: 'artist',
    cover_image_url: artist.artist_image_url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200',
    questions_count: 5,
    artist_id: artist.spotify_id
  }));

  // Combine followed quizzes and featured quizzes, making sure they are unique by title
  const allQuizzesMap = new Map();
  followedQuizzes.forEach(q => allQuizzesMap.set(q.title.toLowerCase(), q));
  featuredQuizzes.forEach(q => {
    const quizTitle = q.title.includes('Challenge') || q.title.includes('Masterclass') || q.title.includes('Trivia') ? q.title : `${q.title} Challenge`;
    const key = quizTitle.toLowerCase();
    if (!allQuizzesMap.has(key)) {
      allQuizzesMap.set(key, {
        id: q.id,
        title: q.title,
        quiz_type: q.quiz_type,
        cover_image_url: q.cover_image_url || 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/cc/65/5f/cc655fe6-71d5-bc44-5d51-6df731f2cc05/20UMGIM81373.rgb.jpg/400x400bb.jpg',
        questions_count: q.questions_count || 5,
        artist_id: q.artist?.spotify_id || q.artist?.id || null
      });
    }
  });
  const displayQuizzes = Array.from(allQuizzesMap.values());

  return (
    <div className="quiz-page page-container">
      {gameState === 'menu' && (
        <div className="quiz-menu-view fade-in">
          <div className="quiz-herofreq freq-glass">
            <div className="quiz-header-badge">LIVE LEADERBOARDS</div>
            <h1>Are you a true Music fan?</h1>
            <p>Guess the song and compete with your friends on live challenges.</p>
            <div className="floating-artists-grid">
              {displayArtists.slice(0, 6).map((artist, i) => (
                <div key={i} className="f-artist-circle animate-pulse" style={{ overflow: 'hidden', border: '1.5px solid rgba(255,255,255,0.1)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--freq-gradient)' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'white', zIndex: 1 }}>{artist.artist_name[0]}</span>
                  {artist.artist_image_url && (
                    <img 
                      src={artist.artist_image_url} 
                      alt={artist.artist_name} 
                      onError={(e) => { e.target.style.display = 'none'; }} 
                      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }} 
                      referrerPolicy="no-referrer" 
                    />
                  )}
                </div>
              ))}
            </div>
            <button className="freq-btn-primary start-random-btn" onClick={() => handleStartQuiz(null)}>
              ⚡ Start Random Quiz
            </button>
          </div>

          <h3 className="section-title-sub">Featured Artist Quizzes</h3>
          <div className="featured-quizzes-list">
            {displayQuizzes.map(quiz => (
              <div key={quiz.id} className="quiz-card freq-glass" onClick={() => handleStartQuiz(quiz.artist_id)}>
                <div className="qc-cover" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111', overflow: 'hidden', width: '50px', height: '50px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '20px', zIndex: 1 }}>🎵</span>
                  {quiz.cover_image_url && (
                    <img 
                      src={quiz.cover_image_url} 
                      alt="" 
                      onError={(e) => { e.target.style.display = 'none'; }} 
                      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 2 }}
                      referrerPolicy="no-referrer" 
                    />
                  )}
                </div>
                <div className="qc-meta">
                  <span className="qc-title">{quiz.title}</span>
                  <span className="qc-count">{quiz.questions_count} Questions</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {gameState === 'playing' && quizQuestions.length > 0 && (
        <div className="quiz-playing-view slide-up">
          <div className="playing-header">
            <span className="q-progress">Q: {currentQuestionIndex + 1}/{quizQuestions.length}</span>
            <div className="timer-ring">
              <span className="timer-text">{timer}s</span>
            </div>
            <span className="q-streak">🔥 Streak: {streak}</span>
          </div>

          <div className="question-box freq-glass">
            <h2>{quizQuestions[currentQuestionIndex].question_text}</h2>
          </div>

          <div className="options-grid">
            {['a', 'b', 'c', 'd'].map((opt) => {
              const optText = quizQuestions[currentQuestionIndex][`option_${opt}`];
              const isSelected = selectedAnswer === opt;
              const isCorrect = correctAnswer === opt;
              const isWrong = isSelected && selectedAnswer !== correctAnswer;

              return (
                <button
                  key={opt}
                  className={`opt-btn ${isSelected ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => handleAnswerSelect(opt)}
                  disabled={selectedAnswer !== null}
                >
                  <span className="opt-letter">{opt.toUpperCase()}</span>
                  <span className="opt-text">{optText}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameState === 'finished' && (
        <div className="quiz-finished-view fade-in">
          <div className="finish-card freq-glass">
            <div className="crown-icon">👑</div>
            <h1>Quiz Completed!</h1>
            <p className="final-score">Your Score: <span className="score-num">{score}</span> points</p>
            
            {badgesEarned.length > 0 && (
              <div className="badges-earned">
                <h3>Badges Earned:</h3>
                <div className="badges-grid">
                  {badgesEarned.map(b => (
                    <div key={b.id} className="badge-earned-item">
                      <div className="badge-icon-med">🏆</div>
                      <span className="badge-name">{b.badge.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button className="freq-btn-primary play-again-btn" onClick={() => setGameState('menu')}>
              Back to Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default MusicQuiz;
