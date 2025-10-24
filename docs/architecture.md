# Architecture and Data Flow

This document provides detailed architecture diagrams and explanations of how data flows through the real-time voice chat application.

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         User's Browser                          │
│                                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │              React Application (Next.js)               │   │
│  │                                                        │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  │   │
│  │  │   UI Layer   │  │  Audio Layer │  │  WebRTC    │  │   │
│  │  │  Components  │→→│  Processing  │→→│ Connection │  │   │
│  │  └──────────────┘  └──────────────┘  └────────────┘  │   │
│  │         ↑                  ↑                  ↑        │   │
│  │         │                  │                  │        │   │
│  │         ↓                  ↓                  ↓        │   │
│  │  ┌──────────────────────────────────────────────┐    │   │
│  │  │         State Management (React Hooks)        │    │   │
│  │  └──────────────────────────────────────────────┘    │   │
│  └────────────────────────────────────────────────────┘   │
│                              ↕                              │
│  ┌────────────────────────────────────────────────────┐   │
│  │          Web Audio API / MediaDevices              │   │
│  └────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                               ↕ HTTPS/WebRTC
┌─────────────────────────────────────────────────────────────────┐
│                      Next.js API Routes                         │
│                                                                 │
│  ┌─────────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │  Authentication │  │ Rate Limiting│  │  Request Proxy  │  │
│  │    Middleware   │→→│  Middleware  │→→│   to Gemini     │  │
│  └─────────────────┘  └──────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                               ↕ HTTPS
┌─────────────────────────────────────────────────────────────────┐
│              Google Gemini Multimodal Live API                  │
│                                                                 │
│  ┌─────────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │ Audio Processing│  │   AI Model   │  │ Response Gen.   │  │
│  │   & Analysis    │→→│   Inference  │→→│ (Audio + Text)  │  │
│  └─────────────────┘  └──────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Audio Capture Flow

### Step-by-Step Audio Capture Process

```
User speaks into microphone
         │
         ↓
┌─────────────────────────────────────────────┐
│  1. Browser MediaDevices API                │
│     navigator.mediaDevices.getUserMedia()   │
│                                             │
│     - Request microphone access             │
│     - Apply audio constraints               │
│       • Echo cancellation: enabled          │
│       • Noise suppression: enabled          │
│       • Auto gain control: enabled          │
│       • Sample rate: 48kHz                  │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  2. MediaStream Created                     │
│                                             │
│     - Audio track obtained                  │
│     - Track enabled and active              │
│     - Raw PCM audio stream                  │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  3. Web Audio API Processing                │
│                                             │
│     AudioContext                            │
│          ↓                                  │
│     Source Node (from MediaStream)          │
│          ↓                                  │
│     AnalyserNode (for visualization)        │
│          ↓                                  │
│     GainNode (volume control)               │
│          ↓                                  │
│     Destination (to WebRTC)                 │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  4. RTCPeerConnection                       │
│                                             │
│     - Add audio track to connection         │
│     - Create offer/answer                   │
│     - Exchange ICE candidates               │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  5. Opus Encoding                           │
│                                             │
│     - Encode PCM to Opus                    │
│     - Bitrate: 64 kbps                      │
│     - Frame size: 20ms                      │
│     - FEC enabled                           │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  6. RTP Packetization                       │
│                                             │
│     - Split into RTP packets                │
│     - Add sequence numbers                  │
│     - Add timestamps                        │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  7. Network Transmission                    │
│                                             │
│     - Send over UDP (SRTP)                  │
│     - Through NAT/Firewall (STUN/TURN)      │
│     - To Gemini API endpoint                │
└─────────────────────────────────────────────┘
         │
         ↓
    Gemini API receives audio
```

## Response Flow

### Step-by-Step Response Processing

