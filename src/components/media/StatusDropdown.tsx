'use client';

import { useState, useRef, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import type { CollectionStatus } from '@/types/collection';

const STATUS_OPTIONS: { value: CollectionStatus; color: string }[] = [
  { value: 'watching', color: 'text-green-400' },
  { value: 'plan_to_watch', color: 'text-primary' },
  { value: 'completed', color: 'text-blue-400' },
  { value: 'on_hold', color: 'text-amber-300' },
  { value: 'dropped', color: 'text-danger' },
];
type MediaCategory = 'anime' | 'manga' | 'novel';
interface MenuPosition { top: number; left: number }

function statusText(status: CollectionStatus, category: MediaCategory): string {
  if (status === 'watching') return category === 'anime' ? 'Watching' : 'Reading';
  if (status === 'plan_to_watch') return category === 'anime' ? 'Plan to Watch' : 'Plan to Read';
  if (status === 'on_hold') return 'On Hold';
  return status === 'completed' ? 'Completed' : 'Dropped';
}

interface StatusDropdownProps {
  current:  CollectionStatus | null;
  onChange: (status: CollectionStatus) => void | Promise<void>;
  onRemove: () => void | Promise<void>;
  disabled?: boolean;
  mediaLabel?: string;
  addLabel?: string;
  mediaCategory?: MediaCategory;
  compact?: boolean;
}

export function StatusDropdown({ current, onChange, onRemove, disabled = false, mediaLabel, addLabel = 'Add to Collection', mediaCategory = 'anime', compact = false }: StatusDropdownProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const focusMenuOnOpenRef = useRef(false);
  const menuId = useId();

  // Render the menu in a body portal so cards and horizontal shelves cannot clip it.
  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;
      const anchor = trigger.getBoundingClientRect();
      const panel = menu.getBoundingClientRect();
      const width = panel.width || 192;
      const height = panel.height || 252;
      const gap = 8;
      const edge = 8;
      const left = Math.max(edge, Math.min(anchor.right - width, window.innerWidth - width - edge));
      const belowSpace = window.innerHeight - anchor.bottom - gap - edge;
      const aboveSpace = anchor.top - gap - edge;
      const placeAbove = height > belowSpace && aboveSpace > belowSpace;
      const top = placeAbove
        ? Math.max(edge, anchor.top - height - gap)
        : Math.max(edge, Math.min(anchor.bottom + gap, window.innerHeight - height - edge));
      setMenuPosition({ top, left });
      if (focusMenuOnOpenRef.current) {
        focusMenuOnOpenRef.current = false;
        window.requestAnimationFrame(() => menuRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus());
      }
    };

    const handler = (event: PointerEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    let frame = window.requestAnimationFrame(updatePosition);
    const schedulePosition = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(updatePosition);
    };
    document.addEventListener('pointerdown', handler);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('scroll', schedulePosition, true);
    window.addEventListener('resize', schedulePosition);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', handler);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('scroll', schedulePosition, true);
      window.removeEventListener('resize', schedulePosition);
    };
  }, [open, actionError]);

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      buttons[(currentIndex + direction + buttons.length) % buttons.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      buttons[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      buttons.at(-1)?.focus();
    } else if (event.key === 'Tab') {
      // Keep tab order next to the trigger even though the menu is portaled.
      event.preventDefault();
      const focusable = Array.from(document.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )).filter((element) => !menuRef.current?.contains(element));
      const triggerIndex = focusable.indexOf(triggerRef.current as HTMLButtonElement);
      const nextIndex = triggerIndex + (event.shiftKey ? -1 : 1);
      setOpen(false);
      focusable[nextIndex]?.focus();
    }
  }

  async function runAction(action: () => void | Promise<void>) {
    if (disabled || saving) return;
    setSaving(true);
    setActionError('');
    try {
      await action();
      setOpen(false);
      triggerRef.current?.focus();
    } catch {
      setActionError('Could not update this title. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function renderMenu() {
    if (!open || typeof document === 'undefined') return null;
    return createPortal(
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-label={`Collection status options${mediaLabel ? ` for ${mediaLabel}` : ''}`}
        onKeyDown={handleMenuKeyDown}
        className="fixed z-[1200] w-48 max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-white/[0.14] bg-[#202024]/95 shadow-[0_16px_42px_rgba(0,0,0,0.42)] backdrop-blur-xl"
        style={{
          top: menuPosition?.top ?? 0,
          left: menuPosition?.left ?? 0,
          maxHeight: 'min(18rem, calc(100dvh - 16px))',
          visibility: menuPosition ? 'visible' : 'hidden',
        }}
      >
        {actionError && <p className="border-b border-rose-200/10 bg-rose-950/50 px-3 py-2 text-xs text-rose-100" role="alert">{actionError}</p>}
        {STATUS_OPTIONS.map((opt) => (
          <button
            type="button"
            key={opt.value}
            role="menuitemradio"
            aria-checked={current === opt.value}
            disabled={saving}
            onClick={(event) => { event.stopPropagation(); void runAction(() => onChange(opt.value)); }}
            className={`min-h-10 w-full px-4 py-2.5 text-left text-xs font-semibold transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300 disabled:opacity-60 ${opt.color} ${current === opt.value ? 'bg-white/5' : ''}`}
          >
            {statusText(opt.value, mediaCategory)}
          </button>
        ))}
        {current && (
          <>
            <div className="my-1 border-t border-white/5" />
            <button
              type="button"
              disabled={saving}
              role="menuitem"
              onClick={(event) => { event.stopPropagation(); void runAction(onRemove); }}
              className="min-h-10 w-full px-4 py-2.5 text-left text-xs font-semibold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300 disabled:opacity-60"
            >
              Remove
            </button>
          </>
        )}
      </div>,
      document.body,
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={current
          ? `In collection: ${statusText(current, mediaCategory)}. Change status or remove ${mediaLabel ?? 'title'}`
          : `${addLabel}${mediaLabel ? ` for ${mediaLabel}` : ''}`}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        title={current ? `In Collection · ${statusText(current, mediaCategory)} · Change status` : addLabel}
        disabled={disabled || saving}
        onClick={(e) => {
          e.stopPropagation();
          const willOpen = !open;
          setActionError('');
          setMenuPosition(null);
          focusMenuOnOpenRef.current = willOpen && e.detail === 0;
          setOpen(willOpen);
        }}
        className={`collection-status-trigger
          flex min-h-9 items-center gap-1.5 border text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none
          ${compact ? current ? 'h-9 max-w-[8rem] rounded-full px-2.5 py-1' : 'h-10 w-10 justify-center rounded-full p-0' : 'rounded-lg px-3 py-1.5'}
          ${current
            ? 'border-emerald-200/25 bg-emerald-300/10 text-emerald-100 hover:bg-emerald-300/15'
            : compact ? 'border-white/30 bg-black/65 text-white shadow-[0_4px_14px_rgba(0,0,0,0.28)] hover:-translate-y-0.5 hover:border-violet-200/50 hover:bg-violet-300/15 hover:shadow-[0_0_16px_rgba(130,93,220,0.18)]' : 'border-white/10 bg-black/80 text-white hover:border-violet-200/30'}
        `}
      >
        {saving ? <><i className="fas fa-circle-notch animate-spin" aria-hidden />{!compact && 'Saving…'}<span className="sr-only">Saving collection update</span></> : current
          ? <><i className="fas fa-check" aria-hidden /><span className={compact ? 'truncate' : ''}>{compact ? statusText(current, mediaCategory) : 'In Collection'}</span>{!compact && <span className="text-emerald-100/75">· {statusText(current, mediaCategory)}</span>}</>
          : <><i className={`collection-add-icon fas fa-plus ${compact ? 'text-slate-100' : ''}`} aria-hidden />{!compact && <span>{addLabel}</span>}<span className="sr-only">{addLabel}</span></>
        }
        {!saving && !compact && <i className={`fas fa-chevron-${open ? 'up' : 'down'} ml-1 text-[10px]`} aria-hidden />}
      </button>
      {renderMenu()}
    </div>
  );
}
