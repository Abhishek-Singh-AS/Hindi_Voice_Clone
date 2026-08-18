import torch
import perth

from perth.perth_net.perth_net_implicit.perth_watermarker import (
    PerthImplicitWatermarker
)

# Make the class available where Chatterbox expects it
perth.PerthImplicitWatermarker = PerthImplicitWatermarker

from chatterbox.mtl_tts import ChatterboxMultilingualTTS


print("Loading Chatterbox Multilingual model...")

device = "cuda" if torch.cuda.is_available() else "cpu"

print("Device:", device)

model = ChatterboxMultilingualTTS.from_pretrained(
    device=device
)

print("Chatterbox model loaded successfully!")