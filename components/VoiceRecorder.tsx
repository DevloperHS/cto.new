'use client';

import { useState, useEffect, useRef } from 'react';

interface VoiceRecorderProps {
  value: string;
  onChange: (transcription: string) => void;
  onFinalize?: (transcription: string) => void;
  disabled?: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

type SpeechRecognitionResult = ArrayLike<SpeechRecognitionAlternative> & {
  isFinal: boolean;
};

type SpeechRecognitionResultList = ArrayLike<SpeechRecognitionResult>;

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }
}

const normalize = (input: string) => input.replace(/\s+/g, ' ').trim();

export default function VoiceRecorder({ value, onChange, onFinalize, disabled }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const baselineRef = useRef('');

  useEffect(() => {
    if (!isRecording) {
      baselineRef.current = value;
    }
  }, [isRecording, value]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const RecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!RecognitionConstructor) {
      setIsSupported(false);
      return;
    }

    const recognition = new RecognitionConstructor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const alternative = result[0];
        if (!alternative) continue;

        if (result.isFinal) {
          finalTranscript += `${alternative.transcript} `;
        } else {
          interimTranscript += alternative.transcript;
        }
      }

      const base = normalize(baselineRef.current);
      const committed = normalize([base, finalTranscript].filter(Boolean).join(' '));

      if (finalTranscript.trim()) {
        baselineRef.current = committed;
        onChange(committed);
      }

      if (interimTranscript.trim()) {
        const preview = normalize([committed || base, interimTranscript].filter(Boolean).join(' '));
        onChange(preview);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error);
      setError(`Error: ${event.error}. Please try again.`);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
      const finalValue = normalize(baselineRef.current || value);
      if (finalValue && onFinalize) {
        onFinalize(finalValue);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [onChange, onFinalize, value]);

  const startRecording = () => {
    const recognition = recognitionRef.current;
    if (!recognition || isRecording) {
      return;
    }

    try {
      setError(null);
      baselineRef.current = value;
      recognition.start();
      setIsRecording(true);
    } catch (startError) {
      console.error('Failed to start recording:', startError);
      setError('Failed to start recording. Please try again.');
    }
  };

  const stopRecording = () => {
    const recognition = recognitionRef.current;
    if (recognition && isRecording) {
      recognition.stop();
    }
  };

  if (!isSupported) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
        <p className="font-semibold">Speech Recognition Not Supported</p>
        <p className="text-sm mt-1">
          Your browser doesn&apos;t support speech recognition. Please use Chrome, Edge, or Safari.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-4">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled}
          className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-lg ${
            isRecording ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-blue-500 hover:bg-blue-600'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          aria-label={isRecording ? 'Stop recording' : 'Start recording'}
        >
          {isRecording ? (
            <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="6" width="12" height="12" />
            </svg>
          ) : (
            <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
              <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
            </svg>
          )}
        </button>

        <p className="text-sm font-medium">
          {isRecording ? 'Recording... Click to stop' : 'Click to start recording'}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-800 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="transcription" className="block text-sm font-medium text-gray-700">
          Transcription
        </label>
        <textarea
          id="transcription"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Your voice transcription will appear here... You can also type or edit directly."
          rows={6}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        />
      </div>
    </div>
  );
}
