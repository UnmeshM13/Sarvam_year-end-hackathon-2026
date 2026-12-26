# 🚀 MongoDB Atlas & Deployment Setup Guide - Gym Buddy Project

## ⚡ Quick Start Checklist

### ✅ What You Need to Do (In Order)

1. [ ] Create MongoDB Atlas Free Tier Cluster (512MB storage)
2. [ ] Configure Network Access (Allow from anywhere)
3. [ ] Create Database User with Password
4. [ ] Copy Connection String & save it safely
5. [ ] Deploy backend to Vercel/Netlify/Render
6. [ ] Add all environment variables in deployment platform
7. [ ] Test app works with database connection

---

## 📦 Step 1: Create MongoDB Atlas Cluster

### 1.1 Go to MongoDB Atlas
- Navigate to https://cloud.mongodb.com/
- Sign in / Create free account

### 1.2 Start Cluster Creation
- Click **"Build"** or **"Deploy & Manage"** → **"Create Database Cluster"**

### 1.3 Enter Cluster Details
| Setting | Value to Enter |
|---------|----------------|
| **Cluster name** | `gym-buddy-dev` (or any name you want) |
| **Region** | Pick closest to India if available (Mumbai, Singapore preferred) |
| **Cluster type** | **"Production Optimized"** (better for long-running server) |
| **Storage** | Default **512 MB** (free tier limit) |

### 1.4 Password Authentication
- ✅ Check **"Password Authentication"** option
- Click "Create Database Cluster"

### 1.5 Network Access (IMPORTANT!)
- Click **"Update IP Whitelists"** or similar
- Set to: **`0.0.0.0/0`** (Allow Access from Anywhere)
- ⚠️ For production later, restrict to your deployment server IPs only

### 1.6 Create Database Admin User
- **Username**: `gymbuddy_admin` (or your choice)
- **Password**: Create strong password (save this!)
- Click **"Add User"**

### 1.7 Get Connection String
- Click **"Connect"** on your cluster
- Select **"Drivers"** or **"Standard"** connection method
- Copy the full connection string shown
- In driver version, select **"Node.js"**
- Replace `<username>` and `<password>` with your actual credentials
- Example format:
  ```
  mongodb+srv://gymbuddy_admin:YOUR_PASSWORD_HERE@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
  ```

### 1.8 SAVE YOUR CONNECTION STRING! 🔐
⚠️ **CRITICAL**: Copy it before navigating away - you'll need this for your `.env` file!

---

## 📦 Step 2: Project Environment Variables

Create these environment variables in Vercel/Netlify/Render dashboard:

### Required Backend Variables

| Variable Name | Example Value | Where to Get It |
|---------------|---------------|-----------------|
| `MONGODB_URI` | Full connection string from Atlas | MongoDB Atlas dashboard → Connect button |
| `JWT_SECRET` | Random 32+ char string (use `openssl rand -base64 32`) | Generate once, save securely |
| `JWT_EXPIRES_IN` | `7d` or `24h` | Choose your token expiry preference |
| `NODE_ENV` | `production` or `development` | Usually `production` for deployment |
| `PORT` | `5000` or `8000` | Your backend server port |

### Sarvam AI API Variables (Required for Voice Features)

| Variable Name | Example Value | Where to Get It |
|---------------|---------------|-----------------|
| `SARVAM_API_KEY` | Your subscription key | Sarvam.ai dashboard |
| `SARVAM_BASE_URL` | `https://api.sarvam.ai` | Sarvam API docs or dashboard |
| `SARVAM_STT_MODEL` | Model ID for speech-to-text | Sarvam dashboard |
| `SARVAM_CHAT_MODEL` | Model ID for chat/completion | Sarvam dashboard |
| `SARVAM_INTENT_MODEL` | Model ID for intent detection | Sarvam dashboard |
| `SARVAM_DECISION_MODEL` | Model ID for safety decision check | Sarvam dashboard |
| `SARVAM_TTS_MODEL` | Model ID for text-to-speech | Sarvam dashboard |
| `SARVAM_TTS_VOICE` | Voice name (e.g., `simran_en_customer`) | Sarvam dashboard |
| `SARVAM_VISION_MODEL` | Model ID for equipment image analysis | Sarvam dashboard |
| `SARVAM_TTS_CLIP_MODEL` | Clip model ID for TTS (if used) | Sarvam dashboard |
| `SARVAM_TTS_CLIP_VOICE` | Voice name for clip model (if used) | Sarvam dashboard |

