import Link from 'next/link';
import { EB_Garamond } from 'next/font/google';
import { ArrowRight } from 'lucide-react';
import { GrainyGradientCanvas } from '@/components/grainy-gradient-canvas';

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
});

export default function HomePage() {
  return (
    <div className="relative flex flex-col justify-center items-center text-center flex-1 overflow-hidden bg-[#060f2f] text-white px-6 pb-8">
      <GrainyGradientCanvas />
      <div className="relative z-10 max-w-xl mx-auto flex flex-col items-center">
        <h1
          style={{ animationDelay: '80ms' }}
          className={`${ebGaramond.className} animate-theology-in text-6xl sm:text-8xl font-medium italic tracking-tight leading-none mb-7 sm:mb-8`}
        >
          Theology
        </h1>
        <p
          style={{ animationDelay: '240ms' }}
          className="animate-theology-in text-sm sm:text-base text-white/85 max-w-md leading-relaxed mb-6"
        >
          The systematic study of the nature of the divine, sacred texts, and religious belief and practice.
        </p>
        <div style={{ animationDelay: '400ms' }} className="animate-theology-in">
          <Link
            href="/docs"
            className="group inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm font-medium text-white backdrop-blur-md transition-all hover:border-white/45 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span>Open Notes</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}