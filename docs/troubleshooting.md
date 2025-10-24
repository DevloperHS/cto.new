# Troubleshooting Guide

This guide covers common issues you may encounter when developing or using the real-time voice chat application, along with solutions and debugging tips.

## Table of Contents

- [Setup Issues](#setup-issues)
- [API Connection Problems](#api-connection-problems)
- [WebRTC Issues](#webrtc-issues)
- [Audio Problems](#audio-problems)
- [Performance Issues](#performance-issues)
- [Browser Compatibility](#browser-compatibility)
- [Deployment Issues](#deployment-issues)
- [Debug Tools](#debug-tools)

---

## Setup Issues

### Problem: `npm install` fails

**Symptoms**:
- Dependency installation errors
- Node version warnings
- Package conflict messages

**Solutions**:

1. **Check Node.js version**:
```bash
node --version  # Should be 18.x or higher
```

2. **Clear npm cache**:
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

3. **Use correct package manager**:
```bash
# If using yarn
yarn install

# If using pnpm
pnpm install
```

4. **Check for incompatible packages**:
```bash
npm audit
npm audit fix
```

### Problem: Environment variables not loading

**Symptoms**:
- API key errors
- Configuration values are `undefined`
- App crashes on startup

**Solutions**:

1. **Verify file name**: Must be `.env.local` (with dot prefix)

2. **Check file location**: Must be in project root

3. **Restart dev server**: Changes to `.env.local` require restart
```bash
# Stop server (Ctrl+C), then:
npm run dev
```

4. **Check variable naming**:
   - Client-side variables need `NEXT_PUBLIC_` prefix
   - Server-side variables don't

5. **No quotes needed** (usually):
```env
# Correct
GOOGLE_GEMINI_API_KEY=AIzaSyB123...

# Only if value contains spaces
SOME_VAR="value with spaces"
```

### Problem: TypeScript errors on startup

**Symptoms**:
- Type checking fails
- Cannot find module errors
- Declaration file missing

**Solutions**:

1. **Regenerate types**:
```bash
rm -rf .next
npm run dev
```

2. **Check tsconfig.json**:
```bash
# Verify TypeScript configuration
npx tsc --showConfig
```

3. **Install type definitions**:
```bash
npm install --save-dev @types/node @types/react @types/react-dom
```

---

## API Connection Problems

### Problem: Gemini API returns 401 Unauthorized

**Symptoms**:
- "Invalid API key" error
- 401 HTTP response
- Authentication failure

**Solutions**:

1. **Verify API key**:
   - Check for typos
   - Ensure no extra spaces or quotes
   - Confirm key is active in Google AI Studio

2. **Check environment variable**:
```bash
# In development
echo $GOOGLE_GEMINI_API_KEY

# Or check if Next.js sees it
console.log(process.env.GOOGLE_GEMINI_API_KEY) // server-side only
```

3. **Regenerate API key**:
   - Visit https://ai.google.dev/
   - Create new API key
   - Update `.env.local`

### Problem: Gemini API returns 429 Too Many Requests

**Symptoms**:
- "Rate limit exceeded" error
- 429 HTTP response
- Requests being throttled

**Solutions**:

1. **Check rate limits**:
   - Default free tier: 60 requests per minute
   - Monitor usage in Google AI Studio

2. **Implement request throttling**:
```javascript
// Add rate limiting middleware
const rateLimiter = new RateLimiter({
  requestsPerMinute: 60,
  requestsPerDay: 1500
});
```

3. **Add retry logic with exponential backoff**:
```javascript
async function retryWithBackoff(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (error.status === 429 && i < maxRetries - 1) {
        await new Promise(resolve => 
          setTimeout(resolve, Math.pow(2, i) * 1000)
        );
      } else {
        throw error;
      }
    }
  }
}
```

4. **Upgrade API quota**: Contact Google for higher limits

### Problem: API requests timeout

**Symptoms**:
- Long wait times
- "Request timeout" errors
- No response from API

**Solutions**:

1. **Check network connectivity**:
```bash
curl https://generativelanguage.googleapis.com
```

2. **Increase timeout**:
```javascript
const response = await fetch(apiUrl, {
  method: 'POST',
  signal: AbortSignal.timeout(30000) // 30 seconds
});
```

3. **Check API endpoint**:
```javascript
// Verify correct endpoint
console.log(process.env.NEXT_PUBLIC_GEMINI_API_ENDPOINT);
```

4. **Monitor API status**: https://status.cloud.google.com/

---

## WebRTC Issues

### Problem: Cannot access microphone

**Symptoms**:
- "Permission denied" error
- `getUserMedia()` fails
- No audio input detected

**Solutions**:

1. **Check browser permissions**:
   - Look for microphone icon in address bar
   - Grant microphone access when prompted

2. **Verify HTTPS**:
   - `getUserMedia()` requires HTTPS (except localhost)
   - Check URL starts with `https://`

3. **Check browser support**:
```javascript
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  console.error('getUserMedia not supported');
}
```

4. **Test microphone access**:
```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  console.log('Microphone access granted');
  stream.getTracks().forEach(track => track.stop());
} catch (error) {
  console.error('Microphone access denied:', error);
}
```

5. **Check OS permissions**:
   - macOS: System Preferences → Security & Privacy → Microphone
   - Windows: Settings → Privacy → Microphone
   - Linux: Check ALSA/PulseAudio settings

### Problem: WebRTC connection fails

**Symptoms**:
- "Failed to create peer connection"
- ICE connection state: failed
- No audio transmitted

**Solutions**:

1. **Check ICE servers**:
```javascript
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};
```

2. **Monitor connection state**:
```javascript
peerConnection.addEventListener('iceconnectionstatechange', () => {
  console.log('ICE connection state:', peerConnection.iceConnectionState);
});
```

3. **Use TURN server** (for restrictive networks):
```javascript
iceServers: [
  { urls: 'stun:stun.l.google.com:19302' },
  {
    urls: 'turn:your-turn-server.com:3478',
    username: 'user',
    credential: 'pass'
  }
]
```

4. **Check firewall settings**:
   - Allow UDP ports 49152-65535
   - Allow TCP ports 80 and 443

5. **Debug with webrtc-internals**:
   - Chrome: Navigate to `chrome://webrtc-internals/`
   - Firefox: Navigate to `about:webrtc`

### Problem: ICE candidates not gathering

**Symptoms**:
- No ICE candidates found
- Connection hangs in "checking" state
- `icecandidate` event not firing

**Solutions**:

1. **Verify event listener**:
```javascript
peerConnection.addEventListener('icecandidate', (event) => {
  if (event.candidate) {
    console.log('ICE candidate:', event.candidate);
  } else {
    console.log('ICE gathering complete');
  }
});
```

2. **Check network connectivity**:
```bash
# Test STUN server reachability
nc -u stun.l.google.com 19302
```

3. **Wait for gathering complete**:
```javascript
await new Promise((resolve) => {
  if (peerConnection.iceGatheringState === 'complete') {
    resolve();
  } else {
    peerConnection.addEventListener('icegatheringstatechange', () => {
      if (peerConnection.iceGatheringState === 'complete') {
        resolve();
      }
    });
  }
});
```

---

## Audio Problems

### Problem: No audio playback

**Symptoms**:
- Can speak but can't hear response
- Audio element not playing
- Silent output

**Solutions**:

1. **Check browser autoplay policy**:
```javascript
// Require user interaction before playing
button.addEventListener('click', async () => {
  await audioElement.play();
});
```

2. **Verify audio element**:
```javascript
audioElement.addEventListener('error', (e) => {
  console.error('Audio error:', e);
});

console.log('Audio paused:', audioElement.paused);
console.log('Audio volume:', audioElement.volume);
```

3. **Check mute state**:
```javascript
audioElement.muted = false;
audioElement.volume = 1.0;
```

4. **Verify audio track**:
```javascript
const audioTracks = stream.getAudioTracks();
console.log('Audio tracks:', audioTracks.length);
audioTracks.forEach(track => {
  console.log('Track enabled:', track.enabled);
});
```

### Problem: Poor audio quality

**Symptoms**:
- Robotic/distorted voice
- Choppy audio
- Echo or feedback

**Solutions**:

1. **Enable audio enhancements**:
```javascript
const constraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  }
};
```

2. **Adjust bitrate**:
```javascript
// Increase for better quality
const opusConfig = {
  bitrate: 96000 // 96 kbps
};
```

3. **Check network conditions**:
```javascript
peerConnection.getStats().then(stats => {
  stats.forEach(report => {
    if (report.type === 'inbound-rtp' && report.mediaType === 'audio') {
      console.log('Packet loss:', report.packetsLost);
      console.log('Jitter:', report.jitter);
    }
  });
});
```

4. **Use headphones**: Prevents echo/feedback

5. **Check CPU usage**: High CPU can cause audio degradation

### Problem: Audio latency/delay

**Symptoms**:
- Long delay between speaking and response
- Out-of-sync audio
- Noticeable lag

**Solutions**:

1. **Reduce buffer size**:
```javascript
const audioContext = new AudioContext({
  latencyHint: 'interactive', // or use specific values
  sampleRate: 48000
});
```

2. **Use smaller Opus frame size**:
```javascript
const opusConfig = {
  frameSize: 10 // 10ms frames (vs 20ms default)
};
```

3. **Monitor latency**:
```javascript
console.log('Audio context latency:', audioContext.baseLatency);
console.log('Output latency:', audioContext.outputLatency);
```

4. **Check network latency**:
```bash
ping generativelanguage.googleapis.com
```

5. **Optimize client-side processing**: Minimize audio processing in JS

---

## Performance Issues

### Problem: High CPU usage

**Symptoms**:
- Browser becomes slow/unresponsive
- Fan noise/heat
- Audio dropouts

**Solutions**:

1. **Reduce Opus complexity**:
```javascript
const opusConfig = {
  complexity: 5 // Lower = less CPU (default is 9)
};
```

2. **Limit audio processing**:
```javascript
// Disable unnecessary processing
const constraints = {
  audio: {
    noiseSuppression: false, // If not needed
    autoGainControl: false
  }
};
```

3. **Monitor performance**:
```javascript
const startTime = performance.now();
// ... operation ...
const endTime = performance.now();
console.log(`Operation took ${endTime - startTime}ms`);
```

4. **Use Web Workers**: Offload processing to background threads

5. **Profile with DevTools**: Use Chrome Performance tab

### Problem: High memory usage

**Symptoms**:
- Browser crashes
- "Out of memory" errors
- Slow performance over time

**Solutions**:

1. **Clean up resources**:
```javascript
// Stop tracks when done
stream.getTracks().forEach(track => track.stop());

// Close peer connection
peerConnection.close();

// Clear audio buffers
audioElement.src = '';
audioElement.load();
```

2. **Limit buffer accumulation**:
```javascript
// Clear old audio chunks
if (audioChunks.length > MAX_CHUNKS) {
  audioChunks = audioChunks.slice(-MAX_CHUNKS);
}
```

3. **Monitor memory**:
```javascript
if (performance.memory) {
  console.log('Used JS heap:', performance.memory.usedJSHeapSize);
  console.log('Total JS heap:', performance.memory.totalJSHeapSize);
}
```

---

## Browser Compatibility

### Problem: Feature not supported in Safari

**Symptoms**:
- "Not supported" errors
- Missing API methods
- Unexpected behavior

**Solutions**:

1. **Check feature support**:
```javascript
if ('mediaDevices' in navigator) {
  // Supported
} else {
  // Show fallback UI
  console.error('MediaDevices API not supported');
}
```

2. **Use polyfills**: For older browsers

3. **Provide fallback**: Gracefully degrade functionality

4. **Check Can I Use**: https://caniuse.com/

### Problem: Different behavior across browsers

**Solutions**:

1. **Test on multiple browsers**: Chrome, Firefox, Safari, Edge

2. **Use standard APIs**: Avoid browser-specific features

3. **Check browser version**:
```javascript
const userAgent = navigator.userAgent;
console.log('Browser:', userAgent);
```

---

## Deployment Issues

### Problem: Works locally but not in production

**Symptoms**:
- API calls fail in production
- WebRTC doesn't connect
- Environment variables missing

**Solutions**:

1. **Check HTTPS**: WebRTC requires HTTPS in production

2. **Verify environment variables**:
   - Ensure all variables are set in deployment platform
   - Check variable names match exactly

3. **Check API endpoint**:
```javascript
console.log('API endpoint:', process.env.NEXT_PUBLIC_GEMINI_API_ENDPOINT);
```

4. **Review build logs**: Look for errors during build

5. **Test production build locally**:
```bash
npm run build
npm start
```

### Problem: CORS errors

**Symptoms**:
- "Blocked by CORS policy" errors
- API requests fail from browser

**Solutions**:

1. **Check API endpoint CORS settings**

2. **Use API routes as proxy**:
```javascript
// app/api/gemini/route.ts
export async function POST(request: Request) {
  // Proxy request to Gemini API
  const response = await fetch(geminiApiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.GOOGLE_GEMINI_API_KEY}`
    },
    body: await request.text()
  });
  return response;
}
```

3. **Configure Next.js headers**:
```javascript
// next.config.js
async headers() {
  return [
    {
      source: '/api/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
        { key: 'Access-Control-Allow-Methods', value: 'GET,POST' },
      ],
    },
  ];
}
```

---

## Debug Tools

### Chrome DevTools

1. **WebRTC Internals**: `chrome://webrtc-internals/`
   - View all peer connections
   - Monitor ICE candidates
   - Check audio/video stats

2. **Console**: View errors and logs

3. **Network Tab**: Monitor API requests

4. **Performance Tab**: Profile CPU/memory usage

### Firefox DevTools

1. **WebRTC Debug**: `about:webrtc`
2. **Console**: View errors and logs
3. **Network Monitor**: Track requests

### Logging Configuration

```javascript
// Enable verbose logging in development
if (process.env.NODE_ENV === 'development') {
  console.log('WebRTC config:', config);
  console.log('Audio constraints:', constraints);
}
```

### Network Testing

```bash
# Test API connectivity
curl -X POST https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent \
  -H "Content-Type: application/json" \
  -H "x-goog-api-key: YOUR_API_KEY" \
  -d '{"contents":[{"parts":[{"text":"Hello"}]}]}'

# Test STUN server
stunclient stun.l.google.com 19302
```

---

## Getting Help

If you're still experiencing issues:

1. **Check GitHub Issues**: See if others have reported similar problems
2. **Review Documentation**: Re-read relevant docs sections
3. **Enable Debug Mode**: Set `NEXT_PUBLIC_DEBUG_MODE=true`
4. **Collect Debug Info**:
   - Browser version
   - Error messages
   - Console logs
   - Network logs from DevTools
5. **Create GitHub Issue**: Include all debug info and steps to reproduce

## Additional Resources

- [Next.js Troubleshooting](https://nextjs.org/docs/messages)
- [WebRTC Troubleshooting](https://webrtc.org/getting-started/testing)
- [MDN Browser Compatibility](https://developer.mozilla.org/en-US/docs/Web/API)
- [Google AI Support](https://ai.google.dev/support)
