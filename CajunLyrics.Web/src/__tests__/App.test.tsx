import { render, screen, within } from '@testing-library/react';
import App from '../App';
import { useLyricSearch } from '../hooks/useLyricSearch';

vi.mock('../hooks/useLyricSearch', () => ({
  useLyricSearch: vi.fn(),
}));

const mockIdleSearch = () => {
  vi.mocked(useLyricSearch).mockReturnValue({
    status: 'idle',
    result: null,
    results: [],
    errorMessage: null,
    search: vi.fn(),
    searchResults: vi.fn(),
    selectResult: vi.fn(),
    reset: vi.fn(),
  });
};

const expectSiteNav = (currentPage?: 'Home' | 'Resources') => {
  const header = screen.getByRole('banner');
  const nav = within(header).getByRole('navigation', { name: 'Site' });
  expect(within(nav).getAllByRole('link')).toHaveLength(2);
  const homeLink = within(nav).getByRole('link', { name: 'Home' });
  const resourcesLink = within(nav).getByRole('link', { name: 'Resources' });
  expect(homeLink).toHaveAttribute('href', '/');
  expect(resourcesLink).toHaveAttribute('href', '/resources');
  if (currentPage === 'Home') {
    expect(homeLink).toHaveAttribute('aria-current', 'page');
    expect(resourcesLink).not.toHaveAttribute('aria-current');
  } else if (currentPage === 'Resources') {
    expect(resourcesLink).toHaveAttribute('aria-current', 'page');
    expect(homeLink).not.toHaveAttribute('aria-current');
  } else {
    expect(homeLink).not.toHaveAttribute('aria-current');
    expect(resourcesLink).not.toHaveAttribute('aria-current');
  }
};

