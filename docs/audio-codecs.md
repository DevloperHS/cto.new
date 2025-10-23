# Audio Codecs and Format Specifications

This document describes the audio codecs, formats, and configurations used in the real-time voice chat application.

## Overview

The application uses WebRTC for real-time audio transmission, which requires careful consideration of audio codecs, sample rates, and encoding parameters to balance quality and latency.

## Supported Audio Codecs

### Opus (Recommended)

**Opus** is the primary codec used for WebRTC audio streaming in this application.

- **Type**: Lossy audio compression
- **Standardization**: RFC 6716, IETF standard
- **Bitrate**: 6 kbps to 510 kbps
- **Sample Rates**: 8, 12, 16, 24, 48 kHz
- **Latency**: 5-66.5 ms algorithmic delay
- **Channels**: Mono or stereo

#### Why Opus?

1. **Low latency**: Optimized for real-time communication
2. **Adaptive bitrate**: Automatically adjusts to network conditions
3. **Wide compatibility**: Mandatory codec for WebRTC
4. **High quality**: Better quality than other codecs at similar bitrates
5. **Versatile**: Handles both speech and music well

#### Opus Configuration

```javascript
const opusConfig = {
  codec: 'opus',
  mimeType: 'audio/ogg; codecs=opus',
  sampleRate: 48000,      // 48 kHz (highest quality)
  channelCount: 1,        // Mono (sufficient for voice)
  bitrate: 64000,         // 64 kbps (good quality for speech)
  complexity: 9,          // 0-10, higher = better quality, more CPU
  dtx: true,              // Discontinuous Transmission (saves bandwidth)
  fec: true,              // Forward Error Correction (improves reliability)
  frameSize: 20,          // Frame size in ms (10, 20, 40, 60)
};
```

### G.722 (Legacy Support)

- **Sample Rate**: 16 kHz
- **Bitrate**: 64 kbps
- **Use Case**: Fallback for older systems
- **Note**: Less efficient than Opus

### PCMU/PCMA (G.711)

- **Type**: Uncompressed/minimal compression
- **Sample Rate**: 8 kHz
- **Bitrate**: 64 kbps
- **Use Case**: Maximum compatibility, not recommended for this app
- **Note**: Higher bandwidth, lower quality than modern codecs

## Audio Format Specifications

### Input Audio (Microphone)

#### MediaStream Constraints

```javascript
const audioConstraints = {
  audio: {
    echoCancellation: true,        // Remove echo from speakers
    noiseSuppression: true,         // Reduce background noise
    autoGainControl: true,          // Normalize volume levels
    sampleRate: 48000,              // 48 kHz for best quality
    channelCount: 1,                // Mono (stereo not needed)
    sampleSize: 16,                 // 16-bit samples
    latency: 0.01,                  // Target 10ms latency
    volume: 1.0,                    // Maximum volume (0.0 - 1.0)
  },
  video: false,
};
```

#### Processing Chain

```
Microphone Input
      ↓
Audio Context (48 kHz, 16-bit)
      ↓
Noise Suppression
      ↓
Echo Cancellation
      ↓
Auto Gain Control
      ↓
Opus Encoding
      ↓
WebRTC Transmission
```

### Output Audio (Playback)

- **Format**: Opus-decoded PCM
- **Sample Rate**: 48 kHz (native browser playback)
- **Bit Depth**: 16-bit or 32-bit float (browser-dependent)
- **Channels**: Mono or stereo (depends on response)
- **Buffer Size**: 256-1024 samples (adjustable for latency vs stability)

## Gemini API Audio Requirements

### Supported Input Formats

The Google Gemini Multimodal Live API accepts:

1. **Raw PCM** (uncompressed)
   - Sample Rate: 16 kHz or 48 kHz
   - Bit Depth: 16-bit signed integer
   - Channels: Mono
   - Encoding: Linear PCM

2. **Opus** (compressed)
   - Container: WebM or Ogg
   - Sample Rate: 48 kHz recommended
   - Channels: Mono recommended

3. **WebM Audio**
   - Codec: Opus
   - Container: WebM
   - Recommended for streaming

### Recommended Configuration for Gemini API

```javascript
const geminiAudioConfig = {
  encoding: 'OPUS',           // Or 'LINEAR16' for PCM
  sampleRateHertz: 48000,     // 48 kHz
  languageCode: 'en-US',      // Adjust based on user language
  model: 'gemini-2.0-flash',  // Or appropriate model version
  audioChannelCount: 1,       // Mono
};
```

## Latency Optimization

### Target Latencies

- **Capture Latency**: < 10 ms
- **Encoding Latency**: 20 ms (Opus frame size)
- **Network Latency**: 50-150 ms (varies by connection)
- **Decoding Latency**: 20 ms
- **Playback Latency**: < 10 ms
- **Total Round Trip**: 110-210 ms (target < 300 ms)

### Reducing Latency