### Frontend Variables (for Vercel/Next.js deployment)

| Variable Name | Example Value | Where to Get It |
|---------------|---------------|-----------------|
| `NEXT_PUBLIC_API_URL` | Your backend API URL | Your deployed backend domain + `/api` |
| `FRONTEND_ORIGIN` | `https://your-app.vercel.app` | Your deployment platform domain |

---

## 🚀 Step 3: Deployment Platform Setup

### Option A: Render (Recommended)

#### Create Web Service
1. Go to https://render.com
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure settings:
   - **Name**: `gym-buddy-backend`
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `node backend/src/server.js` (verify the actual server entry point)
5. Add environment variables (from Step 2 above)
6. Choose free tier plan (Hobby is free)

### Option B: Vercel

#### Create Serverless Function
1. Go to https://vercel.com
2. Click **"Add New Project"** → Connect GitHub
3. Install Vercel CLI and run `vercel` locally, or configure as serverless
4. Note: Express server needs to be adapted for Vercel serverless functions

### Option C: Netlify

#### Create Function
1. Go to https://netlify.com
2. **"New site"** → Connect GitHub
3. Add netlify.toml config if needed
4. Use Functions directory for backend routes

---

## 🔐 Step 4: Security & Best Practices

### Generate JWT Secret (One Time)
```bash
# On Windows PowerShell or Git Bash:
openssl rand -base64 32
# OR use this command:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Never Commit These Files to GitHub
Make sure these are in `.gitignore`:
- `.env` (environment variables)
- `node_modules/`
- `.vercel/`
- `.netlify/`

### Database Security
- ✅ MongoDB Atlas encrypted at rest and in transit
- ✅ Connection uses TLS by default
- ✅ Regular backups included
- ⚠️ For production: Restrict IP whitelist to your deployment server only

---

## 🧪 Step 5: Testing After Deployment

### Checklist Before Going Live:

1. [ ] Backend connects to MongoDB successfully (check console logs)
2. [ ] User can register/login (JWT tokens working)
3. [ ] Voice features work (Sarvam API calls succeed)
4. [ ] Workout plans generate correctly
5. [ ] All API endpoints respond with expected status codes
6. [ ] No errors in deployment platform logs

### Debugging Connection Issues

If MongoDB connection fails:
1. Check `MONGODB_URI` format matches Atlas connection string exactly
2. Verify password is correct (no extra spaces/quotes)
3. Ensure network access allows your IP (`0.0.0.0/0`)
4. For Vercel/Netlify, may need to add `authSource=admin` to connection string
5. Check deployment logs for authentication errors

---

## 📊 What Each Collection Does (Database Schema)

### `users` - User Accounts & Preferences
- Stores login credentials (hashed passwords)
- User roles (user/admin)
- Profile preferences (goal, language, equipment access, etc.)
- **Essential for**: Authentication, personalized coaching

### `workouts` - Active Workout Sessions
- Real-time workout state (planned/active/paused/completed)
- Exercise sequence and current position
- Session duration and completion status
- **Essential for**: Live workout tracking & history

### `setlogs` - Performance Metrics
- Individual set records (weight, reps, RPE/RIR scores)
- Links to specific workout sessions
- Timestamps for progress tracking
- **Essential for**: Progress tracking & analytics

### `exercises` - Exercise Library
- Catalog of available exercises
- Equipment requirements, target muscles
- Rest periods, form cues
- **Essential for**: AI-generated workout plans

---

## ⚙️ Project Structure (Existing - Don't Change)

### Backend Folders (Preserved):
```
backend/
├── src/
│   ├── config/          # Environment config & validation
│   ├── controllers/     # Route handlers (voice, safety, plan, etc.)
│   ├── middleware/      # Auth, validation middleware
│   ├── models/          # MongoDB schemas (User, Workout, SetLog, Exercise)
│   └── services/        # Sarvam AI client, utilities
├── tests/               # Test files
└── package.json         # Dependencies
```

### No Code Changes Needed For:
- All existing models and schemas ✅
- All controllers and routes ✅
- Express server structure ✅
- JWT authentication logic ✅
- Sarvam API integration ✅

Only **environment variables** need to be added - no code modifications!

---

## 🎯 Deployment Commands (For Local Testing)

### Install Dependencies (Local):
```bash
cd backend
npm install
```

### Create Local .env File:
```env
# Copy these template values and fill in actual values
MONGODB_URI=mongodb+srv://your-username:your-password@cluster0.xxxxx.mongodb.net/gymbuddy?retryWrites=true&w=majority
JWT_SECRET=your-generated-random-string-min-32-chars
JWT_EXPIRES_IN=7d
NODE_ENV=development
PORT=5000

