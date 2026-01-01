import express from 'express';
import { extractVideoId } from '../services/transcript';

const router = express.Router();

/**
 * POST /api/validate-url
 * Validates YouTube URL and extracts video ID
 */
router.post('/validate-url', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const videoId = extractVideoId(url);

    if (!videoId) {
      return res.status(400).json({ error: 'Invalid YouTube URL' });
    }

    res.json({
      success: true,
      videoId,
      url,
      thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
    });

  } catch (error: any) {
    console.error('Error validating URL:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

