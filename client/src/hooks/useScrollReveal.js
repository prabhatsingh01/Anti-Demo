import { useEffect, useRef, useState } from 'react';

export function useScrollReveal({ threshold = 0.14, rootMargin = '0px 0px -30px 0px', immediate = false } = {}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      setIsVisible(true);
      return;
    }

    const node = ref.current;
    if (!node || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, rootMargin, threshold]);

  return { ref, isVisible };
}
