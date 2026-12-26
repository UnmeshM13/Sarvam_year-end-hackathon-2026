# Fixes Plan for CORS, Auth & MongoDB Integration

## Issues Identified

### 1. CORS Configuration Issue
**Location**: `backend/src/app.js`
**Problem**: CORS middleware is not properly configured to handle preflight requests with correct headers
**Solution**: Fix the CORS configuration to properly handle OPTIONS requests and set correct headers

### 2. Frontend API URL Mismatch
**Location**: `frontend/lib/api.ts` line 136 and `frontend/next.config.ts`
**Problem**: Hardcoded localhost URLs that need environment variable support for production
**Solution**: Use NEXT_PUBLIC_API_URL environment variable for frontend API calls

### 3. Backend Environment Variable Handling
**Location**: `backend/src/config/env.js`
**Problem**: MONGODB_URI and other critical variables need proper handling
**Solution**: Ensure all required environment variables are properly validated and loaded

### 4. Render Deployment Preparation
**Problem**: Backend needs to listen on process.env.PORT for Render deployment
**Solution**: Update server.js to use process.env.PORT with appropriate fallback

## Files to Modify

1. `backend/src/app.js` - Fix CORS configuration
2. `backend/src/server.js` - Add proper port handling
3. `frontend/lib/api.ts` - Use environment variable for API base URL
4. `frontend/next.config.ts` - Update rewrites for production URLs

## Files to Create

1. `.env.example` template files for local development
2. Documentation for deployment setup

## Test Cases

After each fix, verify:
- CORS preflight request succeeds (OPTIONS /api/auth/login)
- Registration endpoint works
- Login endpoint works  
- MongoDB connection is established
- No sensitive data exposed in responses
