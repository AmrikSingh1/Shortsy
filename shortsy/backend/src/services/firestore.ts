import admin from 'firebase-admin';

// Initialize Firebase Admin
let db: admin.firestore.Firestore;

export function initializeFirebase() {
  if (!admin.apps.length) {
    try {
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
      
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey
        })
      });

      db = admin.firestore();
      console.log('✅ Firebase initialized');
    } catch (error: any) {
      console.error('❌ Firebase initialization error:', error.message);
      // Continue without Firebase for development
      console.warn('⚠️  Running without Firebase');
    }
  } else {
    db = admin.firestore();
  }
  
  return db;
}

export interface JobData {
  id: string;
  videoId: string;
  videoUrl: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
  clips?: ClipData[];
  createdAt: Date;
  updatedAt: Date;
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
 * Create a new job in Firestore
 */
export async function createJob(videoId: string, videoUrl: string): Promise<string> {
  try {
    const firestore = initializeFirebase();
    
    const jobData: Omit<JobData, 'id'> = {
      videoId,
      videoUrl,
      status: 'pending',
      progress: 0,
      message: 'Job created',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const docRef = await firestore.collection('jobs').add(jobData);
    console.log(`📝 Job created: ${docRef.id}`);
    
    return docRef.id;
  } catch (error: any) {
    console.error('Error creating job:', error.message);
    // Return a mock ID if Firebase is not available
    return `mock-${Date.now()}`;
  }
}

/**
 * Update job status
 */
export async function updateJob(
  jobId: string,
  updates: Partial<Omit<JobData, 'id' | 'createdAt'>>
): Promise<void> {
  try {
    const firestore = initializeFirebase();
    
    await firestore.collection('jobs').doc(jobId).update({
      ...updates,
      updatedAt: new Date()
    });

    console.log(`📝 Job updated: ${jobId} - ${updates.status || 'status unchanged'}`);
  } catch (error: any) {
    console.error('Error updating job:', error.message);
  }
}

/**
 * Get job by ID
 */
export async function getJob(jobId: string): Promise<JobData | null> {
  try {
    const firestore = initializeFirebase();
    
    const doc = await firestore.collection('jobs').doc(jobId).get();
    
    if (!doc.exists) {
      return null;
    }

    return {
      id: doc.id,
      ...doc.data()
    } as JobData;
  } catch (error: any) {
    console.error('Error getting job:', error.message);
    return null;
  }
}

/**
 * Delete old jobs (cleanup)
 */
export async function cleanupOldJobs(daysOld: number = 7): Promise<number> {
  try {
    const firestore = initializeFirebase();
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const snapshot = await firestore
      .collection('jobs')
      .where('createdAt', '<', cutoffDate)
      .get();

    const batch = firestore.batch();
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`🗑️  Cleaned up ${snapshot.size} old jobs`);
    
    return snapshot.size;
  } catch (error: any) {
    console.error('Error cleaning up jobs:', error.message);
    return 0;
  }
}

