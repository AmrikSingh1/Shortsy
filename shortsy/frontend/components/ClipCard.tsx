'use client';

import { useState } from 'react';
import { ClipData } from '@/lib/api';
import { ArrowDownTrayIcon, PlayIcon, TagIcon } from '@heroicons/react/24/solid';

interface ClipCardProps {
  clip: ClipData;
  index: number;
}

export default function ClipCard({ clip, index }: ClipCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Determine aspect ratio class (9:16 vertical or 16:9 horizontal)
  const aspectRatio = (clip as any).aspectRatio || '9:16';
  const aspectClass = aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video';

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const response = await fetch(clip.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${clip.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="group bg-white/5 backdrop-blur-lg border border-white/10 rounded-xl overflow-hidden hover:border-purple-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/20">
      {/* Video Player */}
      <div className={`relative ${aspectClass} bg-black mx-auto max-w-md`}>
        <video
          src={clip.url}
          controls
          className="w-full h-full"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          preload="metadata"
        />
        
        {!isPlaying && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-center justify-center pointer-events-none">
            <PlayIcon className="w-16 h-16 text-white/80" />
          </div>
        )}

        {/* Clip Number Badge */}
        <div className="absolute top-3 left-3 px-3 py-1 bg-purple-600 rounded-full text-sm font-semibold">
          #{index + 1}
        </div>

        {/* Duration Badge */}
        <div className="absolute top-3 right-3 px-3 py-1 bg-black/80 backdrop-blur-sm rounded-full text-sm">
          {formatTime(clip.endTime - clip.startTime)}
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        {/* Title */}
        <h3 className="text-lg font-semibold mb-2 line-clamp-2 group-hover:text-purple-400 transition-colors">
          {clip.title}
        </h3>

        {/* Description */}
        <p className="text-gray-400 text-sm mb-4 line-clamp-2">
          {clip.description}
        </p>

        {/* Keywords */}
        {clip.keywords && clip.keywords.length > 0 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <TagIcon className="w-4 h-4 text-gray-500" />
            {clip.keywords.slice(0, 3).map((keyword, i) => (
              <span
                key={i}
                className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs"
              >
                {keyword}
              </span>
            ))}
          </div>
        )}

        {/* Download Button */}
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed rounded-lg font-semibold transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
        >
          {downloading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Downloading...
            </>
          ) : (
            <>
              <ArrowDownTrayIcon className="w-5 h-5" />
              Download Clip
            </>
          )}
        </button>
      </div>
    </div>
  );
}

