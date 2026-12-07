import React from 'react';
import { MotionConfig } from 'framer-motion';
import AvisionHero from './components/AvisionHero';

function getScrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

export default function App() {
  const scrollToFieldNotes = () => {
    const el = document.getElementById('avision-hero');
    if (el) {
      const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight);
      window.scrollTo({
        top: Math.round(el.offsetTop + maxScroll),
        behavior: getScrollBehavior(),
      });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="w-full">
        <AvisionHero onScrollToCarousel={scrollToFieldNotes} />
      </main>
    </MotionConfig>
  );
}
