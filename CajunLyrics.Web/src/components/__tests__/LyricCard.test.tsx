import { fireEvent, render, screen } from '@testing-library/react';
import { LyricCard } from '../LyricCard';
import type { LyricResult } from '../../types/lyrics';
import userEvent from '@testing-library/user-event';

describe('LyricCard', () => {
  const baseResult: LyricResult = {
    id: 512,
    artist: 'Feufollet',
    title: 'Blues De Dix Ans',
    lyricsUrl: 'https://www.cajunlyrics.com/lyric/blues-de-dix-ans',
    artistUrl: 'https://www.cajunlyrics.com/artist/feufollet',
    lyric: 'Dix ans, dix ans',
  };

  const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  function mockClipboard(writeText = vi.fn().mockResolvedValue(undefined)) {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    return writeText;
  }

  async function copyAs(user: ReturnType<typeof userEvent.setup>, format: 'plain text' | 'Markdown') {
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: /^view.*cajunlyrics$/i }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: /view on cajunlyrics\.com/i }));
    await user.tab();
    const copyButton = screen.getByRole('button', { name: /copy lyrics/i });
    expect(document.activeElement).toBe(copyButton);
    await user.keyboard('{Enter}');

    const formatButton = screen.getByRole('button', { name: `Copy as ${format}` });
    await user.tab();
    expect(document.activeElement).toBe(
      format === 'plain text' ? formatButton : screen.getByRole('button', { name: 'Copy as plain text' }),
    );
    if (format === 'Markdown') {
      await user.tab();
      expect(document.activeElement).toBe(formatButton);
    }
    await user.keyboard('{Enter}');
  }

  it('shows the matched language below the artist', () => {
    render(<LyricCard result={{ ...baseResult, language: { code: 'fr_LA', displayName: 'Louisiana French' } }} />);

    expect(screen.getByText('Louisiana French')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view feufollet on cajunlyrics/i })).toBeInTheDocument();
  });

  it('shows the language below the plain artist name when there is no artist link', () => {
    render(
      <LyricCard
        result={{
          ...baseResult,
          artistUrl: undefined,
          language: { code: 'en', displayName: 'English' },
        }}
      />,
    );

    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('Feufollet')).toBeInTheDocument();
  });

  it('hides the language when it is unknown', () => {
    render(<LyricCard result={{ ...baseResult, language: undefined }} />);

    expect(screen.queryByText(/french|english/i)).not.toBeInTheDocument();
  });

  it('translates selected lyric text into English when requested', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ translation: 'Ten years, ten years' }),
      }),
    );
    render(<LyricCard result={baseResult} />);

    const lyricLine = screen.getByText('Dix ans, dix ans');
    const range = document.createRange();
    range.selectNodeContents(lyricLine);
    Object.assign(range, { getBoundingClientRect: () => new DOMRect(120, 220, 80, 20) });
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    fireEvent(document, new Event('selectionchange'));

    expect(await screen.findByRole('complementary', { name: 'Translation' })).toHaveStyle({
      left: '120px',
      top: '248px',
    });

    await user.click(await screen.findByRole('button', { name: /translate selection/i }));

    expect(await screen.findByText('Ten years, ten years')).toBeInTheDocument();
    expect(screen.getByText(/machine translation/i)).toBeInTheDocument();
  });

  it('copies only the exact lyric text, preserving line and stanza breaks', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const lyric = 'First line\nSecond line\n\nThird line\n\nFourth line';
    render(<LyricCard result={{ ...baseResult, lyric }} />);

    await copyAs(user, 'plain text');

    expect(writeText).toHaveBeenCalledWith(lyric);
    expect(screen.getByRole('status')).toHaveTextContent(/copied/i);
  });

  it('copies Markdown containing available title and artist metadata with the lyrics', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const lyric = 'First line\n\nSecond line';
    render(<LyricCard result={{ ...baseResult, lyric }} />);

    await copyAs(user, 'Markdown');

    expect(writeText).toHaveBeenCalledWith(
      `# ${baseResult.title}\n\n**Artist:** ${baseResult.artist}\n\n${lyric}`,
    );
  });

  it('omits missing metadata from Markdown without disturbing the lyrics', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const lyric = 'First line\n\nSecond line';
    render(<LyricCard result={{ ...baseResult, artist: undefined, title: undefined, lyric }} />);

    await copyAs(user, 'Markdown');

    expect(writeText).toHaveBeenCalledWith(lyric);
    expect(writeText.mock.calls[0][0]).not.toContain('undefined');
  });

  it('keeps available Markdown metadata when the other field is missing', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const lyric = 'First line\n\nSecond line';
    render(<LyricCard result={{ ...baseResult, title: undefined, lyric }} />);

    await copyAs(user, 'Markdown');

    expect(writeText).toHaveBeenCalledWith(`**Artist:** ${baseResult.artist}\n\n${lyric}`);
  });

  it('keeps the available title in Markdown when the artist is missing', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const lyric = 'First line\n\nSecond line';
    render(<LyricCard result={{ ...baseResult, artist: undefined, lyric }} />);

    await copyAs(user, 'Markdown');

    expect(writeText).toHaveBeenCalledWith(`# ${baseResult.title}\n\n${lyric}`);
  });

  it('omits blank metadata from Markdown', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const lyric = 'First line\n\nSecond line';
    render(<LyricCard result={{ ...baseResult, artist: '  ', title: '\n', lyric }} />);

    await copyAs(user, 'Markdown');

    expect(writeText).toHaveBeenCalledWith(lyric);
  });

  it('reports clipboard failures without showing success feedback', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard(vi.fn().mockRejectedValue(new Error('Clipboard unavailable')));
    render(<LyricCard result={baseResult} />);

    await copyAs(user, 'plain text');

    expect(writeText).toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      /copy.*failed|failed.*copy|unable to copy|could not copy|try again/i,
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (clipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
    } else {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
    window.getSelection()?.removeAllRanges();
  });
});
