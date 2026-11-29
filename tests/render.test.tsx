// Smoke test: every page renders without throwing (catches broken JSX / motion props).
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { MotionProvider } from '../src/components/motion';
import { AdminPage } from '../src/pages/AdminPage';
import { PrivacyPage } from '../src/pages/PrivacyPage';

const render = (node: React.ReactNode) => renderToString(<MotionProvider>{node}</MotionProvider>);

describe('pages render', () => {
  it('home page', () => {
    const html = render(<App />);
    expect(html).toContain('Sofa cleaning, cushion care, and bespoke sofa repairs.');
    expect(html).toContain('Confirm Slot — Pay After Service');
    expect(html).toContain('Sofa Deep Shampoo &amp; Extraction');
  });

  it('admin sign-in', () => {
    // AdminPage reads sessionStorage on first render
    (globalThis as { sessionStorage?: Storage }).sessionStorage ??= {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    } as unknown as Storage;
    expect(render(<AdminPage />)).toContain('Bookings Admin');
  });

  it('privacy notice', () => {
    expect(render(<PrivacyPage />)).toContain('Privacy Notice');
  });
});
