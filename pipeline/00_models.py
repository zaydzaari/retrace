"""Download and smoke-test the three pretrained models (no training)."""
from pathlib import Path

import torch
from transformers import CLIPModel, CLIPProcessor, SegformerForSemanticSegmentation, SegformerImageProcessor
from ultralytics import YOLO

HERE = Path(__file__).parent
SEG = "nvidia/segformer-b2-finetuned-ade-512-512"
CLIP = "openai/clip-vit-base-patch32"

seg = SegformerForSemanticSegmentation.from_pretrained(SEG)
SegformerImageProcessor.from_pretrained(SEG)
print("SegFormer ok:", len(seg.config.id2label), "classes")

clip = CLIPModel.from_pretrained(CLIP)
CLIPProcessor.from_pretrained(CLIP)
print("CLIP ok")

yolo = YOLO(str(HERE / "yolo11n.pt"))  # downloads on first use
print("YOLO ok:", yolo.names[0], yolo.names[2])
print("cuda:", torch.cuda.is_available())
