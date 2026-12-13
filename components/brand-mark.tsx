import { EB_Garamond } from 'next/font/google';

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
});


export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="size-5 shrink-0 rounded-full bg-gradient-to-br from-amber-300/90 via-amber-500/75 to-stone-600/80 shadow-xs ring-1 ring-white/15 dark:from-amber-200/85 dark:via-amber-400/60 dark:to-stone-700/75"
      />  
      <span className={`${ebGaramond.className} text-lg font-medium italic tracking-tight`}>
        Study Notes
      </span>
    </span>
  );
}