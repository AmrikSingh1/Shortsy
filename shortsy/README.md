# 🎬 Shortsy - AI-Powered YouTube Clip Generator

Transform any YouTube video into 5-10 viral-ready short clips with burned-in captions in just 2-3 minutes! 🚀

## ✨ Features

- 🤖 **AI-Powered Analysis**: Uses OpenAI GPT-4o-mini to identify the best moments
- ⚡ **Lightning Fast**: Get 5-10 clips in ~2-3 minutes (no full video download!)
- 📝 **Auto Captions**: Burned-in subtitles for maximum engagement
- ☁️ **Cloud Storage**: Clips hosted on Cloudflare R2
- 🔥 **Real-time Progress**: Live updates via Firebase Firestore
- 🎨 **Modern UI**: Beautiful Next.js + TailwindCSS interface

## 🏗️ Architecture

```
/shortsy/
├── backend/                 # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── index.ts        # Express server entry
│   │   ├── routes/         # API endpoints
│   │   ├── services/       # Core business logic
│   │   └── ai/             # Python subtitle script
│   └── package.json
│
├── frontend/               # Next.js + TailwindCSS
│   ├── app/               # App router pages
│   ├── components/        # React components
│   ├── lib/              # Firebase & API client
│   └── package.json
│
└── README.md
```

## 🛠️ Tech Stack

**Frontend:**
- Next.js 14 (App Router)
- React 18
- TailwindCSS
- Firebase Auth & Firestore
- Axios

**Backend:**
- Node.js 20+
- Express
- TypeScript
- OpenAI SDK
- FFmpeg + yt-dlp
- AWS SDK (for R2)
- Firebase Admin

**External Services:**
- OpenAI API (GPT-4o-mini)
- Cloudflare R2 (S3-compatible storage)
- Firebase Firestore (database)
- YouTube Transcript API

## 📋 Prerequisites

- Node.js 20+ and npm
- Python 3.8+ (for subtitle burning)
- FFmpeg installed on your system
- yt-dlp installed
- OpenAI API key
- Cloudflare R2 account & bucket
- Firebase project

## 🚀 Installation

### 1️⃣ Clone & Setup

```bash
cd shortsy
```

### 2️⃣ Install System Dependencies

**macOS:**
```bash
brew install ffmpeg yt-dlp python3
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install ffmpeg python3 python3-pip
pip3 install yt-dlp
```

**Windows:**
```bash
# Install via Chocolatey
choco install ffmpeg python yt-dlp
```

### 3️⃣ Backend Setup

```bash
cd backend
npm install

# Create .env file (copy from .env.example)
cp .env.example .env
```

**Edit `backend/.env`:**
```env
OPENAI_API_KEY=YOUR_OPENAI_API_KEY_HERE

R2_ACCOUNT_ID=bb4d3a5d2f7f6df7ba0914b64ae9f7fe
R2_BUCKET=shortsy
R2_ACCESS_KEY=8776f90f2e08f9bd607c66876e58aa87
R2_SECRET_KEY=4e18ba8b66574acfcc937f9ef7a25005aecbdadaf00016c1c72845055cb25820
R2_ENDPOINT=https://bb4d3a5d2f7f6df7ba0914b64ae9f7fe.r2.cloudflarestorage.com

FIREBASE_PROJECT_ID=shortsy-dd8ce
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@shortsy-dd8ce.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

BACKEND_PORT=3001
NODE_ENV=development
```

### 4️⃣ Frontend Setup

```bash
cd ../frontend
npm install

# Create .env.local file
cp .env.example .env.local
```

**Edit `frontend/.env.local`:**
```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBIrE4NaWyxpmb0-QaOijZML_L8bCB8Xto
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=shortsy-dd8ce.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=shortsy-dd8ce
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=shortsy-dd8ce.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=755910380907
NEXT_PUBLIC_FIREBASE_APP_ID=1:755910380907:web:d8480d55f6812b2b20902e
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

### 5️⃣ Firebase Admin SDK Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (shortsy-dd8ce)
3. Go to **Project Settings** → **Service Accounts**
4. Click **Generate New Private Key**
5. Copy the private key to `FIREBASE_PRIVATE_KEY` in backend `.env`

## 🎮 Running Locally

### Start Backend (Terminal 1)
```bash
cd backend
npm run dev
```
Server will start on `http://localhost:3001`