# Sarvam API (get from sarvam.ai dashboard)
SARVAM_API_KEY=your-api-key
SARVAM_BASE_URL=https://api.sarvam.ai
SARVAM_STT_MODEL=your-stt-model-id
SARVAM_CHAT_MODEL=your-chat-model-id
SARVAM_INTENT_MODEL=your-intent-model-id
SARVAM_DECISION_MODEL=your-decision-model-id
SARVAM_TTS_MODEL=your-tts-model-id
SARVAM_TTS_VOICE=your-voice-name
SARVAM_VISION_MODEL=your-vision-model-id
```

### Run Locally:
```bash
cd backend
npm start  # or whatever your package.json "start" script is
```

---

## 🆘 Troubleshooting Common Issues

### MongoDB Connection Failed
- Verify connection string format matches Atlas exactly
- Check network access settings allow your IP
- Try adding `&authSource=admin` to connection string end

### JWT Verification Errors
- Ensure `JWT_SECRET` matches what's in `.env` file exactly
- Token expiry time should be reasonable (e.g., `7d`)

### Sarvam API Not Working
- Verify `SARVAM_API_KEY` is valid and not expired
- Check that Sarvam endpoint URLs are accessible from deployment platform
- May need to enable CORS on Sarvam side

### 500 Internal Server Error
- Check backend logs for stack traces
- Verify all required environment variables are set
- Confirm MongoDB connection succeeds

---

## ✅ Final Deployment Checklist

Before you push to GitHub and deploy:

- [ ] Created MongoDB Atlas cluster (production optimized)
- [ ] Network access set to `0.0.0.0/0` or restricted IPs
- [ ] Database user with password created
- [ ] Connection string copied and saved securely
- [ ] Generated strong JWT secret (min 32 chars)
- [ ] Have all Sarvam API keys/models from dashboard
- [ ] Local `.env` file works when running `npm start`
- [ ] GitHub repository has correct files in root + backend/ folders
- [ ] `.gitignore` includes `.env`, `node_modules/`, etc.
- [ ] Package dependencies installed (`npm install`)

---

## 📚 References & Links

- **MongoDB Atlas**: https://cloud.mongodb.com/
- **Vercel**: https://vercel.com/docs/deployments/deploy-with-git-integrations/github
- **Netlify**: https://docs.netlify.com/configure-deployments/options/build-settings/
- **Render**: https://render.com/docs/node-web-services

---

## 🚨 Important Notes

1. **Free Tier Limits**: MongoDB Atlas free tier has monthly query limits - fine for dev, may need upgrade for production
2. **Cold Starts**: Vercel serverless functions have cold starts (first request slower)
3. **Production vs Development**: Always set `NODE_ENV=production` for deployment
4. **Secrets Management**: Never commit `.env` files to Git - use platform's environment variable UI

---

## 🎉 That's It!

Follow these steps in order, and your Gym Buddy backend will be deployed with:
- ✅ MongoDB Atlas database connected
- ✅ User authentication working
- ✅ All AI voice features ready (Sarvam API)
- ✅ Exercise library and workout tracking functional

Push to GitHub after all setup is complete, and your deployment platform will auto-deploy! 🚀

---

*Generated for Gym Buddy Project - Do not change backend structure or existing code.*
