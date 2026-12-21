import { colors, type ColorScheme } from '@gezgin/design-tokens';
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { t } from './lib/i18n';
import { toast } from './lib/toast';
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

// Mutations opt in to a success toast with `meta: { toast: true }`; the others keep their own inline message.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  mutationCache: new MutationCache({
    onSuccess: (_data, _vars, _ctx, mutation) => {
      if (mutation.meta?.toast) toast(t('web.common.saved'));
    },
  }),
});

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  );
