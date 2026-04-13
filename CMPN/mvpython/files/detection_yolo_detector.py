# detection/yolo_detector.py
"""
YOLOv8 Object Detection Module
Wrapper around ultralytics YOLO for consistent inference
"""

import cv2
import numpy as np
import torch
from ultralytics import YOLO
from typing import List, Tuple, Dict
import logging

logger = logging.getLogger(__name__)


class YOLODetector:
    """
    YOLOv8 Object Detector
    Handles model loading, inference, and output formatting
    """
    
    def __init__(self, model_path: str, conf_threshold: float = 0.5, 
                 iou_threshold: float = 0.45, device: int = 0):
        """
        Initialize YOLOv8 detector
        
        Args:
            model_path: Path to trained YOLO model (.pt file)
            conf_threshold: Confidence threshold for detections
            iou_threshold: IoU threshold for NMS
            device: GPU device ID (0 for first GPU, or 'cpu')
        """
        self.conf_threshold = conf_threshold
        self.iou_threshold = iou_threshold
        
        # Load model
        try:
            self.model = YOLO(model_path)
            self.model.to(device)
            logger.info(f"Model loaded: {model_path}")
        except Exception as e:
            logger.error(f"Failed to load model: {e}")
            raise
        
        # Determine device
        self.device = f'cuda:{device}' if torch.cuda.is_available() else 'cpu'
        logger.info(f"Using device: {self.device}")
        
        # Model information
        self.model_name = model_path.split('/')[-1]
        self.img_size = 640  # Default YOLO input size
    
    def detect(self, frame: np.ndarray) -> np.ndarray:
        """
        Detect objects in frame
        
        Args:
            frame: Input frame (BGR)
        
        Returns:
            Array of detections [x1, y1, x2, y2, confidence, class_id]
            Shape: (N, 6) where N is number of detections
        """
        
        # Run inference
        results = self.model(
            frame,
            conf=self.conf_threshold,
            iou=self.iou_threshold,
            verbose=False
        )
        
        # Extract detections
        detections = self._format_results(results)
        
        return detections
    
    def detect_batch(self, frames: List[np.ndarray]) -> List[np.ndarray]:
        """
        Detect objects in batch of frames (more efficient)
        
        Args:
            frames: List of input frames
        
        Returns:
            List of detection arrays
        """
        
        detections_list = []
        
        for frame in frames:
            detections = self.detect(frame)
            detections_list.append(detections)
        
        return detections_list
    
    def _format_results(self, results) -> np.ndarray:
        """
        Format YOLO results to standard detection format
        
        Args:
            results: YOLO inference results
        
        Returns:
            Array of [x1, y1, x2, y2, confidence, class_id]
        """
        
        detections = []
        
        for result in results:
            if result.boxes is None:
                continue
            
            boxes = result.boxes.xyxy.cpu().numpy()  # [x1, y1, x2, y2]
            confs = result.boxes.conf.cpu().numpy()  # Confidence scores
            class_ids = result.boxes.cls.cpu().numpy()  # Class IDs
            
            # Stack into single array
            for box, conf, class_id in zip(boxes, confs, class_ids):
                detection = np.concatenate([
                    box,                           # [x1, y1, x2, y2]
                    [conf],                        # [confidence]
                    [int(class_id)]                # [class_id]
                ])
                detections.append(detection)
        
        return np.array(detections) if detections else np.empty((0, 6))
    
    def get_class_names(self) -> Dict[int, str]:
        """Get class names"""
        return self.model.names
    
    def get_model_info(self) -> Dict:
        """Get model information"""
        return {
            'model_name': self.model_name,
            'device': self.device,
            'conf_threshold': self.conf_threshold,
            'iou_threshold': self.iou_threshold,
            'num_classes': len(self.model.names),
            'class_names': self.model.names
        }


class DetectorFactory:
    """Factory for creating different detectors"""
    
    @staticmethod
    def create_detector(detector_type: str, **kwargs):
        """
        Create detector instance
        
        Args:
            detector_type: Type of detector ('yolo', 'faster_rcnn', etc.)
            **kwargs: Detector-specific arguments
        """
        
        if detector_type == 'yolo':
            return YOLODetector(**kwargs)
        else:
            raise ValueError(f"Unknown detector type: {detector_type}")


if __name__ == '__main__':
    # Example usage
    import cv2
    
    # Initialize detector
    detector = YOLODetector(
        model_path='models/yolov8s.pt',
        conf_threshold=0.5
    )
    
    # Read image
    frame = cv2.imread('test_image.jpg')
    
    # Detect objects
    detections = detector.detect(frame)
    
    # Draw detections
    for det in detections:
        x1, y1, x2, y2, conf, class_id = det
        x1, y1, x2, y2 = map(int, [x1, y1, x2, y2])
        
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
        cv2.putText(frame, f'{conf:.2f}', (x1, y1 - 5),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
    
    cv2.imshow('Detections', frame)
    cv2.waitKey(0)
    cv2.destroyAllWindows()
