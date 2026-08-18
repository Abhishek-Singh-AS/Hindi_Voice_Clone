import { useEffect, useRef, useState } from "react";
import "./App.css";

function App() {
  const [audioFile, setAudioFile] = useState(null);
  const [text, setText] = useState("");
  const [generatedAudio, setGeneratedAudio] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  // Recording timer
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((previous) => previous + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isRecording]);

  // Start recording
  const startRecording = async () => {
    try {
      setError("");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      let mimeType = "";

      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        mimeType = "audio/webm;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        mimeType = "audio/webm";
      }

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMimeType = recorder.mimeType || "audio/webm";

        const blob = new Blob(audioChunksRef.current, {
          type: finalMimeType,
        });

        console.log("Recorded audio size:", blob.size);
        console.log("Recorded audio type:", blob.type);

        if (blob.size === 0) {
          setError("No audio was recorded. Please try again.");
          return;
        }

        const extension = finalMimeType.includes("ogg")
          ? "ogg"
          : "webm";

        const file = new File(
          [blob],
          `recorded_voice.${extension}`,
          {
            type: finalMimeType,
          }
        );

        // Save recording for FastAPI.
        // No recorded-audio preview.
        setAudioFile(file);

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };

      recorder.onerror = () => {
        setError("An error occurred while recording.");
        setIsRecording(false);

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };

      recorder.start();

      setRecordingTime(0);
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone error:", err);

      setError(
        "Unable to access microphone. Please allow microphone permission."
      );
    }
  };

  // Stop recording
  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    setIsRecording(false);
  };

  // Upload reference audio
  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (!file) {
      return;
    }

    setAudioFile(file);
    setError("");
  };

  // Generate voice
  const handleGenerate = async () => {
    if (!audioFile) {
      setError("Please upload or record a reference voice.");
      return;
    }

    if (!text.trim()) {
      setError("Please enter some text.");
      return;
    }

    setLoading(true);
    setError("");

    if (generatedAudio) {
      URL.revokeObjectURL(generatedAudio);
      setGeneratedAudio(null);
    }

    try {
      const formData = new FormData();

      formData.append("audio", audioFile);
      formData.append("text", text);

      console.log("Text sent to FastAPI:", text);

      const response = await fetch(
        "http://127.0.0.1:8000/api/generate",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const message = await response.text();

        console.error("FastAPI error:", message);

        throw new Error("Voice generation failed.");
      }

      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error("Generated audio is empty.");
      }

      const audioUrl = URL.createObjectURL(blob);

      setGeneratedAudio(audioUrl);
    } catch (err) {
      console.error("Generation error:", err);

      setError(
        "Voice generation failed. Please check that FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  };

  // Format recording timer
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  // Cleanup
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      if (generatedAudio) {
        URL.revokeObjectURL(generatedAudio);
      }
    };
  }, [generatedAudio]);

  return (
    <div className="app">
      <div className="background-glow glow-one"></div>
      <div className="background-glow glow-two"></div>

      <div className="container">

        {/* HEADER */}
        <header className="header">
          <div className="logo">
            <div className="logo-icon">🎙️</div>

            <div>
              <h1>VoxHindi</h1>
              <span>AI Voice Studio</span>
            </div>
          </div>

          <div className="status">
            <span className="status-dot"></span>
            AI Ready
          </div>
        </header>

        {/* HERO */}
        <section className="hero">
          <div className="hero-badge">
            ✨ Powered by AI Voice Cloning
          </div>

          <h2>
            Give your voice
            <br />
            <span>a new voice.</span>
          </h2>

          <p>
            Upload or record a reference voice, enter your text,
            and generate natural-sounding speech with AI.
          </p>
        </section>

        {/* MAIN CARD */}
        <main className="main-card">

          {/* STEP 1 */}
          <section className="section">
            <div className="step-heading">
              <div className="step-number">01</div>

              <div>
                <h3>Reference Voice</h3>
                <p>
                  Upload an audio sample or record your voice.
                </p>
              </div>
            </div>

            <div className="voice-options">

              {/* UPLOAD */}
              <label className="upload-box">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                />

                <div className="option-icon">📁</div>

                <strong>Upload Audio</strong>

                <span>WAV, MP3 or other audio</span>
              </label>

              <div className="or-divider">
                <span>OR</span>
              </div>

              {/* RECORD */}
              <div className="record-box">
                <div className="option-icon microphone">
                  🎙️
                </div>

                {!isRecording ? (
                  <>
                    <strong>Record Voice</strong>

                    <span>
                      Record directly from microphone
                    </span>

                    <button
                      type="button"
                      className="record-button"
                      onClick={startRecording}
                    >
                      <span className="record-circle"></span>
                      Start Recording
                    </button>
                  </>
                ) : (
                  <>
                    <strong className="recording-text">
                      Recording...
                    </strong>

                    <div className="recording-timer">
                      {formatTime(recordingTime)}
                    </div>

                    <button
                      type="button"
                      className="stop-button"
                      onClick={stopRecording}
                    >
                      ⏹ Stop Recording
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* SELECTED AUDIO */}
            {audioFile && (
              <div className="selected-file">
                <div className="file-icon">🎵</div>

                <div className="file-info">
                  <strong>{audioFile.name}</strong>

                  <span>
                    Reference voice selected
                  </span>
                </div>

                <div className="check">✓</div>
              </div>
            )}
          </section>

          <div className="section-divider"></div>

          {/* STEP 2 */}
          <section className="section">
            <div className="step-heading">
              <div className="step-number">02</div>

              <div>
                <h3>Your Text</h3>

                <p>
                  Enter Hindi, Roman Hindi, English,
                  or mixed text.
                </p>
              </div>
            </div>

            <div className="text-wrapper">
              <textarea
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setError("");
                }}
                placeholder="Type your text here..."
              />

              <div className="character-count">
                {text.length} characters
              </div>
            </div>
          </section>

          {/* ERROR */}
          {error && (
            <div className="error-message">
              ⚠️ {error}
            </div>
          )}

          {/* GENERATE */}
          <button
            type="button"
            className="generate-button"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Generating your voice...
              </>
            ) : (
              <>✨ Generate Voice</>
            )}
          </button>

          {/* STEP 3 */}
          {generatedAudio && (
            <>
              <div className="section-divider"></div>

              <section className="result-section">
                <div className="step-heading">
                  <div className="step-number">03</div>

                  <div>
                    <h3>Your Generated Voice</h3>

                    <p>
                      Your AI-generated speech is ready.
                    </p>
                  </div>
                </div>

                <div className="audio-card">
                  <div className="audio-icon">🔊</div>

                  <div className="audio-content">
                    <strong>Generated Voice</strong>

                    <audio
                      controls
                      preload="metadata"
                      src={generatedAudio}
                    />
                  </div>
                </div>

                <a
                  href={generatedAudio}
                  download="hindi_voice.wav"
                  className="download-button"
                >
                  ⬇ Download Audio
                </a>
              </section>
            </>
          )}
        </main>

        {/* FOOTER */}
        <footer>
          <span>VoxHindi</span>
          <span>•</span>
          <span>AI Voice Generation</span>
        </footer>

      </div>
    </div>
  );
}

export default App;