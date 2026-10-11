'use client';

import { useState, useRef, useEffect } from 'react';
import type { CollectionStatus } from '@/types/collection';

const STATUS_OPTIONS: { value: CollectionStatus; label: string; color: string }[] = [
  { value: 'watching',      label: '▶  Watching',      color: 'text-green-400'  },
  { value: 'plan_to_watch', label: '🔖  Plan to Watch', color: 'text-primary'    },
  { value: 'completed',     label: '✅  Completed',     color: 'text-blue-400'   },
  { value: 'dropped',       label: '🗑️  Dropped',       color: 'text-danger'     },
];

interface StatusDropdownProps {
  current:  CollectionStatus | null;
  onChange: (status: CollectionStatus) => void;
  onRemove: () => void;
}

export function StatusDropdown({ current, onChange, onRemove }: StatusDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all
          ${current
            ? 'bg-primary/20 border-primary text-primary'
            : 'bg-black/60 backdrop-blur border-white/10 text-white'}
        `}
      >
        {current
          ? STATUS_OPTIONS.find((s) => s.value === current)?.label ?? '+'
          : <><i className="fas fa-plus" /> Add</>
        }
        <i className={`fas fa-chevron-${open ? 'up' : 'down'} ml-1 text-[10px]`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-44 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-20 animate-slide-up">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={(e) => { e.stopPropagation(); onChange(opt.value); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-white/5 transition ${opt.color} ${current === opt.value ? 'bg-white/5' : ''}`}
            >
              {opt.label}
            </button>
          ))}
          {current && (
            <>
              <div className="border-t border-white/5 my-1" />
              <button
                onClick={(e) => { e.stopPropagation(); onRemove(); setOpen(false); }}
                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-danger hover:bg-danger/10 transition"
              >
                🗑️ Remove
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
