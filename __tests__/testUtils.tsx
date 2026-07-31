import { render, type RenderOptions } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { DEFAULT_LANGUAGE, initI18n } from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';

initI18n(DEFAULT_LANGUAGE);

function AllProviders({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

export function renderWithProviders(ui: ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: AllProviders, ...options });
}

export * from '@testing-library/react-native';
