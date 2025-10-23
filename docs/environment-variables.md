# Environment Variables

This document describes all environment variables used in the application, their purposes, and configuration details.

## Overview

Environment variables are used to configure the application for different environments (development, staging, production) without hardcoding sensitive information or environment-specific settings.

## File Locations

- **`.env.local`** - Local development (not committed to git)
- **`.env.development`** - Development defaults (can be committed)
- **`.env.production`** - Production defaults (can be committed, no secrets)
- **`.env.test`** - Test environment configuration

**Important**: Never commit `.env.local` or any file containing actual API keys or secrets.

## Required Variables

### Google Gemini API Configuration

#### `GOOGLE_GEMINI_API_KEY`

- **Required**: Yes
- **Type**: String (API Key)
- **Description**: Your Google Gemini API key for authentication
- **How to obtain**:
  1. Visit https://ai.google.dev/
  2. Sign in with your Google account
  3. Navigate to "Get API Key"
  4. Create a new API key or use an existing one
- **Example**: `AIzaSyB1234567890abcdefghijklmnopqrstuvwx`
- **Notes**: Keep this secret and never commit to version control

#### `NEXT_PUBLIC_GEMINI_API_ENDPOINT`

- **Required**: No
- **Type**: String (URL)
- **Default**: `https://generativelanguage.googleapis.com`
- **Description**: The base URL for the Gemini API endpoint
- **Example**: `https://generativelanguage.googleapis.com`
- **Notes**: Override this if using a proxy or custom endpoint

## Optional Variables

### Application Configuration

#### `NEXT_PUBLIC_APP_URL`

- **Required**: No (Yes for production)
- **Type**: String (URL)
- **Default**: `http://localhost:3000`
- **Description**: The public URL where the app is hosted
- **Example**: `https://your-app.vercel.app`
- **Notes**: Used for generating absolute URLs and webhooks

#### `NEXT_PUBLIC_DEBUG_MODE`

- **Required**: No
- **Type**: Boolean (`true` or `false`)
- **Default**: `false`
- **Description**: Enables verbose logging and debug information
- **Example**: `true`
- **Notes**: Should be `false` in production

### WebRTC Configuration

#### `NEXT_PUBLIC_ICE_SERVERS`

- **Required**: No
- **Type**: JSON String
- **Default**: Google's public STUN servers
- **Description**: ICE (Interactive Connectivity Establishment) servers for WebRTC
- **Example**:
```json
[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:your-turn-server.com","username":"user","credential":"pass"}]
```
- **Notes**: May need TURN servers for restrictive networks

#### `NEXT_PUBLIC_AUDIO_CONSTRAINTS`

- **Required**: No
- **Type**: JSON String
- **Default**: `{"echoCancellation":true,"noiseSuppression":true,"autoGainControl":true}`
- **Description**: MediaStream audio constraints
- **Example**: `{"echoCancellation":true,"sampleRate":48000}`
- **Notes**: Customize based on audio quality requirements

### API Rate Limiting

#### `GEMINI_RATE_LIMIT_RPM`

- **Required**: No
- **Type**: Number
- **Default**: `60`
- **Description**: Requests per minute limit for Gemini API
- **Example**: `100`
- **Notes**: Adjust based on your API quota

#### `GEMINI_RATE_LIMIT_RPD`

- **Required**: No
- **Type**: Number
- **Default**: `1500`
- **Description**: Requests per day limit for Gemini API
- **Example**: `2000`
- **Notes**: Helps prevent quota exhaustion

### Performance and Caching

#### `NEXT_PUBLIC_MAX_AUDIO_DURATION_MS`

- **Required**: No
- **Type**: Number
- **Default**: `300000` (5 minutes)
- **Description**: Maximum duration for a single audio session in milliseconds
- **Example**: `600000`
- **Notes**: Prevents excessive API usage

#### `CACHE_TTL_SECONDS`

- **Required**: No
- **Type**: Number
- **Default**: `3600` (1 hour)
- **Description**: Cache time-to-live for API responses
- **Example**: `7200`
- **Notes**: Server-side caching duration

### Logging and Monitoring

#### `LOG_LEVEL`

- **Required**: No
- **Type**: String (`error`, `warn`, `info`, `debug`)
- **Default**: `info`
- **Description**: Logging verbosity level
- **Example**: `debug`
- **Notes**: Use `error` or `warn` in production

#### `ANALYTICS_ENABLED`

- **Required**: No
- **Type**: Boolean (`true` or `false`)
- **Default**: `false`
- **Description**: Enable analytics tracking
- **Example**: `true`
- **Notes**: Requires additional analytics configuration

## Example Configuration Files

### `.env.local` (Development)

```env
# Google Gemini API
GOOGLE_GEMINI_API_KEY=AIzaSyB1234567890abcdefghijklmnopqrstuvwx

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEBUG_MODE=true

# WebRTC
NEXT_PUBLIC_ICE_SERVERS=[{"urls":"stun:stun.l.google.com:19302"}]

# Logging
LOG_LEVEL=debug
```

### `.env.production` (Production - no secrets)

```env
# Application
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
NEXT_PUBLIC_DEBUG_MODE=false

# Rate Limiting
GEMINI_RATE_LIMIT_RPM=60
GEMINI_RATE_LIMIT_RPD=1500

# Logging
LOG_LEVEL=warn
ANALYTICS_ENABLED=true
```

## Security Best Practices

1. **Never commit secrets**: Add `.env.local` to `.gitignore`
2. **Use platform secrets**: Store sensitive variables in your deployment platform's secret manager
3. **Rotate keys regularly**: Change API keys periodically
4. **Limit key permissions**: Use API keys with minimal required permissions
5. **Client vs Server**: Use `NEXT_PUBLIC_` prefix only for client-side variables (non-sensitive)

## Variable Naming Conventions

- **`NEXT_PUBLIC_`**: Exposed to the browser (use for non-sensitive config only)
- **No prefix**: Server-side only (use for API keys and secrets)
- **ALL_CAPS_SNAKE_CASE**: Standard for all environment variables

## Validation

The application validates required environment variables at startup. If any required variable is missing, the application will:

1. Log an error message indicating which variables are missing
2. Provide instructions on how to set them
3. Exit with a non-zero status code (in production)

## Deployment Platform Configuration

### Vercel

1. Go to Project Settings → Environment Variables
2. Add each variable with appropriate scope (Production, Preview, Development)
3. Redeploy for changes to take effect

### Netlify

1. Go to Site Settings → Build & Deploy → Environment
2. Add environment variables
3. Trigger a new deployment

### Docker

Pass environment variables using:

```bash
docker run -e GOOGLE_GEMINI_API_KEY=your_key your-image
```

Or use a `.env` file:

```bash
docker run --env-file .env.local your-image
```

## Troubleshooting

### Variable not loading

- Ensure the variable name is spelled correctly
- Restart the development server after changing `.env.local`
- Check that the file is in the project root
- Verify the variable doesn't have quotes unless needed

### Client vs Server Variables

If a variable isn't accessible in the browser:
- Add `NEXT_PUBLIC_` prefix if it needs to be client-side
- Ensure it doesn't contain sensitive information

### Build-time vs Runtime

- Variables are inlined at build time in Next.js
- Changing variables requires a rebuild
- Use runtime configuration for dynamic values

## References

- [Next.js Environment Variables](https://nextjs.org/docs/app/building-your-application/configuring/environment-variables)
- [Vercel Environment Variables](https://vercel.com/docs/concepts/projects/environment-variables)
- [12-Factor App Config](https://12factor.net/config)