### Start Frontend (Terminal 2)
```bash
cd frontend
npm run dev
```
App will open on `http://localhost:3000`

## 🧪 Testing R2 Upload

Test your Cloudflare R2 connection:

```bash
cd backend
npx tsx src/testR2Upload.ts
```

Expected output:
```
🧪 Testing Cloudflare R2 Connection...
✅ Connected! Found 1 buckets
   - shortsy
✅ File uploaded successfully!
🎉 All tests passed!
```

## 📚 API Endpoints

### POST `/api/validate-url`
Validate YouTube URL and extract video ID
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID"
}
```

### POST `/api/process`
Start processing a video
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "numClips": 7
}
```

### GET `/api/jobs/:jobId`
Get job status and clips
```json
{
  "id": "job123",
  "status": "completed",
  "progress": 100,
  "clips": [...]
}
```

## 🔄 How It Works

1. **User Input**: Paste YouTube URL
2. **Transcript Fetch**: Get transcript via YouTube Transcript API (no download!)
3. **AI Analysis**: OpenAI GPT-4o-mini selects 5-10 best moments
4. **Parallel Clipping**: 
   - Stream specific sections using yt-dlp + FFmpeg (5 at a time)
   - Generate SRT captions for each clip
   - Burn subtitles into video
5. **Cloud Upload**: Upload to Cloudflare R2
6. **Results**: Return public URLs to frontend

**Total Time**: 2-3 minutes for a 20-minute video 🚀

## 🚢 Deployment

### Backend (Render)

1. Create new Web Service on [Render](https://render.com)
2. Connect your GitHub repo
3. **Settings:**
   - Build Command: `cd backend && npm install && npm run build`
   - Start Command: `cd backend && npm start`
   - Add buildpack for FFmpeg
4. Add all environment variables from `.env`

### Frontend (Vercel)

```bash
cd frontend
vercel
```

Or connect via [Vercel Dashboard](https://vercel.com):
1. Import your GitHub repo
2. Set root directory to `frontend`
3. Add environment variables from `.env.local`
4. Deploy!

### Cloudflare R2 Public Access

1. Go to R2 Dashboard
2. Select your bucket
3. Settings → Public Access → Enable
4. Note the public URL format: `https://pub-ACCOUNT_ID.r2.dev/`

## 🔧 Troubleshooting

### FFmpeg not found
```bash
# macOS
brew install ffmpeg

# Ubuntu
sudo apt install ffmpeg

# Verify
ffmpeg -version
```

### yt-dlp not found
```bash
pip install yt-dlp

# Or via brew (macOS)
brew install yt-dlp

# Verify
yt-dlp --version
```

### R2 Upload Fails
- Verify your credentials in `.env`
- Check bucket name and region
- Ensure R2 token has write permissions
- Run test script: `npx tsx src/testR2Upload.ts`

### Firebase Errors
- Verify service account key is valid
- Ensure Firestore is enabled in Firebase Console
- Check security rules allow read/write

### Transcript Not Available
- Some videos don't have captions
- Try a different video
- YouTube may rate-limit requests

## 📊 Performance Optimization

- ✅ Parallel clip processing (5 at a time)
- ✅ Stream-based video extraction (no full downloads)
- ✅ Concurrent R2 uploads
- ✅ Background job processing
- ✅ Real-time progress updates

## 🎯 Future Enhancements

- [ ] BullMQ job queue for scaling
- [ ] Redis for caching transcripts
- [ ] Custom caption styling options
- [ ] Support for other platforms (TikTok, Instagram)
- [ ] Webhook notifications
- [ ] Clip preview thumbnails
- [ ] Batch processing multiple videos

## 📝 License

MIT License - feel free to use for your projects!

## 🙏 Credits

Built with:
- [OpenAI](https://openai.com) - AI analysis
- [Cloudflare R2](https://www.cloudflare.com/products/r2/) - Video storage
- [Firebase](https://firebase.google.com) - Database & Auth
- [FFmpeg](https://ffmpeg.org) - Video processing
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - YouTube streaming
- [Next.js](https://nextjs.org) - Frontend framework

---

Made with ❤️ and AI • [Report Issues](https://github.com/yourusername/shortsy/issues)

