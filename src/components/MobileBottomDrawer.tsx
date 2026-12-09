import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface MobileBottomDrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  ariaLabel?: string;
  testId?: string;
  zIndexClass?: string;
  maxHeightClass?: string;
  mobileOnly?: boolean;
  usePortal?: boolean;
  showDefaultHeader?: boolean;
  panelClassName?: string;
  children: React.ReactNode;
}

const CLOSE_ANIMATION_MS = 250;

function isAnimationsDisabled(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (document.body.classList.contains('fs-animations-disabled')) return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  return false;
}

export const MobileBottomDrawer: React.FC<MobileBottomDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  ariaLabel,
  testId,
  zIndexClass = 'z-[80]',
  maxHeightClass = 'max-h-[84vh]',
  mobileOnly = true,
  usePortal = true,
  showDefaultHeader = false,
  panelClassName = '',
  children,
}) => {
  const [rendered, setRendered] = useState(open);
  const [entered, setEntered] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (open) {
      setRendered(true);
      setDragY(0);
      setIsDragging(false);

      if (isAnimationsDisabled()) {
        setEntered(true);
        return;
      }

      let raf2: number | null = null;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setEntered(true);
        });
      });

      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2 !== null) window.cancelAnimationFrame(raf2);
      };
    } else if (rendered) {
      setEntered(false);
      setIsDragging(false);
      setDragY(0);

      if (isAnimationsDisabled()) {
        setRendered(false);
        return;
      }

      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        closeTimerRef.current = null;
      }, CLOSE_ANIMATION_MS);

      return () => {
        if (closeTimerRef.current !== null) {
          window.clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      };
    }
  }, [open, rendered]);

  // Escape key & subtle body-scroll lock while drawer is open
  useEffect(() => {
    if (!rendered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    if (open) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [rendered, open, onClose]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = Date.now();
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0) {
      setDragY(delta);
    } else {
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    if (touchStartYRef.current === null) return;
    const elapsed = Math.max(1, Date.now() - touchStartTimeRef.current);
    const velocity = dragY / elapsed; // px per ms
    const shouldClose = dragY > 65 || (dragY > 28 && velocity > 0.45);
    touchStartYRef.current = null;
    setIsDragging(false);
    if (shouldClose) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  if (!rendered) return null;

  const drawerTransform = isDragging
    ? `translate3d(0, ${dragY}px, 0)`
    : entered
    ? 'translate3d(0, 0, 0)'
    : 'translate3d(0, 100%, 0)';

  const backdropOpacity = isDragging
    ? Math.max(0.15, 1 - dragY / 320)
    : entered
    ? 1
    : 0;

  const drawerTree = (
    <div
      data-testid={testId || 'mobile-bottom-drawer'}
      data-drawer-state={entered ? 'open' : 'closing'}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || title || 'Options Drawer'}
      className={`${mobileOnly ? 'md:hidden ' : ''}fixed inset-0 ${zIndexClass} flex flex-col justify-end bg-black/50 backdrop-blur-[2px] fs-drawer-backdrop`}
      style={{
        opacity: backdropOpacity,
        transition: isDragging ? 'none' : 'opacity 220ms ease-out',
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid={testId ? `${testId}-panel` : 'mobile-bottom-drawer-panel'}
        className={`w-full rounded-t-3xl border-t shadow-2xl ${maxHeightClass} flex flex-col overflow-hidden fs-drawer-panel ${
          panelClassName ||
          'bg-[var(--bg-card)] border-[var(--border)] text-[var(--txt)]'
        }`}
        style={{
          transform: drawerTransform,
          transition: isDragging
            ? 'none'
            : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Swipe-down Handle Zone */}
        <div
          className="pt-2.5 pb-1.5 px-4 shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          <div className="w-10 h-1.5 rounded-full bg-[var(--border)] mx-auto" />
        </div>

        {showDefaultHeader && (title || subtitle) && (
          <div
            className="px-4 pb-3 border-b border-[var(--border)] flex items-start justify-between gap-3 shrink-0 touch-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
          >
            <div className="min-w-0">
              {title && (
                <h3 className="text-sm font-extrabold text-[var(--txt)] truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-[11px] text-[var(--txt-3)] truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close options menu"
              className="min-w-[36px] min-h-[36px] p-1.5 rounded-xl bg-[var(--bg-input)] text-[var(--txt-2)] hover:text-[var(--txt)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {children}
      </div>
    </div>
  );

  if (usePortal && typeof document !== 'undefined') {
    return createPortal(drawerTree, document.body);
  }
  return drawerTree;
};
