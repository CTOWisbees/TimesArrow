import type { NextConfig } from 'next';

const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8002';

const config: NextConfig = {
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  poweredByHeader: false,
  // The admin may upload a 24 MB video; without this Next.js cuts uploads off at 10 MB.
  experimental: { proxyClientMaxBodySize: '26mb' },
  // The browser only ever talks to this site, so the sign-in cookie never crosses to another address.
  rewrites: async () => [
    { source: '/api/:path*', destination: `${backend}/api/:path*` },
    { source: '/media/:path*', destination: `${backend}/media/:path*` },
  ],
  redirects: async () => [{ source: '/admin', destination: '/admin/requests', permanent: false }],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
        },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
  ],
};
export default config;
