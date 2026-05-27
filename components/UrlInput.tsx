'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2 } from 'lucide-react';

const EXAMPLES = [
  'https://github.com/delftopenhardware/Schistoscope',
  'https://github.com/id-studiolab/PicoExpander',
];

export default function UrlInput() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;

    setError('');
    setLoading(true);

    // Quick client-side URL validation
    if (!trimmed.includes('github.com')) {
      setError('Currently only GitHub repositories are supported. GitLab support coming soon.');
      setLoading(false);
      return;
    }

    router.push(`/results?url=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="w-full max-w-2xl space-y-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="url"
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder="https://github.com/owner/repository"
          className="flex-1 px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-gray-400"
          required
        />
        <Button
          type="submit"
          disabled={loading || !url.trim()}
          className="px-5 py-3 rounded-xl h-auto"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={16} />
          ) : (
            <>Analyze <ArrowRight size={14} className="ml-1" /></>
          )}
        </Button>
      </form>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-gray-400 self-center">Try an example:</span>
        {EXAMPLES.map(ex => {
          const name = ex.split('/').slice(-2).join('/');
          return (
            <button
              key={ex}
              onClick={() => setUrl(ex)}
              className="text-xs text-blue-600 hover:text-blue-800 hover:underline bg-blue-50 px-2 py-1 rounded-full transition-colors"
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
