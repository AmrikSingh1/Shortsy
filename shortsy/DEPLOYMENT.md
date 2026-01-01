# 🚀 Shortsy Deployment Guide

Complete guide to deploy Shortsy to production using free tiers.

## 📋 Table of Contents
1. [Cloudflare R2 Setup](#cloudflare-r2-setup)
2. [Firebase Setup](#firebase-setup)
3. [Backend Deployment (Render)](#backend-deployment-render)
4. [Frontend Deployment (Vercel)](#frontend-deployment-vercel)
5. [Post-Deployment Testing](#post-deployment-testing)

---

## 1️⃣ Cloudflare R2 Setup

### Create R2 Bucket

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **R2** → **Create Bucket**
3. Bucket name: `shortsy`
4. Region: Automatic
5. Click **Create Bucket**

### Enable Public Access

1. Select your bucket
2. Go to **Settings** → **Public Access**
3. Click **Allow Access**
4. Note your public domain: `pub-ACCOUNT_ID.r2.dev`

### Generate API Tokens

1. Go to **R2** → **Manage R2 API Tokens**
2. Click **Create API Token**
3. Token name: `shortsy-backend`
4. Permissions: **Object Read & Write**
5. TTL: Forever
6. Click **Create API Token**
7. **Save these values** (you won't see them again):
   - Access Key ID
   - Secret Access Key
   - Endpoint URL

### Configure CORS (Important!)

1. Go to your bucket → **Settings** → **CORS Policy**
2. Add this policy:

```json
[
  {
    "AllowedOrigins": [
      "https://your-domain.vercel.app",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## 2️⃣ Firebase Setup

### Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **Add Project**
3. Project name: `shortsy` (or your choice)
4. Disable Google Analytics (optional)
5. Click **Create Project**

### Enable Firestore

1. In your project, go to **Firestore Database**
2. Click **Create Database**
3. Start in **Production Mode**
4. Location: Choose closest to your users
5. Click **Enable**

### Update Firestore Rules

1. Go to **Firestore Database** → **Rules**
2. Replace with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /jobs/{jobId} {
      allow read: if true;
      allow write: if true; // In production, add proper auth
    }
  }
}
```

3. Click **Publish**

### Enable Authentication (Optional)

1. Go to **Authentication** → **Get Started**
2. Enable **Anonymous** sign-in
3. Enable **Google** sign-in (optional)

### Get Firebase Config

1. Go to **Project Settings** → **General**
2. Under **Your Apps**, click **Web** icon (</>)
3. Register app: `shortsy-frontend`
4. Copy the config values:

```javascript
{
  apiKey: "AIzaSy...",
  authDomain: "shortsy-xxx.firebaseapp.com",
  projectId: "shortsy-xxx",
  storageBucket: "shortsy-xxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:..."
}
```

### Generate Service Account Key (Backend)

1. Go to **Project Settings** → **Service Accounts**
2. Click **Generate New Private Key**
3. Download the JSON file
4. Copy the values:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_PRIVATE_KEY`

⚠️ **Important**: Keep private key secure! Never commit to Git.

---

## 3️⃣ Backend Deployment (Render)

### Prepare Backend for Deployment

1. Ensure `backend/package.json` has build scripts:

```json
{
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  }
}
```

2. Create `backend/render.yaml`:

```yaml
services:
  - type: web
    name: shortsy-backend
    env: node
    buildCommand: npm install && npm run build
    startCommand: npm start
    envVars:
      - key: NODE_VERSION
        value: 20.11.0
```

### Deploy to Render

1. Go to [Render Dashboard](https://render.com)
2. Click **New** → **Web Service**
3. Connect your GitHub/GitLab repo
4. Configure:
   - **Name**: `shortsy-backend`
   - **Region**: Choose closest to users
   - **Branch**: `main`
   - **Root Directory**: `shortsy/backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: Free

### Add Environment Variables

In Render dashboard, add these env vars:

```
OPENAI_API_KEY=sk-proj-...
R2_ACCOUNT_ID=...
R2_BUCKET=shortsy
R2_ACCESS_KEY=...
R2_SECRET_KEY=...
R2_ENDPOINT=https://...
FIREBASE_PROJECT_ID=shortsy-xxx
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
BACKEND_PORT=3001
NODE_ENV=production
```

### Install FFmpeg Buildpack

1. In Render service settings → **Environment**
2. Add buildpack:
   - Go to **Build & Deploy** → **Docker**
   - Or use native environment with FFmpeg pre-installed
   - Alternative: Use official FFmpeg buildpack

**Note**: Render's native environment doesn't include FFmpeg by default. You may need to:
- Use a custom Docker image with FFmpeg, OR
- Deploy to a platform with FFmpeg support (Railway, Fly.io)

**Render Dockerfile** (if needed):

```dockerfile
FROM node:20-slim

# Install FFmpeg and yt-dlp
RUN apt-get update && apt-get install -y \
    ffmpeg \
    python3 \
    python3-pip \
    && pip3 install yt-dlp \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

EXPOSE 3001
CMD ["npm", "start"]
```

---

## 4️⃣ Frontend Deployment (Vercel)

### Deploy to Vercel

**Option A: CLI**

```bash
cd frontend
npm install -g vercel
vercel login
vercel
```

**Option B: Dashboard**

1. Go to [Vercel Dashboard](https://vercel.com)
2. Click **Add New** → **Project**
3. Import your GitHub repo
4. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `shortsy/frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

### Add Environment Variables

In Vercel project settings → **Environment Variables**:

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=shortsy-xxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=shortsy-xxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=shortsy-xxx.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:...
NEXT_PUBLIC_BACKEND_URL=https://shortsy-backend.onrender.com
```

⚠️ **Important**: Update `NEXT_PUBLIC_BACKEND_URL` with your actual Render backend URL!

### Update CORS in Backend

After deploying frontend, update backend CORS to allow your Vercel domain:

In `backend/src/index.ts`:

```typescript
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://your-app.vercel.app'  // Add your Vercel URL
  ],
  credentials: true
}));
```

Redeploy backend after this change.

---

## 5️⃣ Post-Deployment Testing

### Test Backend

```bash
curl https://shortsy-backend.onrender.com/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Test R2 Upload

SSH into Render or run locally with production env:

```bash
npx tsx src/testR2Upload.ts
```

### Test Full Flow

1. Go to your Vercel URL
2. Paste a YouTube URL
3. Wait for processing
4. Verify clips load and play
5. Test download functionality

### Monitor Logs

**Render Backend Logs:**
- Render Dashboard → Your Service → Logs

**Vercel Frontend Logs:**
- Vercel Dashboard → Your Project → Deployments → Latest → Logs

**Firebase Firestore:**
- Firebase Console → Firestore Database → View data

---

## 🔧 Troubleshooting

### Backend Issues

**FFmpeg not found on Render:**
- Use Docker deployment with FFmpeg included
- Or switch to Railway/Fly.io which support buildpacks

**R2 Upload fails:**
- Check R2 credentials
- Verify CORS policy includes your domains
- Test with `testR2Upload.ts`

**Firebase connection fails:**
- Verify service account key is correct
- Check Firestore rules allow write
- Ensure private key format is correct (with `\n`)

### Frontend Issues

**Can't connect to backend:**
- Check `NEXT_PUBLIC_BACKEND_URL` is correct
- Verify backend CORS allows frontend domain
- Check backend is actually running

**Firebase errors:**
- Verify all Firebase env vars are set
- Check Firebase project is active
- Ensure Firestore is enabled

---

## 💰 Cost Estimation (Free Tiers)

| Service | Free Tier | Limits |
|---------|-----------|--------|
| Cloudflare R2 | 10 GB storage | 10M reads/month |
| Firebase Firestore | 1 GB storage | 50K reads/day |
| Render | 750 hours/month | Sleeps after inactivity |
| Vercel | Unlimited | 100 GB bandwidth |
| OpenAI API | Pay as you go | ~$0.002 per request |

**Estimated monthly cost for 1000 videos**: ~$5-10 (mostly OpenAI)

---

## 🚀 Going Production

### Recommendations

1. **Add Redis** for caching transcripts
2. **Use BullMQ** for job queue
3. **Setup monitoring** (Sentry, LogRocket)
4. **Enable rate limiting** on API
5. **Add proper authentication** (not anonymous)
6. **Setup custom domain**
7. **Enable CDN** for R2 (Cloudflare CDN)
8. **Backup Firestore** regularly

### Security Checklist

- [ ] Rotate all API keys
- [ ] Enable Firebase security rules
- [ ] Add rate limiting
- [ ] Implement user quotas
- [ ] Sanitize all inputs
- [ ] Use environment-specific configs
- [ ] Setup HTTPS only
- [ ] Add CSRF protection

---

## 📞 Support

Issues? Check:
1. Backend logs on Render
2. Frontend logs on Vercel
3. Firestore data in Firebase Console
4. R2 bucket contents in Cloudflare

---

**Congratulations! 🎉 Your Shortsy instance is now live!**

