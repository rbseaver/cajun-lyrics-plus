import { SearchForm } from './SearchForm';
import { LyricCard } from './LyricCard';
import { EmptyState } from './EmptyState';
import { ErrorMessage } from './ErrorMessage';
import { useLyricSearch } from '../hooks/useLyricSearch';

export function HomePage() {
  const { status, result, results, errorMessage, searchResults, selectResult } = useLyricSearch();

  return (
    <main className="app-main" id="main-content">
      <SearchForm onSearch={searchResults} isLoading={status === 'loading'} />

      {status === 'idle' && <EmptyState />}

      {status === 'success' && result && <LyricCard result={result} />}

      {status === 'results' && results.length > 0 && (
        <section className="search-results" aria-label="Search results">
          <h2 className="search-results__title">Matching lyrics</h2>
          <ul className="search-results__list">
            {results.map((item) => (
              <li key={item.id ?? `${item.artist}-${item.title}`}>
                <button
                  type="button"
                  className="search-results__button"
                  onClick={() => void selectResult(item)}
                >
                  <span className="search-results__artist">{item.artist}</span>
                  <span className="search-results__title">{item.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {status === 'not_found' && (
        <ErrorMessage
          message={errorMessage ?? 'No lyrics found for that search.'}
          isNotFound
        />
      )}

      {status === 'error' && (
        <ErrorMessage
          message={errorMessage ?? 'Something went wrong. Please try again.'}
        />
      )}
    </main>
  );
}
