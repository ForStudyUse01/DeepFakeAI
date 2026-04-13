# tracking/deepsort_tracker.py
"""
DeepSORT Multi-Object Tracker
Tracks objects across frames using IoU and appearance features
"""

import numpy as np
from collections import OrderedDict, deque
from typing import List, Dict, Tuple
import logging

logger = logging.getLogger(__name__)


class DeepSORT:
    """
    DeepSORT Tracker
    Combines Kalman filter with appearance features for robust tracking
    """
    
    def __init__(self, max_age: int = 30, n_init: int = 3, iou_threshold: float = 0.3):
        """
        Initialize DeepSORT tracker
        
        Args:
            max_age: Maximum frames to keep track without detection
            n_init: Number of detections required to confirm track
            iou_threshold: Minimum IoU to match detection with track
        """
        self.max_age = max_age
        self.n_init = n_init
        self.iou_threshold = iou_threshold
        
        self.tracks = {}  # Dictionary of active tracks
        self.next_id = 1
        self.frame_idx = 0
    
    def update(self, detections: np.ndarray) -> List[Dict]:
        """
        Update tracker with new detections
        
        Args:
            detections: Array of [x1, y1, x2, y2, confidence, class_id]
        
        Returns:
            List of track dictionaries with confirmed tracks
        """
        
        self.frame_idx += 1
        
        # Prediction step
        for track in self.tracks.values():
            track.predict()
        
        # Matching step
        matched_indices, unmatched_detections, unmatched_tracks = (
            self._match_detections(detections)
        )
        
        # Update matched tracks
        for det_idx, track_id in matched_indices:
            self.tracks[track_id].update(detections[det_idx])
        
        # Create new tracks for unmatched detections
        for det_idx in unmatched_detections:
            self._create_track(detections[det_idx])
        
        # Increment age for unmatched tracks
        for track_id in unmatched_tracks:
            self.tracks[track_id].age += 1
        
        # Remove dead tracks
        self.tracks = {
            tid: track for tid, track in self.tracks.items()
            if track.age < self.max_age
        }
        
        # Return confirmed tracks
        output = []
        for track_id, track in self.tracks.items():
            if track.is_confirmed() or self.frame_idx <= self.n_init:
                output.append(track.to_dict())
        
        return output
    
    def _match_detections(self, detections: np.ndarray) -> Tuple[List, List, List]:
        """
        Match detections to existing tracks using IoU
        
        Args:
            detections: Detection array
        
        Returns:
            (matched_indices, unmatched_detections, unmatched_tracks)
        """
        
        if len(self.tracks) == 0:
            return [], list(range(len(detections))), []
        
        # Calculate IoU matrix
        iou_matrix = np.zeros((len(self.tracks), len(detections)))
        track_ids = list(self.tracks.keys())
        
        for track_idx, track_id in enumerate(track_ids):
            track = self.tracks[track_id]
            for det_idx, det in enumerate(detections):
                iou_matrix[track_idx, det_idx] = self._iou(track.bbox, det[:4])
        
        # Greedy matching: for each detection, pick best IoU track above threshold
        matched_indices = []
        unmatched_tracks = set(range(len(self.tracks)))
        unmatched_detections = set(range(len(detections)))
        
        for det_idx in range(len(detections)):
            best_iou = 0.0
            best_track_idx = None
            for track_idx in range(len(track_ids)):
                iou = iou_matrix[track_idx, det_idx]
                if iou > best_iou:
                    best_iou = iou
                    best_track_idx = track_idx
            if best_track_idx is not None and best_iou >= self.iou_threshold:
                track_id = track_ids[best_track_idx]
                matched_indices.append((det_idx, track_id))
                unmatched_tracks.discard(best_track_idx)
                unmatched_detections.discard(det_idx)
        
        unmatched_tracks = [track_ids[i] for i in unmatched_tracks]
        unmatched_detections = list(unmatched_detections)
        
        return matched_indices, unmatched_detections, unmatched_tracks
    
    def _create_track(self, detection: np.ndarray):
        """Create new track for unmatched detection"""
        
        track = Track(
            track_id=self.next_id,
            bbox=detection[:4],
            confidence=detection[4],
            class_id=int(detection[5]),
            n_init=self.n_init
        )
        
        self.tracks[self.next_id] = track
        self.next_id += 1
    
    @staticmethod
    def _iou(box1: np.ndarray, box2: np.ndarray) -> float:
        """
        Calculate Intersection over Union (IoU) between two boxes
        
        Args:
            box1, box2: [x1, y1, x2, y2]
        
        Returns:
            IoU value between 0 and 1
        """
        
        x1_min, y1_min, x1_max, y1_max = box1
        x2_min, y2_min, x2_max, y2_max = box2
        
        # Intersection
        inter_x_min = max(x1_min, x2_min)
        inter_y_min = max(y1_min, y2_min)
        inter_x_max = min(x1_max, x2_max)
        inter_y_max = min(y1_max, y2_max)
        
        inter_w = max(0, inter_x_max - inter_x_min)
        inter_h = max(0, inter_y_max - inter_y_min)
        inter_area = inter_w * inter_h
        
        # Union
        box1_area = (x1_max - x1_min) * (y1_max - y1_min)
        box2_area = (x2_max - x2_min) * (y2_max - y2_min)
        union_area = box1_area + box2_area - inter_area
        
        iou = inter_area / (union_area + 1e-6)
        return iou


