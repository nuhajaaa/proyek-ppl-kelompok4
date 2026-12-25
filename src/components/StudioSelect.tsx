'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface StudioSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface StudioSelectProps<T extends string = string> {
  value: T;
  options: StudioSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  menuMinWidth?: number;
  align?: 'left' | 'right';
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

/**
 * Pure DOM custom select dropdown rendered via portal to document.body.
 * Completely avoids native OS <select> popups that desync Chrome / Mobile Simulator
 * `position: fixed` bottom bars or retain stuck focus rings on mobile.
 */
export function StudioSelect<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  className = '',
  menuMinWidth = 152,
  align = 'left',
}: StudioSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  const computePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padding = 12;
    const gap = 6;
    const estimatedHeight = Math.min(280, options.length * 42 + 12);
    const width = Math.min(vw - padding * 2, Math.max(rect.width, menuMinWidth));

    // Keep generous clearance above mobile bottom nav (~92px) so menu opens upward when low on screen
    const bottomSafe = vh - (vw < 1024 ? 96 : 16);
    const spaceBelow = bottomSafe - rect.bottom;
    const spaceAbove = rect.top - 64;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let left = align === 'right' ? rect.right - width : rect.left;
    left = Math.max(padding, Math.min(vw - padding - width, left));

    const top = openUpward
      ? Math.max(padding, rect.top - gap - estimatedHeight)
      : Math.min(vh - padding - estimatedHeight, rect.bottom + gap);

    setPos({ top, left, width, openUpward });
  };

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length, align, menuMinWidth]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.blur();
      }
    };

    const onScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onResize = () => {
      setOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`inline-flex items-center justify-between gap-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${className}`}
      >
        <span className="truncate">{selectedOption?.label ?? value}</span>
        <span
          aria-hidden="true"
          className={`material-symbols-outlined text-[18px] leading-none shrink-0 opacity-75 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        >
          expand_more
        </span>
      </button>

      {mounted &&
        open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${pos.width}px`,
              transform: 'translate3d(0, 0, 0)',
            }}
            className="z-[75] max-h-[280px] overflow-y-auto studio-scroll rounded-md bg-surface border border-outline-variant p-1 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)]"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.blur();
                  }}
                  className={`w-full min-h-[38px] px-3 py-2 rounded flex items-center justify-between gap-2 text-left font-body text-body-sm transition-colors ${
                    isSelected
                      ? 'bg-primary-container text-primary font-semibold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <span
                      className="material-symbols-outlined text-[17px] text-primary shrink-0"
                      aria-hidden="true"
                    >
                      check
                    </span>
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
