"""
Image Preprocessing Pipeline
Preserves aspect ratio using SquarePad (white letterbox padding),
resizes to 224x224, and applies ImageNet normalization.
Matches training-time preprocessing exactly.
"""

from PIL import Image
import io

try:
    import torch
    from torchvision import transforms
    import torchvision.transforms.functional as TF

    class SquarePad:
        """Pads PIL image into a 1:1 square with white border without distorting fish anatomy."""
        def __call__(self, image: Image.Image) -> Image.Image:
            w, h = image.size
            max_wh = max(w, h)
            hp = int((max_wh - w) / 2)
            vp = int((max_wh - h) / 2)
            padding = (hp, vp, max_wh - w - hp, max_wh - h - vp)
            return TF.pad(image, padding, fill=(255, 255, 255), padding_mode="constant")

    INFERENCE_TRANSFORMS = transforms.Compose([
        SquarePad(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
    ])

    def preprocess_image(image_input) -> torch.Tensor:
        """
        Preprocesses a PIL Image or raw bytes into a PyTorch batch tensor (1, 3, 224, 224).
        """
        if isinstance(image_input, bytes):
            image = Image.open(io.BytesIO(image_input))
        elif isinstance(image_input, Image.Image):
            image = image_input
        else:
            raise ValueError(f"Unsupported image input type: {type(image_input)}")

        # Ensure RGB mode (handling RGBA, Grayscale, etc.)
        if image.mode != "RGB":
            # If RGBA, create white background composite
            if image.mode == "RGBA":
                background = Image.new("RGB", image.size, (255, 255, 255))
                background.paste(image, mask=image.split()[3])
                image = background
            else:
                image = image.convert("RGB")

        tensor = INFERENCE_TRANSFORMS(image)
        return tensor.unsqueeze(0)  # Shape: (1, 3, 224, 224)

except ImportError:
    # Fallback / mock preprocessing if PyTorch is not yet installed in host environment
    def preprocess_image(image_input):
        raise RuntimeError("PyTorch and torchvision are required for image preprocessing. Please install requirements.txt.")
