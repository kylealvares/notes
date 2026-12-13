import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

const isGithubActions = process.env.GITHUB_ACTIONS === 'true';

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  basePath: isGithubActions ? '/notes' : undefined,
  images: {
    unoptimized: true,
  },
};

export default withMDX(config);