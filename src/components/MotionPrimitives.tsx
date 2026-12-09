import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy } from 'lucide-react';
import {
  computeSlidingIndicator,
  type SlidingIndicatorStyle,
} from '../utils/motionHelpers';

/**
 * Measures the active button inside a horizontal tab container and returns
 * a GPU-composited sliding indicator position (`translate3d` + `width`).
 */
export function useSlidingTabIndicator(
  activeKey: string | number | null | undefined,
  deps: React.DependencyList = []
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [indicator, setIndicator] = useState<SlidingIndicatorStyle>({
    x: 0,
    width: 0,
    visible: false,
  });
  const [hasInitialized, setHasInitialized] = useState(false);

  const registerTab = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) {
        itemRefs.current.set(key, el);
      } else {
        itemRefs.current.delete(key);
      }
    },
    []
  );

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container || activeKey == null) {
      setIndicator((prev) => (prev.visible ? { x: 0, width: 0, visible: false } : prev));
      return;
    }
    const target = itemRefs.current.get(String(activeKey));
    if (!target) {
      setIndicator((prev) => (prev.visible ? { x: 0, width: 0, visible: false } : prev));
      return;
    }
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const next = computeSlidingIndicator(
      { left: cRect.left, width: cRect.width },
      { left: tRect.left, width: tRect.width },
      container.scrollLeft
    );
    setIndicator((prev) =>
      prev.x === next.x && prev.width === next.width && prev.visible === next.visible
        ? prev
        : next
    );
    if (next.visible) {
      setHasInitialized(true);
    }
  }, [activeKey]);

  useLayoutEffect(() => {
    measure();
    const raf = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onScroll = () => measure();
    container.addEventListener('scroll', onScroll, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(container);
      const activeEl = activeKey != null ? itemRefs.current.get(String(activeKey)) : null;
      if (activeEl) ro.observe(activeEl);
    }
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      container.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [measure, activeKey]);

  return {
    containerRef,
    registerTab,
    indicator,
    hasInitialized,
  };
}

/**
 * Animated Copy -> Check icon morph for clipboard & confirmation feedback.
 */
export const CopyMorphIcon: React.FC<{
  copied: boolean;
  className?: string;
  checkClassName?: string;
}> = ({ copied, className = 'w-3.5 h-3.5', checkClassName = 'text-[#00875A]' }) => {
  return (
    <span className="relative inline-flex items-center justify-center shrink-0">
      {copied ? (
        <Check
          key="check"
          className={`${className} ${checkClassName} fs-copy-check-pop`}
          aria-hidden="true"
        />
      ) : (
        <Copy key="copy" className={className} aria-hidden="true" />
      )}
    </span>
  );
};

/**
 * Neutral Light/Dark skeleton shimmer bar for async sync & loading states.
 */
export const SkeletonShimmer: React.FC<{
  className?: string;
}> = ({ className = 'h-4 w-full rounded-md' }) => (
  <div
    aria-hidden="true"
    className={`fs-skeleton-shimmer ${className}`}
  />
);

/**
 * Multi-row neutral skeleton placeholder for lists/tables/media grids.
 */
export const SkeletonListRows: React.FC<{
  rows?: number;
  className?: string;
}> = ({ rows = 4, className = '' }) => (
  <div
    role="status"
    aria-label="Loading content"
    className={`space-y-2.5 ${className}`}
  >
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)]"
      >
        <SkeletonShimmer className="w-9 h-9 rounded-lg shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <SkeletonShimmer className="h-3.5 w-2/5 rounded" />
          <SkeletonShimmer className="h-2.5 w-3/5 rounded" />
        </div>
        <SkeletonShimmer className="h-6 w-16 rounded-md shrink-0" />
      </div>
    ))}
  </div>
);

/**
 * Smooth image wrapper that fades in softly once loaded (and stays instant
 * if already cached in browser memory).
 */
export const SmoothImage: React.FC<
  React.ImgHTMLAttributes<HTMLImageElement>
> = ({ className = '', onLoad, ...rest }) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [rest.src]);

  return (
    <img
      ref={imgRef}
      {...rest}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={`${className} fs-img-fade ${loaded ? 'fs-img-loaded' : 'fs-img-loading'}`}
    />
  );
};

/**
 * Mobile-only bottom-sheet grab handle bar for responsive sheet modals.
 */
export const MobileSheetHandle: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    aria-hidden="true"
    className={`md:hidden pt-2.5 pb-1 flex items-center justify-center shrink-0 ${className}`}
  >
    <div className="w-10 h-1.5 rounded-full bg-[var(--border)]" />
  </div>
);

/**
 * Renders overlays and modals directly into `document.body` so they can never
 * be clipped or offset by ancestor scroll, overflow-hidden, or transform layers.
 */
export const ModalPortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (typeof document === 'undefined') return <>{children}</>;
  return createPortal(children, document.body);
};
