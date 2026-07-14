import { useLocation, useNavigate } from 'react-router-dom';
import './BottomNav.css';

const tabs = [
  { path: '/', icon: 'globe', label: 'Discover' },
  { path: '/community', icon: 'matches', label: 'Matches' },
  { path: '/search', icon: 'search', label: 'Search' },
  { path: '/quiz', icon: 'music', label: 'Quiz' },
  { path: '/profile', icon: 'profile', label: 'Profile' },
];

const icons = {
  globe: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z" />
    </svg>
  ),
  matches: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="9" width="12" height="12" rx="2" ry="2" />
      <path d="M9 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2" />
    </svg>
  ),
  search: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  music: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  ),
  profile: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
};

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Custom matching logic for tabs activation
  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="bottom-nav freq-glass">
      {tabs.map(tab => (
        <button key={tab.path} className={`nav-tab ${isActive(tab.path) ? 'active' : ''}`} onClick={() => navigate(tab.path)}>
          <span className="nav-icon">{icons[tab.icon]}</span>
        </button>
      ))}
    </nav>
  );
};
export default BottomNav;
