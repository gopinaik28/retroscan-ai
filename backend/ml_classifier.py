"""
RetroScan AI — ML Zero-Shot Classifier
=======================================
This module uses OpenAI's CLIP (ViT-B/32) to perform zero-shot classification
of road footage to classify the condition of lane markings, signs, and studs.
"""

import logging
from typing import Dict, Optional

logger = logging.getLogger(__name__)

# Try to load the ML dependencies
try:
    import torch
    from PIL import Image
    from transformers import CLIPProcessor, CLIPModel
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False
    logger.warning("ML dependencies (transformers, torch, Pillow) not found. Falling back to OpenCV.")


# We lazy-load the model to avoid huge startup times or memory errors if unused
_clip_model = None
_clip_processor = None


def _load_model():
    global _clip_model, _clip_processor
    if not ML_AVAILABLE:
        return False
    
    if _clip_model is not None and _clip_processor is not None:
        return True

    try:
        # Load the pretrained CLIP model
        model_id = "openai/clip-vit-base-patch32"
        _clip_model = CLIPModel.from_pretrained(model_id)
        _clip_processor = CLIPProcessor.from_pretrained(model_id)
        return True
    except Exception as e:
        logger.error(f"Failed to load CLIP model: {e}")
        return False


def classify_frame(image_path: str) -> Optional[Dict[str, float]]:
    """
    Classify a single frame using CLIP to extract condition confidences.
    Returns estimated scores (0-100) for lane, sign, and stud.
    Returns None if the model cannot be loaded.
    """
    if not _load_model():
        return None

    try:
        image = Image.open(image_path).convert("RGB")
        
        # Define specifically engineered prompts for our 3 features
        prompts = [
            "clear bright white road lane marking on highway",
            "faded worn out road lane marking on highway",
            "no road lane marking visible on highway",
            "clear bright retroreflective road sign on highway",
            "faded damaged road sign on highway",
            "bright reflective road stud on highway",
            "no road stud visible on highway"
        ]

        inputs = _clip_processor(text=prompts, images=image, return_tensors="pt", padding=True)
        
        with torch.no_grad():
            outputs = _clip_model(**inputs)
            logits_per_image = outputs.logits_per_image
            probs = logits_per_image.softmax(dim=1).flatten().tolist()

        # Map prompts to confidences
        p_lane_clear = probs[0]
        p_lane_faded = probs[1]
        p_lane_none  = probs[2]
        
        p_sign_clear = probs[3]
        p_sign_faded = probs[4]
        
        p_stud_clear = probs[5]
        p_stud_none  = probs[6]

        # Convert softmax confidences to 0-100 scoring proxy
        # If "clear" is highest, score is high. If "none" is highest, score is near zero.
        
        def calculate_score(clear_prob, faded_prob, none_prob):
            total_prob = clear_prob + faded_prob + none_prob
            if total_prob == 0:
                return 0.0
            
            # Weighted sum: clear = 100%, faded = 50%, none = 10%
            normalized_clear = clear_prob / total_prob
            normalized_faded = faded_prob / total_prob
            normalized_none  = none_prob / total_prob
            
            score = (normalized_clear * 100) + (normalized_faded * 50) + (normalized_none * 10)
            return round(min(max(score, 0), 100), 1)

        lane_score = calculate_score(p_lane_clear, p_lane_faded, p_lane_none)
        
        # For sign, we only have clear/faded in this example
        sign_prob_total = max(p_sign_clear + p_sign_faded, 0.0001)
        sign_score = round(((p_sign_clear / sign_prob_total) * 100) + ((p_sign_faded / sign_prob_total) * 40), 1)
        
        stud_prob_total = max(p_stud_clear + p_stud_none, 0.0001)
        stud_score = round(((p_stud_clear / stud_prob_total) * 100) + ((p_stud_none / stud_prob_total) * 10), 1)

        return {
            "lane_score": lane_score,
            "sign_score": sign_score,
            "stud_score": stud_score
        }

    except Exception as e:
        logger.error(f"Error during CLIP inference: {e}")
        return None
