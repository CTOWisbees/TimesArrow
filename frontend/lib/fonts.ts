import { Besley, Nanum_Pen_Script } from 'next/font/google';

export const besley = Besley({ subsets: ['latin'], variable: '--besley' });
export const hand = Nanum_Pen_Script({
  weight: '400',
  subsets: ['latin'],
  variable: '--hand',
  preload: false,
});
// Runs before the page is drawn, so dark mode never flashes white.
export const themeScript = `if(localStorage.getItem('ta-theme')==='dark')document.documentElement.dataset.theme='dark'`;
