import torch
import perth

from perth.perth_net.perth_net_implicit.perth_watermarker import (
    PerthImplicitWatermarker
)

# Chatterbox expects this class at the top level
perth.PerthImplicitWatermarker = PerthImplicitWatermarker

from chatterbox.mtl_tts import ChatterboxMultilingualTTS


print("Loading Chatterbox model...")

device = "cuda" if torch.cuda.is_available() else "cpu"

print("Device:", device)

model = ChatterboxMultilingualTTS.from_pretrained(
    device=device
)

print("Model loaded successfully!")


# Reference voice
reference_audio = "test_audio/sample1.wav"

# Hindi text
text = "नमस्ते, मेरा नाम अभिषेक है। यह मेरी पहली हिंदी वॉइस क्लोनिंग टेस्ट है।"

print("Generating Hindi speech...")

wav = model.generate(
    text,
    language_id="hi",
    audio_prompt_path=reference_audio
)

print("Speech generated successfully!")

# Save audio
import torchaudio

output_file = "output_audio/test_hindi_clone.wav"

torchaudio.save(
    output_file,
    wav.cpu(),
    model.sr
)

print("Audio saved to:", output_file)