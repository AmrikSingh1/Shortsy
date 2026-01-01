'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getJobStatus, JobData } from '@/lib/api';
import ClipCard from '@/components/ClipCard';
import { ArrowLeftIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/solid';

export default function JobPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;

  const [job, setJob] = useState<JobData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let interval: NodeJS.Timeout;

    const fetchJob = async () => {
      try {
        const data = await getJobStatus(jobId);
        setJob(data);
        setLoading(false);

        // Stop polling if completed or failed
        if (data.status === 'completed' || data.status === 'failed') {
          if (interval) clearInterval(interval);
        }
      } catch (err: any) {
        console.error('Error fetching job:', err);
        setError(err.response?.data?.error || 'Failed to fetch job status');
        setLoading(false);
        if (interval) clearInterval(interval);
      }
    };

    // Initial fetch
    fetchJob();

    // Poll every 2 seconds
    interval = setInterval(fetchJob, 2000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [jobId]);

  if (loading && !job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading job...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-red-500/20 border border-red-500/50 rounded-xl p-8 text-center">
          <XCircleIcon className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Error</h2>
          <p className="text-red-200 mb-6">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!job) return null;

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            Back to Home
          </button>

          <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h1 className="text-2xl font-bold mb-2">
                  {job.status === 'completed' ? '✨ Your Clips Are Ready!' : '⚙️ Processing Your Video'}
                </h1>
                <p className="text-gray-400">{job.message}</p>
              </div>

              {job.status === 'completed' && (
                <CheckCircleIcon className="w-12 h-12 text-green-400" />
              )}
            </div>

            {/* Progress Bar */}
            {job.status !== 'completed' && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Progress</span>
                  <span className="text-sm font-semibold">{job.progress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all duration-500 ease-out"
                    style={{ width: `${job.progress}%` }}
                  >
                    <div className="w-full h-full animate-shimmer"></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Clips Grid */}
        {job.clips && job.clips.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-6">
              Your Clips ({job.clips.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {job.clips.map((clip, index) => (
                <ClipCard key={index} clip={clip} index={index} />
              ))}
            </div>
          </div>
        )}

        {/* Loading State */}
        {job.status === 'processing' && (
          <div className="text-center py-12">
            <div className="inline-block animate-pulse-slow">
              <svg className="w-24 h-24 text-purple-500" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="text-gray-400 mt-4">
              This usually takes 2-3 minutes. Feel free to grab a coffee! ☕
            </p>
          </div>
        )}

        {/* Failed State */}
        {job.status === 'failed' && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-8 text-center">
            <XCircleIcon className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Processing Failed</h2>
            <p className="text-red-200 mb-6">{job.error || 'An unknown error occurred'}</p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
            >
              Try Another Video
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