1. **Use Opus with small frame sizes**: 10-20 ms frames
2. **Minimize audio buffering**: Use small buffer sizes in Web Audio API
3. **Enable DTX**: Discontinuous Transmission reduces unnecessary data
4. **Optimize network path**: Use CDN/edge locations close to users
5. **Implement jitter buffer**: Adaptive buffering for network variations

## Browser Compatibility

### Codec Support by Browser

| Codec | Chrome | Firefox | Safari | Edge |
|-------|--------|---------|--------|------|
| Opus  | ✅ Yes | ✅ Yes  | ✅ Yes | ✅ Yes |
| G.722 | ✅ Yes | ✅ Yes  | ⚠️ Partial | ✅ Yes |
| PCMU  | ✅ Yes | ✅ Yes  | ✅ Yes | ✅ Yes |

### Sample Rate Support

- **48 kHz**: Universally supported (recommended)
- **44.1 kHz**: Supported but non-standard for WebRTC
- **16 kHz**: Supported, lower quality but smaller bandwidth
- **8 kHz**: Supported, telephony quality

## Quality vs Bandwidth Trade-offs

### Opus Bitrate Recommendations

| Use Case | Bitrate | Quality | Bandwidth |
|----------|---------|---------|-----------|
| Narrow speech | 12-16 kbps | Acceptable | Very Low |
| Wide speech | 24-32 kbps | Good | Low |
| High-quality speech | 40-64 kbps | Excellent | Medium |
| Music/High fidelity | 96-128 kbps | Outstanding | High |

**For this application**: 64 kbps provides excellent voice quality with reasonable bandwidth usage.

## Audio Processing Techniques

### Echo Cancellation

Removes audio from speakers that's picked up by the microphone.

```javascript
echoCancellation: true  // Enabled by default in constraints
```

### Noise Suppression

Reduces background noise (keyboard, traffic, etc.).

```javascript
noiseSuppression: true  // Highly recommended for voice chat
```

### Auto Gain Control (AGC)

Normalizes volume levels, preventing too loud or too quiet audio.

```javascript
autoGainControl: true  // Prevents volume fluctuations
```

### Voice Activity Detection (VAD)

Detects when user is speaking vs silence.

- **Implementation**: Can be done in JavaScript or rely on Opus DTX
- **Benefit**: Reduces bandwidth and processing during silence
- **Trade-off**: May clip beginning of words if too aggressive

## Troubleshooting Audio Issues

### Poor Audio Quality

**Possible Causes**:
- Low bitrate configuration
- Network congestion
- Packet loss
- CPU overload

**Solutions**:
- Increase Opus bitrate
- Enable Forward Error Correction (FEC)
- Check network conditions
- Reduce complexity setting if CPU-bound

### High Latency

**Possible Causes**:
- Large audio buffers
- Network latency
- Encoding/decoding delays

**Solutions**:
- Reduce buffer sizes
- Use smaller Opus frame sizes (10-20 ms)
- Optimize network path
- Enable DTX to reduce processing

### Echo or Feedback

**Possible Causes**:
- Echo cancellation disabled
- Speaker volume too high
- Poor microphone placement

**Solutions**:
- Ensure `echoCancellation: true`
- Recommend headphones
- Reduce speaker volume

### Audio Drops/Cutouts

**Possible Causes**:
- Network instability
- Insufficient buffering
- Packet loss

**Solutions**:
- Implement adaptive jitter buffer
- Enable FEC (Forward Error Correction)
- Monitor packet loss stats
- Increase buffer size slightly

## Testing Audio Quality

### Browser Tools

1. **Chrome**: `chrome://webrtc-internals/`
   - View codec information
   - Monitor audio levels
   - Check packet loss

2. **Test Microphone**: https://mymictest.com/

3. **WebRTC Test**: https://test.webrtc.org/

### Metrics to Monitor

- **Packet Loss**: Should be < 1%
- **Jitter**: Should be < 30 ms
- **RTT (Round Trip Time)**: Should be < 200 ms
- **Audio Level**: -30 to -10 dBFS (decibels relative to full scale)
- **Bitrate**: Should match configuration (e.g., 64 kbps)

## Advanced Configuration

### Adaptive Bitrate

Dynamically adjust bitrate based on network conditions:

```javascript
const adaptiveBitrate = {
  min: 24000,    // 24 kbps minimum
  max: 96000,    // 96 kbps maximum
  start: 64000,  // 64 kbps starting point
};
```

### Custom Audio Processing

For advanced use cases, implement custom audio processing:

```javascript
const audioContext = new AudioContext({ sampleRate: 48000 });
const analyser = audioContext.createAnalyser();
const gainNode = audioContext.createGain();

// Connect: source → gainNode → analyser → destination
```

## References

- **Opus Codec**: https://opus-codec.org/
- **WebRTC Audio**: https://webrtc.org/getting-started/media-devices
- **RFC 6716 (Opus)**: https://datatracker.ietf.org/doc/html/rfc6716
- **MDN MediaStream API**: https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_API
- **Web Audio API**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
