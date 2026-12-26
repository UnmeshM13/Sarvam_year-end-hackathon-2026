# Gym Buddy Deployment Guide

This guide covers local development setup and Render deployment instructions.

## Table of Contents
- [Local Development Setup](#local-development-setup)
- [Render Deployment](#render-deployment)
- [MongoDB Atlas Configuration](#mongodb-atlas-configuration)
- [Frontend Hosting](#frontend-hosting)
- [Security Checklist](#security-checklist)

---

## Local Development Setup

### Prerequisites
- Node.js 18.x or higher
- npm (comes with Node.js)
- MongoDB Atlas account and connection string

### Step-by-Step Instructions

#### 1. Install Dependencies
```bash
cd backend
npm install
```

#### 2. Set Up Environment Variables
Copy the example environment file and configure:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your values, especially:
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `JWT_SECRET`: Generate with `openssl rand -base64 32`
- `SARVAM_API_KEY`: Get from sarvam.ai dashboard

#### 3. Start the Development Server
```bash
npm run dev
```

The server will start on `http://localhost:4000`.

#### 4. Test the Backend

##### Test MongoDB Connection
Visit: http://localhost:4000/api/health
Expected response: `{ "ok": true }`

##### Test Registration
```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123"
  }'
```

Expected response (201 Created):
```json
{
  "user": {
    "id": "...",
    "email": "test@example.com",
    "role": "user",
    "profile": {}
  }
}
```

##### Test Login
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123"
  }' -c cookies.txt
```

#### 5. Test CORS Preflight Request
```bash
curl -i -X OPTIONS http://localhost:4000/api/auth/login \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,authorization"
```

Expected: `200 OK` with proper CORS headers including `Access-Control-Allow-Origin: http://localhost:3000`.

---

## Render Deployment

### Step 1: Prepare Your Repository

#### 1.1 Add .gitignore
Ensure these files are in `.gitignore`:
```
.env
.env.local
node_modules/
.DS_Store
*.log
```

#### 1.2 Verify Environment Variables
Create a comprehensive `.env` file for deployment (do NOT commit to Git):

```bash
cd backend
# Create your own .env with production values
cp .env.example .env
# Edit .env with production values
```

Required production environment variables:
- `NODE_ENV=production`
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `JWT_SECRET`: Strong secret (minimum 32 characters)
- `FRONTEND_ORIGIN`: HTTPS URL of your production frontend
- `SARVAM_API_KEY`: From sarvam.ai dashboard

#### 1.3 Update package.json Scripts
The following scripts are already configured in `package.json`:
```json
"scripts": {
  "start": "node src/server.js",
  "dev": "node --watch src/server.js",
  "test": "echo \"Error: no test specified\" && exit 1"
}
```

### Step 2: Deploy to Render

#### 2.1 Create a New Web Service on Render

1. Go to https://render.com and sign in/sign up
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure the service:

**Build Command:**
```bash
cd backend && npm install
```

**Start Command:**
```bash
npm start
```

**Environment Variables:**
Click "Advanced" and add all environment variables from your `.env` file:
- `NODE_ENV=production`
- `MONGODB_URI=your-mongodb-connection-string`
- `JWT_SECRET=your-strong-secret`
- `JWT_EXPIRES_IN=7d`
- `FRONTEND_ORIGIN=https://your-production-frontend.vercel.app`
- `PORT=auto` (Render sets this automatically)
- `SARVAM_API_KEY=your-sarvam-api-key`
- `SARVAM_BASE_URL=https://api.sarvam.ai`
- `SARVAM_STT_MODEL=saaras:v4`
- `SARVAM_CHAT_MODEL=sarvam-105b`
- `SARVAM_INTENT_MODEL=sarvam-105b-conversations`
- `SARVAM_DECISION_MODEL=sarvam-prism`
- `SARVAM_TTS_MODEL=bulbul:v4-flash`
- `SARVAM_TTS_VOICE=simran_en_customer`
- `SARVAM_VISION_MODEL=gemma4`
- `SARVAM_TTS_CLIP_MODEL=bulbul:v4-pro`
- `SARVAM_TTS_CLIP_VOICE=aparna_en_companion`

#### 2.2 Deploy

Click "Create Web Service" and wait for deployment to complete. This may take 3-5 minutes.

#### 2.3 Verify Deployment

Once deployed:
1. Visit your backend URL (e.g., `https://your-app.onrender.com`)
2. Test the health endpoint: `https://your-app.onrender.com/api/health`
3. Expected response: `{ "ok": true }`

---

## MongoDB Atlas Configuration

### Create a Database User

1. Go to MongoDB Atlas dashboard
2. Click "Database Access" in the left sidebar
3. Click "Add New Database User"
4. Choose "Password" authentication
5. Set a strong password
6. Grant `Read and write to any database` permissions
7. Save the user

### Configure Network Access

1. Click "Network Access" in the left sidebar
2. Click "Add IP Address"
3. Choose "Allow Access from Anywhere" (0.0.0.0/0) for development
   - For production, use specific IP addresses only
4. Save the settings

### Get Connection String

1. Click your cluster in MongoDB Atlas
2. Click "Connect" → "Connect your application"
3. Choose "Drivers" → select "Node.js"
4. Copy the connection string
5. Replace `<password>` with your database user password
6. Use this in your `MONGODB_URI` environment variable

---

## Frontend Hosting (Vercel)

### Step 1: Deploy Frontend to Vercel

#### 1.1 Install Vercel CLI (Optional, for local preview)
```bash
npm i -g vercel
```

#### 1.2 Deploy via Web Interface

1. Push your frontend code to GitHub
2. Go to https://vercel.com/new
3. Connect your GitHub repository
4. Import the project
5. Configure:
   - **Framework Preset:** Next.js
   - **Root Directory:** (leave empty or specify if needed)
   - **Build Command:** `next build`
   - **Output Directory:** `.next`
6. Add environment variables:
   - `NEXT_PUBLIC_API_URL`: Your deployed backend URL

#### 1.3 Deploy

Click "Deploy" and wait for deployment to complete.

Your frontend will be available at a URL like: `https://your-app.vercel.app`

### Step 2: Configure Backend CORS

Update your backend's `FRONTEND_ORIGIN` environment variable to match your Vercel frontend URL:

```
FRONTEND_ORIGIN=https://your-app.vercel.app
```

Deploy the backend again with this update.

---

## Security Checklist

Before deploying, verify:

- [ ] `.env` files are in `.gitignore` and NOT committed to Git
- [ ] `JWT_SECRET` is at least 32 characters long
- [ ] MongoDB connection string uses database authentication
- [ ] CORS is configured with specific origins (not wildcard)
- [ ] Passwords are hashed using bcrypt before storage
- [ ] All sensitive API keys are stored in environment variables
- [ ] `NODE_ENV=production` is set for production deployments
- [ ] HTTPS is used for all production URLs

---

## Environment Variables Summary

### Required (Must Set)
- `MONGODB_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: For JWT token signing
- `FRONTEND_ORIGIN`: Frontend domain for CORS

### Optional (With Defaults)
- `JWT_EXPIRES_IN`: Token expiration time (default: "7d")
- `PORT`: Server port (auto-detected in production)
- `NODE_ENV`: Environment mode (development/production)

### Sarvam AI API (Required for AI Features)
- `SARVAM_API_KEY`: From sarvam.ai dashboard
- Other Sarvam model configurations

---

## Troubleshooting

### MongoDB Connection Fails
- Verify network access rules in MongoDB Atlas
- Check that database user has correct permissions
- Ensure connection string uses the correct password

### CORS Errors
- Verify `FRONTEND_ORIGIN` matches your frontend URL exactly (including https://)
- Check browser console for specific CORS error messages

### JWT Token Issues
- Ensure `JWT_SECRET` is at least 16 characters
- Verify token expiration time in `JWT_EXPIRES_IN`

### Registration/Login Not Working
- Check MongoDB connection logs
- Verify bcrypt is properly hashing passwords
- Inspect browser console for frontend errors

---

## Additional Resources

- [Express.js CORS Documentation](https://expressjs.com/en/resources/middleware/cors.html)
- [MongoDB Atlas Setup Guide](https://www.mongodb.com/docs/atlas/getting-started/)
- [Render Deployment Guide](https://render.com/docs/node-platform)
- [Vercel Deployments Guide](https://vercel.com/docs/deployments)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheats/Password_Storage.html)

---

## Support

For issues or questions:
1. Check the logs in Render dashboard
2. Review MongoDB Atlas connection logs
3. Inspect browser console for frontend errors
4. Verify environment variables in deployment settings
