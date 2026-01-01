# ⚠️ Manual Tasks Required - Shortsy Setup

These are the tasks you need to complete manually before running Shortsy. I cannot do these automatically, but I've made it as simple as possible!

## 🔴 CRITICAL - Must Do Before Running

### 1. Get Firebase Admin Private Key (5 minutes)

**Why needed**: Backend needs this to write to Firestore database.

**Steps**:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **shortsy-dd8ce**
3. Click the gear icon (⚙️) → **Project Settings**
4. Go to **Service Accounts** tab
5. Click **Generate New Private Key** button
6. A JSON file will download
7. Open the JSON file and find the `private_key` field
8. Copy the entire value (including the `-----BEGIN PRIVATE KEY-----` part)
9. Open `shortsy/backend/.env` file
10. Replace the `FIREBASE_PRIVATE_KEY` value with what you copied

**Format should look like**:
```
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQ...\n-----END PRIVATE KEY-----\n"
```

⚠️ **Important**: Keep the quotes and the `\n` characters!

---

### 2. Create Backend `.env` File (2 minutes)

**Why needed**: Backend needs environment variables to run.

**Steps**:
1. Navigate to `shortsy/backend/` folder
2. Copy `.env.example` to `.env`:
   ```bash
   cd shortsy/backend
   cp .env.example .env
   ```
3. Open `.env` file in a text editor
4. **Most values are already provided!** Just add the Firebase private key from step 1
5. Save the file

**Quick copy-paste** (replace `YOUR_FIREBASE_PRIVATE_KEY` with the actual key from step 1):

```env
OPENAI_API_KEY=YOUR_OPENAI_API_KEY_HERE

R2_ACCOUNT_ID=bb4d3a5d2f7f6df7ba0914b64ae9f7fe
R2_BUCKET=shortsy
R2_ACCESS_KEY=8776f90f2e08f9bd607c66876e58aa87
R2_SECRET_KEY=4e18ba8b66574acfcc937f9ef7a25005aecbdadaf00016c1c72845055cb25820
R2_ENDPOINT=https://bb4d3a5d2f7f6df7ba0914b64ae9f7fe.r2.cloudflarestorage.com

FIREBASE_PROJECT_ID=shortsy-dd8ce
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@shortsy-dd8ce.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="YOUR_FIREBASE_PRIVATE_KEY_HERE"

BACKEND_PORT=3001
NODE_ENV=development
```

---

### 3. Create Frontend `.env.local` File (1 minute)

**Why needed**: Frontend needs to know how to connect to Firebase and the backend.

**Steps**:
1. Navigate to `shortsy/frontend/` folder
2. Copy `.env.example` to `.env.local`:
   ```bash
   cd shortsy/frontend
   cp .env.example .env.local
   ```
3. Open `.env.local` file
4. **Good news**: All values are already provided!
5. Just copy-paste this:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBIrE4NaWyxpmb0-QaOijZML_L8bCB8Xto
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=shortsy-dd8ce.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=shortsy-dd8ce
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=shortsy-dd8ce.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=755910380907
NEXT_PUBLIC_FIREBASE_APP_ID=1:755910380907:web:d8480d55f6812b2b20902e
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

6. Save the file

---

### 4. Install System Dependencies (5-10 minutes)

**Why needed**: Backend uses FFmpeg and yt-dlp to process videos.

**macOS**:
```bash
brew install ffmpeg yt-dlp
```

**Ubuntu/Debian**:
```bash
sudo apt update
sudo apt install ffmpeg python3-pip
pip3 install yt-dlp
```

**Windows** (using Chocolatey):
```bash
choco install ffmpeg python
pip install yt-dlp
```

**Verify installations**:
```bash
ffmpeg -version      # Should show version info
yt-dlp --version     # Should show version number
node --version       # Should be 20+
```

---

### 5. Install Node.js Dependencies (3-5 minutes)

**Why needed**: Both frontend and backend need their packages installed.

**Backend**:
```bash
cd shortsy/backend
npm install
```

**Frontend**:
```bash
cd shortsy/frontend
npm install
```

This will take a few minutes as it downloads all dependencies.

---

