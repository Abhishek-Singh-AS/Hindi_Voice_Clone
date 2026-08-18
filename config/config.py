from pathlib import Path
import torch


# Project root
BASE_DIR = Path(__file__).resolve().parent.parent


# Directories
UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_AUDIO_DIR = BASE_DIR / "output_audio"
MODEL_DIR = BASE_DIR / "models"


# Create directories automatically
UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True
)

OUTPUT_AUDIO_DIR.mkdir(
    parents=True,
    exist_ok=True
)

MODEL_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# Device
if torch.cuda.is_available():
    DEVICE = "cuda"
else:
    DEVICE = "cpu"


# XTTS-v2
MODEL_NAME = (
    "tts_models/multilingual/"
    "multi-dataset/xtts_v2"
)


# Hindi
LANGUAGE = "hi"