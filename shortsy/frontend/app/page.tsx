'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { validateUrl, processVideo, getTemplates } from '@/lib/api';
import { SparklesIcon, PlayIcon, ClockIcon, FireIcon } from '@heroicons/react/24/solid';

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('9:16');
  const [captionTemplate, setCaptionTemplate] = useState('classic');
  const [templates, setTemplates] = useState<any[]>([]);
  const router = useRouter();

  // Fetch available templates on mount
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const result = await getTemplates();
        setTemplates(result.templates);
      } catch (err) {
        console.error('Failed to load templates:', err);
      }
    };
    fetchTemplates();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validate URL
      const validation = await validateUrl(url);
      
      if (!validation.success) {
        setError('Invalid YouTube URL');
        setLoading(false);
        return;
      }

      // Start processing with selected options
      const result = await processVideo(url, 7, aspectRatio, captionTemplate);
      
      // Redirect to job page
      router.push(`/job/${result.jobId}`);

    } catch (err: any) {
      console.error('Error:', err);
      setError(err.response?.data?.error || 'Failed to process video. Please try again.');
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Header */}
      <div className="text-center mb-12 max-w-4xl">
        <div className="flex items-center justify-center mb-6">
          <SparklesIcon className="w-16 h-16 text-purple-400 animate-pulse" />
        </div>
        <h1 className="text-6xl font-bold mb-4 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
          Shortsy
        </h1>
        <p className="text-2xl text-gray-300 mb-4">
          Turn YouTube Videos into Viral Clips
        </p>
        <p className="text-gray-400 text-lg">
          AI-powered clip generation with automatic captions • Ready in 2-3 minutes
        </p>
      </div>

      {/* Main Form */}
      <div className="w-full max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* URL Input */}
          <div className="relative">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste YouTube URL here..."
              className="w-full px-6 py-4 text-lg rounded-2xl bg-white/10 backdrop-blur-lg border-2 border-purple-500/30 focus:border-purple-500 focus:outline-none text-white placeholder-gray-400 transition-all"
              disabled={loading}
            />
            {url && (
              <button
                type="button"
                onClick={() => setUrl('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>

          {/* Aspect Ratio Selection */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-300">
              Aspect Ratio
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setAspectRatio('9:16')}
                disabled={loading}
                className={`p-4 rounded-xl border-2 transition-all ${
                  aspectRatio === '9:16'
                    ? 'border-purple-500 bg-purple-500/20'
                    : 'border-white/10 bg-white/5 hover:border-purple-500/50'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-20 border-2 border-current rounded"></div>
                  <span className="text-sm font-medium">9:16 (Vertical)</span>
                  <span className="text-xs text-gray-400">TikTok, Instagram, YouTube Shorts</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setAspectRatio('16:9')}
                disabled={loading}
                className={`p-4 rounded-xl border-2 transition-all ${
                  aspectRatio === '16:9'
                    ? 'border-purple-500 bg-purple-500/20'
                    : 'border-white/10 bg-white/5 hover:border-purple-500/50'
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <div className="w-20 h-12 border-2 border-current rounded"></div>
                  <span className="text-sm font-medium">16:9 (Horizontal)</span>
                  <span className="text-xs text-gray-400">YouTube, Desktop</span>
                </div>
              </button>
            </div>
          </div>

          {/* Caption Template Selection */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-300">
              Caption Style
            </label>
            <select
              value={captionTemplate}
              onChange={(e) => setCaptionTemplate(e.target.value)}
              disabled={loading}
              className="w-full px-4 py-3 rounded-xl bg-white/10 backdrop-blur-lg border-2 border-white/10 focus:border-purple-500 focus:outline-none text-white transition-all"
            >
              {templates.map((template) => (
                <option key={template.id} value={template.id} className="bg-gray-900">
                  {template.name} - {template.description}
                </option>
              ))}
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!url || loading}
            className="w-full py-4 px-8 text-lg font-semibold rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 shadow-xl"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Processing...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <FireIcon className="w-6 h-6" />
                Generate Clips
              </span>
            )}
          </button>

          {/* Error Message */}
          {error && (
            <div className="p-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-200">
              {error}
            </div>
          )}
        </form>

        {/* Features */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-white/5 backdrop-blur-lg border border-white/10">
            <PlayIcon className="w-10 h-10 text-purple-400 mb-3" />
            <h3 className="text-lg font-semibold mb-2">5-10 Clips</h3>
            <p className="text-gray-400 text-sm">
              AI selects the best moments automatically
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white/5 backdrop-blur-lg border border-white/10">
            <ClockIcon className="w-10 h-10 text-pink-400 mb-3" />
            <h3 className="text-lg font-semibold mb-2">2-3 Minutes</h3>
            <p className="text-gray-400 text-sm">
              Get your clips ready lightning fast
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white/5 backdrop-blur-lg border border-white/10">
            <SparklesIcon className="w-10 h-10 text-blue-400 mb-3" />
            <h3 className="text-lg font-semibold mb-2">Auto Captions</h3>
            <p className="text-gray-400 text-sm">
              Burned-in captions for maximum engagement
            </p>
          </div>
        </div>

        {/* Example */}
        <div className="mt-8 text-center">
          <p className="text-gray-500 text-sm mb-2">Example:</p>
          <button
            onClick={() => setUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')}
            className="text-purple-400 hover:text-purple-300 text-sm underline"
          >
            Try with sample video
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-16 text-center text-gray-500 text-sm">
        <p>Powered by OpenAI GPT-4 • Cloudflare R2 • Firebase</p>
      </div>
    </main>
  );
}