## 🟡 RECOMMENDED - Good to Do

### 6. Enable Firestore Database (5 minutes)

**Why needed**: Store job data and progress updates.

**Steps**:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select project: **shortsy-dd8ce**
3. Go to **Firestore Database** in the left menu
4. If not enabled, click **Create Database**
5. Choose **Production mode**
6. Select a location (choose closest to you)
7. Click **Enable**

**Set Security Rules**:
1. Click **Rules** tab
2. Replace with:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /jobs/{jobId} {
      allow read: if true;
      allow write: if true;
    }
  }
}
```
3. Click **Publish**

---

### 7. Configure Cloudflare R2 Public Access (5 minutes)

**Why needed**: Users need to access the video clips via public URLs.

**Steps**:
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **R2** → Your bucket (**shortsy**)
3. Go to **Settings**
4. Under **Public Access**, click **Allow Access**
5. Note the public URL format: `https://pub-bb4d3a5d2f7f6df7ba0914b64ae9f7fe.r2.dev/`
6. Click **Save**

**Set CORS Policy**:
1. In bucket settings, find **CORS Policy**
2. Add this:
```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```
3. Click **Save**

---

## 🟢 OPTIONAL - Nice to Have

### 8. Test R2 Connection

**Why**: Verify R2 credentials are working.

```bash
cd shortsy/backend
npx tsx src/testR2Upload.ts
```

Expected output:
```
🧪 Testing Cloudflare R2 Connection...
✅ Connected! Found 1 buckets
✅ File uploaded successfully!
🎉 All tests passed!
```

---

### 9. Enable Firebase Authentication (Optional)

**Why**: If you want user accounts instead of anonymous users.

**Steps**:
1. Firebase Console → **Authentication**
2. Click **Get Started**
3. Enable **Anonymous** (for guest users)
4. Optionally enable **Google** or **Email/Password**

---

## ✅ Verification Checklist

Before running the app, verify:

- [ ] ✅ FFmpeg installed (`ffmpeg -version` works)
- [ ] ✅ yt-dlp installed (`yt-dlp --version` works)
- [ ] ✅ Node.js 20+ installed (`node --version` shows 20+)
- [ ] ✅ Backend `.env` file created with Firebase private key
- [ ] ✅ Frontend `.env.local` file created
- [ ] ✅ Backend dependencies installed (`backend/node_modules` exists)
- [ ] ✅ Frontend dependencies installed (`frontend/node_modules` exists)
- [ ] ✅ Firestore database enabled in Firebase Console
- [ ] ✅ R2 bucket has public access enabled

---

## 🚀 Ready to Run!

Once all critical tasks (1-5) are complete, you can start the app:

**Terminal 1 - Backend**:
```bash
cd shortsy/backend
npm run dev
```

**Terminal 2 - Frontend**:
```bash
cd shortsy/frontend
npm run dev
```

**Open Browser**: http://localhost:3000

---

## 🆘 Need Help?

### Common Issues

**"Cannot find module"**
→ Run `npm install` in that directory

**"FFmpeg not found"**
→ Install FFmpeg: `brew install ffmpeg` (macOS)

**"Firebase private key error"**
→ Check the format includes quotes and `\n` characters

**"R2 upload fails"**
→ Run test script: `npx tsx src/testR2Upload.ts`

---

## 📞 What I Cannot Do (Must Be Done Manually)

❌ **Cannot create `.env` files** (blocked by gitignore)  
❌ **Cannot install system software** (FFmpeg, yt-dlp)  
❌ **Cannot access Firebase Console** (need your login)  
❌ **Cannot configure Cloudflare R2** (need your login)  
❌ **Cannot run `npm install`** (need to be done in your terminal)  

✅ **What I DID create**:
- ✅ All source code (backend + frontend)
- ✅ Configuration templates (.env.example files)
- ✅ Complete documentation
- ✅ Test scripts
- ✅ Deployment guides

---

## 🎯 Summary

**Time needed**: ~15-20 minutes  
**Difficulty**: ⭐⭐ (Easy - just copy-paste and click buttons)  
**Most important**: Get Firebase private key (#1)

Once these tasks are done, Shortsy will be fully functional! 🎬