describe('App', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/');
    vi.unstubAllEnvs();
  });

  it('renders the empty state when the app is idle', () => {
    vi.mocked(useLyricSearch).mockReturnValue({
      status: 'idle',
      result: null,
      results: [],
      errorMessage: null,
      search: vi.fn(),
      searchResults: vi.fn(),
      selectResult: vi.fn(),
      reset: vi.fn(),
    });

    render(<App />);

    expect(screen.getByLabelText(/welcome message/i)).toBeInTheDocument();
    expect(screen.getByText(/find your lyrics/i)).toBeInTheDocument();
  });

  it('links the footer version to the standalone changelog page', () => {
    const version = '1.5.4+sha.0123456789abcdef0123456789abcdef01234567';
    vi.stubEnv('VITE_APP_VERSION', version);
    vi.mocked(useLyricSearch).mockReturnValue({
      status: 'idle',
      result: null,
      results: [],
      errorMessage: null,
      search: vi.fn(),
      searchResults: vi.fn(),
      selectResult: vi.fn(),
      reset: vi.fn(),
    });

    render(<App />);

    expect(screen.getByRole('link', { name: `Version ${version}` })).toHaveAttribute(
      'href',
      '/changelog',
    );
    expect(screen.queryByRole('heading', { name: /^1\.6\.0/ })).not.toBeInTheDocument();
  });

  it('renders the changelog as a page with navigation back home', () => {
    window.history.replaceState({}, '', '/changelog');
    vi.mocked(useLyricSearch).mockReturnValue({
      status: 'idle',
      result: null,
      results: [],
      errorMessage: null,
      search: vi.fn(),
      searchResults: vi.fn(),
      selectResult: vi.fn(),
      reset: vi.fn(),
    });

    render(<App />);

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { name: 'Changelog' })).toBeInTheDocument();
    expect(
      within(main).getAllByRole('heading', { name: /1\.\d+\.\d+/ }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.queryByRole('link', { name: 'Back to lyrics' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'FrancoLyrics home' })).toHaveAttribute('href', '/');
    expect(
      screen.queryByRole('button', { name: /search for lyrics/i }),
    ).not.toBeInTheDocument();
  });

  it('renders lyric results when the search succeeds', () => {
    vi.mocked(useLyricSearch).mockReturnValue({
      status: 'success',
      result: {
        id: 5,
        artist: 'Zachary Richard',
        title: 'Travailler C\'est Trop Dur',
        lyric: 'Là on travaille\nEt ça va mieux',
      },
      results: [],
      errorMessage: null,
      search: vi.fn(),
      searchResults: vi.fn(),
      selectResult: vi.fn(),
      reset: vi.fn(),
    });

    render(<App />);

    expect(screen.getByLabelText(/lyrics for travailler c'est trop dur/i)).toBeInTheDocument();
    expect(screen.getByText(/là on travaille/i)).toBeInTheDocument();
  });

  it('renders a list of matching results when the search returns more than one match', () => {
    vi.mocked(useLyricSearch).mockReturnValue({
      status: 'results',
      result: null,
      results: [
        { id: 11, artist: 'Zachary Richard', title: 'Travailler C\'est Trop Dur' },
        { id: 12, artist: 'Zachary Richard', title: 'Un Peu De Temps' },
      ],
      errorMessage: null,
      search: vi.fn(),
      searchResults: vi.fn(),
      selectResult: vi.fn(),
      reset: vi.fn(),
    });

    render(<App />);

    expect(screen.getByLabelText(/search results/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /travailler c'est trop dur/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /un peu de temps/i })).toBeInTheDocument();
  });

  it('renders a not found message when the search misses', () => {
    vi.mocked(useLyricSearch).mockReturnValue({
      status: 'not_found',
      result: null,
      results: [],
      errorMessage: 'No lyrics found for that artist and title.',
      search: vi.fn(),
      searchResults: vi.fn(),
      selectResult: vi.fn(),
      reset: vi.fn(),
    });

    render(<App />);

    expect(screen.getByRole('alert')).toHaveTextContent('No lyrics found for that artist and title.');
  });

  it('renders the resources page with a single Resources heading and placeholder text', () => {
    window.history.replaceState({}, '', '/resources');
    mockIdleSearch();

    render(<App />);

    const main = screen.getByRole('main');
    expect(
      within(main).getByRole('heading', { level: 1, name: 'Resources' }),
    ).toBeInTheDocument();
    expect(within(main).getByText(/being compiled/i)).toBeInTheDocument();
    expect(
      within(main).getByText(/Cajun, Canadian, Acadian, and Québécois French/i),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.queryByRole('button', { name: /search for lyrics/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Version / })).toHaveAttribute(
      'href',
      '/changelog',
    );
  });

  it('renders a single page heading on the home page', () => {
    mockIdleSearch();

    render(<App />);

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent('FrancoLyrics');
  });

  it('renders the resources page for a trailing-slash /resources/ URL', () => {
    window.history.replaceState({}, '', '/resources/');
    mockIdleSearch();

    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Resources' }),
    ).toBeInTheDocument();
  });

  it('renders the changelog page for a trailing-slash /changelog/ URL', () => {
    window.history.replaceState({}, '', '/changelog/');
    mockIdleSearch();

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Changelog' })).toBeInTheDocument();
    expect(screen.queryByRole('main')).toHaveClass('changelog-page');
  });

  it('falls back to the home page for an unknown route', () => {
    window.history.replaceState({}, '', '/not-a-real-page');
    mockIdleSearch();

    render(<App />);

    expect(screen.getByLabelText(/welcome message/i)).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expectSiteNav('Home');
  });

  it('shows a site nav with Home and Resources links on the home page', () => {
    mockIdleSearch();

    render(<App />);

    expectSiteNav('Home');
  });

  it('shows a site nav with Home and Resources links on the resources page', () => {
    window.history.replaceState({}, '', '/resources');
    mockIdleSearch();

    render(<App />);

    expectSiteNav('Resources');
  });

  it('shows a site nav with Home and Resources links on the changelog page', () => {
    window.history.replaceState({}, '', '/changelog');
    mockIdleSearch();

    render(<App />);

    expectSiteNav();
  });
});
