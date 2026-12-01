import { colors, type ColorScheme } from '@gezgin/design-tokens';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

/** Design tokens → CSS variables (single source of truth with the mobile app). */
function applyTokens(scheme: ColorScheme) {
  const c = colors[scheme];
  const css = (name: string) => name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  for (const [k, v] of Object.entries(c)) document.documentElement.style.setProperty(`--${css(k)}`, v);
  document.documentElement.style.colorScheme = scheme;
}
const media = window.matchMedia('(prefers-color-scheme: dark)');
applyTokens(media.matches ? 'dark' : 'light');
media.addEventListener('change', (e) => applyTokens(e.matches ? 'dark' : 'light'));

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  );
