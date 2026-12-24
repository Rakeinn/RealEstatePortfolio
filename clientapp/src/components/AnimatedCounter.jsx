import React, { useEffect, useRef, useState } from 'react';

export default function AnimatedCounter({ target }) {
  const num = Number(target) || 0;
  const [value, setValue] = useState(0);
  const ref = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (num <= 0) {
      setValue(0);
      return;
    }

    if (hasAnimated.current) {
      setValue(num);
      return;
    }

    let rafId;
    const startCount = () => {
      if (hasAnimated.current) return;
      hasAnimated.current = true;
      const duration = 600;
      const start = performance.now();

      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * num));
        if (progress < 1) rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    const el = ref.current;
    const fallbackTimer = setTimeout(() => {
      if (!hasAnimated.current) {
        hasAnimated.current = true;
        setValue(num);
      }
    }, 650);

    if (!el || !('IntersectionObserver' in window)) {
      startCount();
      return () => clearTimeout(fallbackTimer);
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      startCount();
      return () => {
        clearTimeout(fallbackTimer);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          startCount();
          observer.disconnect();
        }
      },
      { threshold: 0 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [num]);

  return <span ref={ref}>{value}</span>;
}
