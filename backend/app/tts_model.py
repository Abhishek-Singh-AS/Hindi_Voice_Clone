import torch
import torchaudio

from chatterbox.mtl_tts import ChatterboxMultilingualTTS


class VoiceCloningModel:

    def __init__(self):
        print("Loading Chatterbox model...")

        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        self.model = ChatterboxMultilingualTTS.from_pretrained(
            device=self.device
        )

        print("Chatterbox model loaded successfully.")

    def generate(self, text, audio_path, output_path):
        print("Generating voice...")

        wav = self.model.generate(
            text=text,
            language_id="hi",
            audio_prompt_path=audio_path
        )

        torchaudio.save(
            output_path,
            wav.cpu(),
            self.model.sr
        )

        print(f"Audio saved: {output_path}")

        return output_path