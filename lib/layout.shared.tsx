import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { gitConfig } from './shared';
import { BrandMark } from '@/components/brand-mark';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <BrandMark />
      ),
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}