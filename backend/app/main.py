import os
import uuid
import subprocess

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.tts_model import VoiceCloningModel


# --------------------------------------------------
# Create required folders
# --------------------------------------------------

os.makedirs("uploads", exist_ok=True)
os.makedirs("outputs", exist_ok=True)


# --------------------------------------------------
# FastAPI application
# --------------------------------------------------

app = FastAPI(
    title="Hindi Voice Clone API",
    description="Hindi voice cloning API using Chatterbox",
    version="1.0.0",
)


# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Load Chatterbox only once
# --------------------------------------------------

print("Loading Chatterbox model...")

model = VoiceCloningModel()

print("Chatterbox model loaded successfully.")


# --------------------------------------------------
# Home / health check
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "status": "success",
        "message": "Hindi Voice Clone API is running",
    }


# --------------------------------------------------
# Convert audio to WAV using FFmpeg
# --------------------------------------------------

def convert_to_wav(input_path: str, output_path: str):
    """
    Convert uploaded browser audio such as WebM/Opus
    into a standard WAV file that Chatterbox can use.
    """

    try:
        command = [
            "ffmpeg",
            "-y",
            "-i",
            input_path,
            "-vn",
            "-ac",
            "1",
            "-ar",
            "22050",
            "-sample_fmt",
            "s16",
            output_path,
        ]

        result = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )

        if result.returncode != 0:
            print("FFmpeg error:")
            print(result.stderr)

            raise RuntimeError(
                "FFmpeg could not convert the uploaded audio."
            )

        print(f"Audio converted successfully: {output_path}")

    except FileNotFoundError:
        raise RuntimeError(
            "FFmpeg was not found. Please make sure FFmpeg is installed "
            "and available in Windows PATH."
        )


# --------------------------------------------------
# Generate voice
# --------------------------------------------------

@app.post("/api/generate")
async def generate_voice(
    text: str = Form(...),
    audio: UploadFile = File(...),
):

    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty.",
        )

    if not audio.filename:
        raise HTTPException(
            status_code=400,
            detail="Audio file is required.",
        )

    file_id = str(uuid.uuid4())

    # Get original extension
    original_filename = audio.filename

    _, extension = os.path.splitext(original_filename)

    if not extension:
        extension = ".webm"

    extension = extension.lower()

    # --------------------------------------------------
    # Paths
    # --------------------------------------------------

    original_path = os.path.join(
        "uploads",
        f"{file_id}{extension}",
    )

    wav_path = os.path.join(
        "uploads",
        f"{file_id}_converted.wav",
    )

    output_path = os.path.join(
        "outputs",
        f"{file_id}.wav",
    )

    try:

        # --------------------------------------------------
        # Save uploaded audio
        # --------------------------------------------------

        content = await audio.read()

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio is empty.",
            )

        with open(original_path, "wb") as file:
            file.write(content)

        print(f"Received audio: {original_filename}")
        print(f"Saved audio: {original_path}")
        print(f"Audio size: {len(content)} bytes")

        # --------------------------------------------------
        # Convert audio to WAV
        # --------------------------------------------------

        print("Converting reference audio to WAV...")

        convert_to_wav(
            original_path,
            wav_path,
        )

        # --------------------------------------------------
        # Generate voice using Chatterbox
        # --------------------------------------------------

        print("Generating voice...")

        model.generate(
            text=text,
            audio_path=wav_path,
            output_path=output_path,
        )

        print(f"Generated audio: {output_path}")

        # --------------------------------------------------
        # Return generated audio
        # --------------------------------------------------

        return FileResponse(
            output_path,
            media_type="audio/wav",
            filename="generated_voice.wav",
        )

    except HTTPException:
        raise

    except Exception as error:

        print("Generation error:")
        print(error)

        raise HTTPException(
            status_code=500,
            detail=f"Voice generation failed: {str(error)}",
        )

    finally:

        # --------------------------------------------------
        # Clean temporary input files
        # --------------------------------------------------

        for temporary_file in [
            original_path,
            wav_path,
        ]:

            try:

                if os.path.exists(temporary_file):
                    os.remove(temporary_file)
                    print(
                        f"Temporary file removed: {temporary_file}"
                    )

            except Exception as cleanup_error:

                print(
                    f"Could not remove temporary file: "
                    f"{cleanup_error}"
                )