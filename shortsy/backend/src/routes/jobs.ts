import express from 'express';
import { getJob } from '../services/firestore';

const router = express.Router();

/**
 * GET /api/jobs/:jobId
 * Get job status and results
 */
router.get('/jobs/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await getJob(jobId);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json(job);

  } catch (error: any) {
    console.error('Error fetching job:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

