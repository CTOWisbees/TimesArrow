import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';

const config = [
  ...next,
  ...ts,
  {
    rules: {
      'one-var': ['error', 'never'],
      '@next/next/no-img-element': 'off', // pictures are already sized WebP files
      '@next/next/no-location-assign-relative-destination': 'off', // signing in and out should load everything afresh
    },
  },
  { ignores: ['.next/**', 'next-env.d.ts'] },
];
export default config;
