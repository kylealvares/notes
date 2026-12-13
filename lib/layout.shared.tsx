import { EB_Garamond } from 'next/font/google';
import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appName, gitConfig } from './shared';

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
});

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className={`${ebGaramond.className} text-lg font-medium italic tracking-tight`}>
          Study Notes
        </span>
      ),
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}