```
Gemini API processes audio and generates response
         │
         ↓
┌─────────────────────────────────────────────┐
│  1. AI Processing                           │
│                                             │
│     - Audio transcription                   │
│     - Context understanding                 │
│     - Response generation                   │
│     - Text-to-speech synthesis              │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  2. Response Encoding                       │
│                                             │
│     - Audio: Encoded as Opus                │
│     - Text: JSON payload                    │
│     - Metadata: Timing, confidence, etc.    │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  3. Network Transmission                    │
│                                             │
│     - RTP packets over WebRTC               │
│     - SRTP for security                     │
│     - Through same peer connection          │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  4. RTCPeerConnection Receives              │
│                                             │
│     - Receive RTP packets                   │
│     - Handle jitter buffer                  │
│     - Detect packet loss                    │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  5. Opus Decoding                           │
│                                             │
│     - Decode Opus to PCM                    │
│     - Apply FEC if packets lost             │
│     - Reconstruct audio stream              │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  6. Web Audio API Playback                  │
│                                             │
│     Remote Audio Track                      │
│          ↓                                  │
│     Audio Context                           │
│          ↓                                  │
│     Source Node                             │
│          ↓                                  │
│     AnalyserNode (visualization)            │
│          ↓                                  │
│     GainNode (volume control)               │
│          ↓                                  │
│     Destination (speakers)                  │
└─────────────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────────────┐
│  7. Audio Output                            │
│                                             │
│     - Play through browser audio system     │
│     - User hears response                   │
└─────────────────────────────────────────────┘
         │
         ↓
    User hears AI response
```

## WebRTC Connection Establishment

### ICE Connection Flow

```
┌──────────────────┐                      ┌──────────────────┐
│   Client Browser │                      │   Gemini API     │
└──────────────────┘                      └──────────────────┘
         │                                         │
         │  1. Create RTCPeerConnection            │
         │─────────────────────────────────────────│
         │                                         │
         │  2. Add audio track                     │
         │─────────────────────────────────────────│
         │                                         │
         │  3. Create offer (SDP)                  │
         │─────────────────────────────────────────│
         │                                         │
         │  4. Set local description               │
         │─────────────────────────────────────────│
         │                                         │
         │  5. Send offer to Gemini API            │
         │────────────────────────────────────────→│
         │                                         │
         │                                         │  6. Process offer
         │                                         │
         │                                         │  7. Create answer
         │                                         │
         │  8. Receive answer (SDP)                │
         │←────────────────────────────────────────│
         │                                         │
         │  9. Set remote description              │
         │─────────────────────────────────────────│
         │                                         │
         │  10. Start ICE gathering                │
         │─────────────────────────────────────────│
         │                                         │
         │  11. Send ICE candidates                │
         │────────────────────────────────────────→│
         │                                         │
         │  12. Receive ICE candidates             │
         │←────────────────────────────────────────│
         │                                         │
         │  13. Add ICE candidates                 │
         │─────────────────────────────────────────│
         │                                         │
         │  14. ICE connection established         │
         │←═══════════════════════════════════════→│
         │                                         │
         │  15. Audio streaming begins             │
         │←═══════════════════════════════════════→│
         │       (bidirectional audio)             │
```

### Connection State Transitions

```
new
 │
 ↓
connecting ──────────────┐
 │                       │
 ↓                       │
connected                │ (if timeout/error)
 │                       │
 │                       ↓
 │                   failed ←──────┐
 │                       │         │
 │ (if network change)   │         │
 │                       ↓         │
 ↓                   disconnected ─┘
closed
```

## Component Architecture

### Frontend Component Hierarchy

```
App (Root)
│
├── Layout
│   ├── Header
│   │   ├── Logo
│   │   └── StatusIndicator
│   │
│   ├── Main Content
│   │   │
│   │   ├── VoiceChatContainer
│   │   │   │
│   │   │   ├── ConnectionManager
│   │   │   │   ├── ConnectionButton
│   │   │   │   ├── StatusDisplay
│   │   │   │   └── ErrorDisplay
│   │   │   │
│   │   │   ├── AudioControls
│   │   │   │   ├── MicrophoneToggle
│   │   │   │   ├── VolumeControl
│   │   │   │   └── AudioVisualizer
│   │   │   │
│   │   │   ├── ConversationDisplay
│   │   │   │   ├── TranscriptList
│   │   │   │   │   └── TranscriptItem (multiple)
│   │   │   │   └── ScrollToBottom
│   │   │   │
│   │   │   └── SettingsPanel
│   │   │       ├── AudioSettings
│   │   │       ├── QualitySettings
│   │   │       └── DebugInfo
│   │   │
│   │   └── ErrorBoundary
│   │
│   └── Footer
│       ├── Links
│       └── Version Info
│
└── Providers
    ├── AudioContextProvider
    ├── WebRTCProvider
    └── GeminiAPIProvider
```

