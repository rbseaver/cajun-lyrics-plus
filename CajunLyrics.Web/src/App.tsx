import './index.css';
import { HomePage } from './components/HomePage';
import { ChangelogPage } from './components/ChangelogPage';
import { Resources } from './components/Resources';

const pages = {
  '/': HomePage,
  '/changelog': ChangelogPage,
  '/resources': Resources,
} as const;

const navItems = [
  { path: '/', label: 'Home' },
  { path: '/resources', label: 'Resources' },
] as const;

type PagePath = keyof typeof pages;

// Pathname routing without a router library: normalize trailing slashes and
// case, look the path up in `pages`, and fall back to home for anything else.
const resolvePath = (pathname: string): PagePath => {
  const normalized =
    pathname === '/' ? pathname : pathname.replace(/\/+$/, '').toLowerCase();
  return normalized in pages ? (normalized as PagePath) : '/';
};

function App() {
  const appVersion = import.meta.env.VITE_APP_VERSION ?? 'development';
  const path = resolvePath(window.location.pathname);
  const Page = pages[path];
  const isHomePage = path === '/';

  return (
    <div className="app">
      <header className="app-header">
        <a href="/" className="app-header__logo" aria-label="FrancoLyrics home">
          <svg
            className="app-header__logo-icon"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
          {isHomePage ? (
            <h1 className="app-header__title">FrancoLyrics</h1>
          ) : (
            <span className="app-header__title">FrancoLyrics</span>
          )}
        </a>
        <nav className="app-nav" aria-label="Site">
          <ul className="app-nav__list">
            {navItems.map((item) => (
              <li key={item.path} className="app-nav__item">
                <a
                  className="app-nav__link"
                  href={item.path}
                  aria-current={path === item.path ? 'page' : undefined}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="app-header__subtitle">
          Lyrics from French North America
        </p>
      </header>

      <Page />

      <footer className="app-footer">
        <p>
          Powered by{' '}
          <a href="https://www.cajunlyrics.com" target="_blank" rel="noopener noreferrer">
            CajunLyrics.com
          </a>
        </p>
        <a className="app-footer__version" href="/changelog">
          Version {appVersion}
        </a>
      </footer>
    </div>
  );
}

export default App;
