'use client';

import { useState, FormEvent, useRef, useEffect } from 'react';
import { CheckCircle2, Link2, X } from 'lucide-react';

interface Props {
  checkId: string;
  checkName: string;
  onSubmit: (checkId: string, url: string) => void;
}

export default function IHaveThis({ checkId, checkName, onSubmit }: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(checkId, trimmed);
    setOpen(false);
    setValue('');
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors mt-1.5 group"
        title={`I already have: ${checkName}`}
      >
        <CheckCircle2 size={12} className="group-hover:scale-110 transition-transform" />
        I have this
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-2" onClick={e => e.stopPropagation()}>
      <div className="flex-1 flex items-center gap-1.5 border border-blue-300 rounded-lg px-2.5 py-1.5 bg-white focus-within:ring-2 focus-within:ring-blue-400 focus-within:border-transparent">
        <Link2 size={12} className="text-gray-400 shrink-0" />
        <input
          ref={inputRef}
          type="url"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="Paste the URL to your documentation…"
          className="flex-1 text-xs outline-none placeholder:text-gray-400 min-w-0"
          required
        />
      </div>
      <button
        type="submit"
        disabled={!value.trim()}
        className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        Confirm
      </button>
      <button
        type="button"
        onClick={() => { setOpen(false); setValue(''); }}
        className="shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
        aria-label="Cancel"
      >
        <X size={14} />
      </button>
    </form>
  );
}
