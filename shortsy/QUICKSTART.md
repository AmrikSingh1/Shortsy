# ⚡ Shortsy Quick Start Guide

Get Shortsy running in 5 minutes!

## 🎯 Prerequisites

Before starting, make sure you have:

✅ **Node.js 20+** - [Download](https://nodejs.org/)  
✅ **FFmpeg** - Video processing  
✅ **yt-dlp** - YouTube video streaming  
✅ **OpenAI API Key** - Already provided  
✅ **Cloudflare R2 Bucket** - Already configured  
✅ **Firebase Project** - Already set up  

## 📦 Install System Dependencies

### macOS
```bash
brew install ffmpeg yt-dlp
```

### Ubuntu/Debian
```bash
sudo apt update
sudo apt install ffmpeg python3-pip
pip3 install yt-dlp
```

### Windows
```bash
# Using Chocolatey
choco install ffmpeg python
pip install yt-dlp
```

Verify installations:
```bash
ffmpeg -version
yt-dlp --version
node --version  # Should be 20+
```

## 🚀 Quick Setup

### 1. Backend Setup

```bash
cd shortsy/backend
npm install
```

Create `.env` file with these values (already have the credentials):

```bash
# Copy and paste this into backend/.env
OPENAI_API_KEY=YOUR_OPENAI_API_KEY_HERE

R2_ACCOUNT_ID=bb4d3a5d2f7f6df7ba0914b64ae9f7fe
R2_BUCKET=shortsy
R2_ACCESS_KEY=8776f90f2e08f9bd607c66876e58aa87
R2_SECRET_KEY=4e18ba8b66574acfcc937f9ef7a25005aecbdadaf00016c1c72845055cb25820
R2_ENDPOINT=https://bb4d3a5d2f7f6df7ba0914b64ae9f7fe.r2.cloudflarestorage.com

FIREBASE_PROJECT_ID=shortsy-dd8ce
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@shortsy-dd8ce.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="YOUR_PRIVATE_KEY_FROM_FIREBASE_CONSOLE"

BACKEND_PORT=3001
NODE_ENV=development
```

⚠️ **Important**: You need to get the Firebase private key:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select project: **shortsy-dd8ce**
3. Settings → Service Accounts → Generate New Private Key
4. Copy the `private_key` field into `FIREBASE_PRIVATE_KEY` above

### 2. Frontend Setup

```bash
cd ../frontend
npm install
```

Create `.env.local` file:

```bash
# Copy and paste this into frontend/.env.local
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBIrE4NaWyxpmb0-QaOijZML_L8bCB8Xto
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=shortsy-dd8ce.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=shortsy-dd8ce
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=shortsy-dd8ce.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=755910380907
NEXT_PUBLIC_FIREBASE_APP_ID=1:755910380907:web:d8480d55f6812b2b20902e
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

## 🎮 Run the App

### Option 1: Manual (Recommended for development)

**Terminal 1 - Backend:**
```bash
cd shortsy/backend
npm run dev
```
✅ Backend running on http://localhost:3001

**Terminal 2 - Frontend:**
```bash
cd shortsy/frontend
npm run dev
```
✅ Frontend running on http://localhost:3000

### Option 2: Auto Start Script

```bash
cd shortsy
chmod +x start.sh
./start.sh
```

## 🧪 Test the Setup

### 1. Test Backend Health
```bash
curl http://localhost:3001/health
```

Expected response:
```json
{"status":"ok","timestamp":"..."}
```

### 2. Test R2 Upload
```bash
cd backend
npx tsx src/testR2Upload.ts
```

Expected output:
```
✅ Connected! Found 1 buckets
✅ File uploaded successfully!
🎉 All tests passed!
```

### 3. Test Full App

1. Open http://localhost:3000
2. Paste a YouTube URL (try: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`)
3. Click "Generate Clips"
4. Wait 2-3 minutes
5. See your clips with captions!

## 🐛 Common Issues

### "FFmpeg not found"
**Solution:**
```bash
# macOS
brew install ffmpeg

# Ubuntu
sudo apt install ffmpeg

# Verify
ffmpeg -version
```

### "yt-dlp not found"
**Solution:**
```bash
pip3 install yt-dlp

# Verify
yt-dlp --version
```

### "R2 upload fails"
**Solution:**
- Check your R2 credentials in `backend/.env`
- Verify bucket name is correct: `shortsy`
- Run test: `npx tsx src/testR2Upload.ts`

### "Firebase private key error"
**Solution:**
- Get the private key from Firebase Console
- Make sure to include quotes and `\n` for line breaks
- Format: `"-----BEGIN PRIVATE KEY-----\nYOUR_KEY\n-----END PRIVATE KEY-----\n"`

### "Port 3000 already in use"
**Solution:**
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
cd frontend
PORT=3001 npm run dev
```

## 📊 Expected Processing Time

| Video Length | Number of Clips | Processing Time |
|--------------|----------------|-----------------|
| 5 minutes    | 3-5 clips      | ~1 minute       |
| 20 minutes   | 5-7 clips      | 2-3 minutes     |
| 60 minutes   | 7-10 clips     | 4-5 minutes     |

## 🎯 Next Steps

✅ **Development**: You're ready to develop!  
📚 **Full Docs**: See [README.md](README.md)  
🚀 **Deploy**: See [DEPLOYMENT.md](DEPLOYMENT.md)  

## 💡 Tips

- **First run will be slower** as FFmpeg processes video
- **Use shorter videos** (<20 min) for testing
- **Check backend logs** if processing fails
- **Monitor OpenAI usage** to avoid unexpected costs

## 🆘 Still Stuck?

Check the logs:
1. **Backend errors**: Check terminal running `npm run dev`
2. **Frontend errors**: Check browser console (F12)
3. **Firebase errors**: Check Firebase Console

---

**Ready to create viral clips! 🎬**