## Data Flow Diagram

### State Management Flow

```
┌─────────────────────────────────────────────────────────────┐
│                      Global State                           │
│                                                             │
│  ┌──────────────┐  ┌───────────────┐  ┌─────────────────┐ │
│  │ Connection   │  │ Audio Stream  │  │  Conversation   │ │
│  │   State      │  │     State     │  │     History     │ │
│  │              │  │               │  │                 │ │
│  │ - status     │  │ - isRecording │  │ - messages[]    │ │
│  │ - quality    │  │ - isPlaying   │  │ - timestamps    │ │
│  │ - latency    │  │ - audioLevel  │  │ - metadata      │ │
│  └──────────────┘  └───────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
         │                    │                      │
         ↓                    ↓                      ↓
┌────────────────────────────────────────────────────────────┐
│                      React Hooks                           │
│                                                            │
│  useConnection()  useAudioStream()  useConversation()     │
└────────────────────────────────────────────────────────────┘
         │                    │                      │
         ↓                    ↓                      ↓
┌────────────────────────────────────────────────────────────┐
│                    React Components                        │
│                                                            │
│  ConnectionButton  AudioControls  ConversationDisplay      │
└────────────────────────────────────────────────────────────┘
         │                    │                      │
         ↓                    ↓                      ↓
┌────────────────────────────────────────────────────────────┐
│                         User                               │
└────────────────────────────────────────────────────────────┘
```

## API Communication Flow

### Client-Server Interaction

```
┌──────────────┐                           ┌──────────────┐
│   Browser    │                           │  Next.js API │
│  (Frontend)  │                           │    Routes    │
└──────────────┘                           └──────────────┘
       │                                           │
       │  1. POST /api/gemini/connect            │
       │──────────────────────────────────────────→│
       │     Headers: Content-Type, etc.          │
       │     Body: { config, audioConstraints }   │
       │                                           │
       │                                           │  2. Validate request
       │                                           │
       │                                           │  3. Check rate limits
       │                                           │
       │                                           │  4. Authenticate
       │                                           │
       │                                           │  5. Call Gemini API
       │                                           │  ┌──────────────┐
       │                                           │──│  Gemini API  │
       │                                           │←─│              │
       │                                           │  └──────────────┘
       │  6. Return connection details             │
       │←──────────────────────────────────────────│
       │     Status: 200                           │
       │     Body: { sessionId, iceServers, ... }  │
       │                                           │
       │  7. WebRTC connection (P2P)              │
       │═══════════════════════════════════════════════→ Gemini API
       │           (audio streaming)               │   (bypasses Next.js)
       │                                           │
```

## Latency Budget

### End-to-End Latency Breakdown

```
┌─────────────────────────────────────────────────────────┐
│                    User speaks                          │
└─────────────────────────────────────────────────────────┘
                         ↓ ~5ms
┌─────────────────────────────────────────────────────────┐
│  Audio capture (microphone → browser)                   │
└─────────────────────────────────────────────────────────┘
                         ↓ ~5ms
┌─────────────────────────────────────────────────────────┐
│  Web Audio API processing                               │
└─────────────────────────────────────────────────────────┘
                         ↓ ~20ms
┌─────────────────────────────────────────────────────────┐
│  Opus encoding (frame buffering)                        │
└─────────────────────────────────────────────────────────┘
                         ↓ ~10ms
┌─────────────────────────────────────────────────────────┐
│  Network transmission (client → server)                 │
└─────────────────────────────────────────────────────────┘
                         ↓ ~50-150ms
┌─────────────────────────────────────────────────────────┐
│  Gemini API processing (STT + AI + TTS)                 │
└─────────────────────────────────────────────────────────┘
                         ↓ ~100-500ms
┌─────────────────────────────────────────────────────────┐
│  Network transmission (server → client)                 │
└─────────────────────────────────────────────────────────┘
                         ↓ ~50-150ms
┌─────────────────────────────────────────────────────────┐
│  Opus decoding                                          │
└─────────────────────────────────────────────────────────┘
                         ↓ ~20ms
┌─────────────────────────────────────────────────────────┐
│  Web Audio API playback buffering                       │
└─────────────────────────────────────────────────────────┘
                         ↓ ~5ms
┌─────────────────────────────────────────────────────────┐
│  Audio output (browser → speakers)                      │
└─────────────────────────────────────────────────────────┘
                         ↓ ~5ms
┌─────────────────────────────────────────────────────────┐
│                    User hears response                  │
└─────────────────────────────────────────────────────────┘

Total Latency: 270-870ms
Target: < 500ms for natural conversation
```

