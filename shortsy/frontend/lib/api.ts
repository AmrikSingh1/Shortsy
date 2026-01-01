import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface ValidateUrlResponse {
  success: boolean;
  videoId: string;
  url: string;
  thumbnail: string;
}

export interface ProcessResponse {
  success: boolean;
  jobId: string;
  message: string;
  estimatedTime: string;
}

export interface JobData {
  id: string;
  videoId: string;
  videoUrl: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
  clips?: ClipData[];
  error?: string;
}

export interface ClipData {
  title: string;
  description: string;
  url: string;
  thumbnail?: string;
  startTime: number;
  endTime: number;
  keywords: string[];
}

/**
 * Validate YouTube URL
 */
export async function validateUrl(url: string): Promise<ValidateUrlResponse> {
  const response = await api.post('/validate-url', { url });
  return response.data;
}

/**
 * Start processing a YouTube URL
 */
export async function processVideo(
  url: string, 
  numClips: number = 7,
  aspectRatio: '9:16' | '16:9' = '9:16',
  captionTemplate: string = 'classic'
): Promise<ProcessResponse> {
  const response = await api.post('/process', { 
    url, 
    numClips,
    aspectRatio,
    captionTemplate
  });
  return response.data;
}

/**
 * Get job status and results
 */
export async function getJobStatus(jobId: string): Promise<JobData> {
  const response = await api.get(`/jobs/${jobId}`);
  return response.data;
}

/**
 * Get available caption templates
 */
export async function getTemplates() {
  const response = await api.get('/templates');
  return response.data;
}

export default api;

