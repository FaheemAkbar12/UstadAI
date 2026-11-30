/**
 * Speech Recognition utility using the Web Speech API.
 * Provides real-time transcription of audio input.
 */

export interface SpeechRecognitionResult {
  transcript: string;
  isFinal: boolean;
  confidence: number;
}

type SpeechCallback = (result: SpeechRecognitionResult) => void;
type ErrorCallback = (error: string) => void;

// Extend Window for SpeechRecognition
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

export class SpeechTranscriber {
  private recognition: any = null;
  private isRunning = false;
  private onResult: SpeechCallback;
  private onError: ErrorCallback;
  private transcript = "";

  constructor(onResult: SpeechCallback, onError: ErrorCallback) {
    this.onResult = onResult;
    this.onError = onError;
  }

  /**
   * Check if speech recognition is supported
   */
  static isSupported(): boolean {
    return typeof window !== "undefined" && 
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  }

  /**
   * Start listening for speech
   */
  start(language = "en-US"): void {
    if (!SpeechTranscriber.isSupported()) {
      this.onError("Speech recognition is not supported in this browser.");
      return;
    }

    const SpeechRecognition = 
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = language;
    this.recognition.maxAlternatives = 1;

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const isFinal = result.isFinal;
        const confidence = result[0].confidence || 0;

        if (isFinal) {
          this.transcript += transcript + " ";
        }

        this.onResult({ transcript, isFinal, confidence });
      }
    };

    this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error !== "no-speech") {
        this.onError(`Speech recognition error: ${event.error}`);
      }
    };

    this.recognition.onend = () => {
      // Auto-restart if still running
      if (this.isRunning) {
        try {
          this.recognition.start();
        } catch {
          // Already started
        }
      }
    };

    try {
      this.recognition.start();
      this.isRunning = true;
    } catch {
      this.onError("Failed to start speech recognition.");
    }
  }

  /**
   * Stop listening
   */
  stop(): void {
    this.isRunning = false;
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
    }
  }

  /**
   * Get the accumulated transcript
   */
  getTranscript(): string {
    return this.transcript;
  }

  /**
   * Reset the transcript
   */
  resetTranscript(): void {
    this.transcript = "";
  }
}