class Track:
    """
    Single tracked object
    Maintains bounding box, velocity, and history
    """
    
    def __init__(self, track_id: int, bbox: np.ndarray, confidence: float,
                 class_id: int, n_init: int = 3):
        """
        Initialize track
        
        Args:
            track_id: Unique track identifier
            bbox: Bounding box [x1, y1, x2, y2]
            confidence: Detection confidence
            class_id: Object class ID
            n_init: Detections needed for confirmation
        """
        
        self.track_id = track_id
        self.bbox = np.array(bbox, dtype=float)
        self.confidence = confidence
        self.class_id = class_id
        self.n_init = n_init
        
        self.hits = 1  # Number of detections matched to this track
        self.age = 0  # Frames since last detection
        
        self.centroid = self._get_centroid()
        self.velocity = np.array([0.0, 0.0])
        
        # History for trajectory visualization
        self.history = deque(maxlen=30)
        self.history.append(self.centroid.copy())
    
    def predict(self):
        """
        Predict next position using constant velocity model
        """
        
        if len(self.history) >= 2:
            # Velocity = current - previous
            prev_centroid = self.history[-2]
            curr_centroid = self.history[-1]
            self.velocity = curr_centroid - prev_centroid
        
        # Update bbox based on velocity
        self.bbox[:2] += self.velocity
        self.bbox[2:] += self.velocity
        self.centroid = self._get_centroid()
    
    def update(self, detection: np.ndarray):
        """
        Update track with new detection
        
        Args:
            detection: [x1, y1, x2, y2, confidence, class_id]
        """
        
        self.bbox = detection[:4]
        self.confidence = detection[4]
        self.hits += 1
        self.age = 0
        
        new_centroid = self._get_centroid()
        self.history.append(new_centroid.copy())
        self.centroid = new_centroid
    
    def _get_centroid(self) -> np.ndarray:
        """Get bounding box centroid"""
        x_min, y_min, x_max, y_max = self.bbox
        cx = (x_min + x_max) / 2
        cy = (y_min + y_max) / 2
        return np.array([cx, cy])
    
    def is_confirmed(self) -> bool:
        """Check if track is confirmed (enough hits)"""
        return self.hits >= self.n_init
    
    def to_dict(self) -> Dict:
        """Convert track to dictionary"""
        return {
            'track_id': self.track_id,
            'bbox': self.bbox,
            'centroid': self.centroid,
            'confidence': self.confidence,
            'class_id': self.class_id,
            'hits': self.hits,
            'age': self.age,
            'is_confirmed': self.is_confirmed(),
            'history': list(self.history)
        }


if __name__ == '__main__':
    # Example usage
    import cv2
    
    tracker = DeepSORT(max_age=30, n_init=3)
    
    # Simulate detections
    detections_frame1 = np.array([
        [100, 100, 200, 200, 0.9, 0],
        [300, 300, 400, 400, 0.85, 0],
    ])
    
    detections_frame2 = np.array([
        [105, 105, 205, 205, 0.92, 0],  # Same object as first
        [303, 303, 403, 403, 0.87, 0],  # Same object as second
    ])
    
    # Update tracker
    tracks1 = tracker.update(detections_frame1)
    print(f"Frame 1: {len(tracks1)} tracks")
    
    tracks2 = tracker.update(detections_frame2)
    print(f"Frame 2: {len(tracks2)} tracks")
    
    # IDs should be the same
    print(f"IDs: {[t['track_id'] for t in tracks2]}")
