import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface LazyChartProps {
  children: React.ReactNode;
  height?: string;
  className?: string;
}

export function LazyChart({ children, height = 'h-80', className = '' }: LazyChartProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          setHasLoaded(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '100px',
        threshold: 0.1,
      }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`${height} ${className}`} data-testid="lazy-chart-container">
      {hasLoaded ? (
        children
      ) : (
        <div className={`${height} flex items-center justify-center`}>
          <Skeleton className="w-full h-full rounded-lg" />
        </div>
      )}
    </div>
  );
}