## Error Handling Flow

### Error Propagation and Recovery

```
Error Occurs
     │
     ↓
┌────────────────────────────────────┐
│  Detect Error Type                 │
│                                    │
│  - Network error                   │
│  - API error                       │
│  - WebRTC error                    │
│  - Audio error                     │
│  - Permission error                │
└────────────────────────────────────┘
     │
     ├─────────────────┬─────────────────┬─────────────────┐
     ↓                 ↓                 ↓                 ↓
┌─────────┐    ┌──────────────┐  ┌──────────────┐  ┌──────────┐
│Retryable│    │Non-Retryable │  │   Critical   │  │User Error│
└─────────┘    └──────────────┘  └──────────────┘  └──────────┘
     │                 │                 │                 │
     ↓                 ↓                 ↓                 ↓
┌─────────┐    ┌──────────────┐  ┌──────────────┐  ┌──────────┐
│ Retry   │    │   Log Error  │  │ Disconnect   │  │  Show    │
│ Logic   │    │   & Show     │  │ & Clean Up   │  │  Toast   │
│         │    │   Message    │  │              │  │ Message  │
└─────────┘    └──────────────┘  └──────────────┘  └──────────┘
     │                 │                 │                 │
     └─────────────────┴─────────────────┴─────────────────┘
                              │
                              ↓
                    ┌──────────────────┐
                    │  Update UI State │
                    │  - Show error    │
                    │  - Disable button│
                    │  - Log telemetry │
                    └──────────────────┘
```

## Security Architecture

### Security Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser Security                         │
│                                                             │
│  - HTTPS enforced                                           │
│  - Content Security Policy (CSP)                            │
│  - Microphone permissions                                   │
│  - CORS policies                                            │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                 Next.js Middleware                          │
│                                                             │
│  - Rate limiting                                            │
│  - Request validation                                       │
│  - CSRF protection                                          │
│  - Security headers                                         │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    API Authentication                       │
│                                                             │
│  - API key stored server-side only                          │
│  - Environment variable protection                          │
│  - Request signing                                          │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  WebRTC Security (SRTP)                     │
│                                                             │
│  - End-to-end encryption                                    │
│  - Secure RTP (SRTP)                                        │
│  - DTLS for key exchange                                    │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    Gemini API Security                      │
│                                                             │
│  - TLS encryption                                           │
│  - API authentication                                       │
│  - Data privacy compliance                                  │
└─────────────────────────────────────────────────────────────┘
```

## Deployment Architecture

### Production Deployment

```
┌─────────────────────────────────────────────────────────────┐
│                         Users                               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      CDN / Edge Network                     │
│                      (Vercel Edge)                          │
│                                                             │
│  - Static assets cached                                     │
│  - Geographically distributed                               │
│  - DDoS protection                                          │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                   Next.js Application                       │
│                   (Serverless Functions)                    │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   SSR Pages  │  │  API Routes  │  │ Edge Runtime │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ↓                               ↓
┌──────────────────────┐        ┌──────────────────────┐
│   External Services  │        │   Monitoring &       │
│                      │        │   Logging            │
│  - Gemini API        │        │                      │
│  - STUN/TURN servers │        │  - Error tracking    │
│  - Analytics         │        │  - Performance       │
└──────────────────────┘        │  - Usage metrics     │
                                └──────────────────────┘
```

## References

For more detailed information, see:

- [API References](./api-references.md)
- [Audio Codecs](./audio-codecs.md)
- [Troubleshooting](./troubleshooting.md)
- [Environment Variables](./environment-variables.md)
