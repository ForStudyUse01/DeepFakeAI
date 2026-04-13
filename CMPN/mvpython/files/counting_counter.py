# counting/counter.py
"""
Object Counting Module
Handles line crossing and region-based counting with direction detection
"""

import numpy as np
from collections import defaultdict, deque
from typing import List, Dict, Tuple, Set
import logging

logger = logging.getLogger(__name__)


class ObjectCounter:
    """
    Main counting system
    Tracks object crossing events and maintains count statistics
    """
    
    def __init__(self, counting_line: Tuple = None, counting_region: Tuple = None):
        """
        Initialize counter
        
        Args:
            counting_line: ((x1, y1), (x2, y2)) for line crossing mode
            counting_region: ((x1, y1), (x2, y2)) for region-based mode
        """
        
        # Counting configuration
        self.counting_line = counting_line
        self.counting_region = counting_region
        
        # Count statistics
        self.total_count = 0
        self.object_counts = defaultdict(int)  # Per-class counts
        self.crossed_objects = set()  # Set of track_ids that already crossed
        
        # Directional counts
        self.count_up = 0
        self.count_down = 0
        self.count_left = 0
        self.count_right = 0
        
        # Event history
        self.history = deque(maxlen=1000)  # Keep last 1000 events
        self.track_history = defaultdict(deque)  # Per-track position history
        
        # Validation
        if counting_line is None and counting_region is None:
            logger.warning("No counting line or region specified. Using line crossing mode at y=300.")
            self.counting_line = ((0, 300), (640, 300))
    
    def update(self, tracks: List[Dict]):
        """
        Update counter with new track positions
        
        Args:
            tracks: List of track dictionaries containing:
                    - track_id: Unique identifier
                    - bbox: [x1, y1, x2, y2]
                    - centroid: [cx, cy]
                    - class_id: Object class
                    - confidence: Detection confidence
        """
        
        for track in tracks:
            track_id = track['track_id']
            centroid = np.array(track['centroid'])
            class_id = track.get('class_id', 0)
            
            # Store position history
            self.track_history[track_id].append(centroid.copy())
            if len(self.track_history[track_id]) > 50:
                self.track_history[track_id].popleft()
            
            # Check if should count
            if self._should_count(track_id, centroid, track):
                self.total_count += 1
                self.object_counts[class_id] += 1
                self.crossed_objects.add(track_id)
                
                # Determine direction
                direction = self._get_direction(track_id, centroid)
                
                # Log event
                self._log_event(track_id, centroid, class_id, direction)
    
    def _should_count(self, track_id: int, centroid: np.ndarray, track: Dict) -> bool:
        """
        Determine if object should be counted
        
        Args:
            track_id: Track identifier
            centroid: Object centroid
            track: Full track dictionary
        
        Returns:
            True if object should be counted, False otherwise
        """
        
        # Don't recount same object
        if track_id in self.crossed_objects:
            return False
        
        # Check if centroid crosses counting line
        if self.counting_line:
            if self._crosses_line(track_id, centroid):
                return True
        
        # Check if in counting region
        elif self.counting_region:
            if self._in_region(centroid):
                return True
        
        return False
    
    def _crosses_line(self, track_id: int, current_centroid: np.ndarray) -> bool:
        """
        Detect if object centroid crosses the counting line
        
        Args:
            track_id: Track ID
            current_centroid: Current position
        
        Returns:
            True if object crossed line, False otherwise
        """
        
        # Need history to detect crossing
        if track_id not in self.track_history or len(self.track_history[track_id]) < 2:
            return False
        
        prev_centroid = self.track_history[track_id][-2]
        
        # Line endpoints
        p1, p2 = self.counting_line
        x1, y1 = p1
        x2, y2 = p2
        
        # Check if trajectory crosses line using cross product
        def ccw(A, B, C):
            """Counter-clockwise test"""
            return (C[1] - A[1]) * (B[0] - A[0]) > (B[1] - A[1]) * (C[0] - A[0])
        
        A = np.array([x1, y1])
        B = np.array([x2, y2])
        C = prev_centroid
        D = current_centroid
        
        # Check if line segment CD intersects with line segment AB
        intersects = (
            ccw(A, C, D) != ccw(B, C, D) and
            ccw(A, B, C) != ccw(A, B, D)
        )
        
        return intersects
    
    def _in_region(self, centroid: np.ndarray) -> bool:
        """
        Check if centroid is in counting region
        
        Args:
            centroid: Object centroid
        
        Returns:
            True if in region, False otherwise
        """
        
        (x1, y1), (x2, y2) = self.counting_region
        cx, cy = centroid
        
        return x1 <= cx <= x2 and y1 <= cy <= y2
    
    def _get_direction(self, track_id: int, current_centroid: np.ndarray) -> str:
        """
        Determine direction of object movement
        
        Args:
            track_id: Track ID
            current_centroid: Current position
        
        Returns:
            Direction string: 'up', 'down', 'left', 'right', 'unknown'
        """
        
        if track_id not in self.track_history or len(self.track_history[track_id]) < 2:
            return 'unknown'
        
        # Get last valid positions
        history = list(self.track_history[track_id])
        
        # Use multiple frames for robustness
        if len(history) >= 3:
            prev = history[-3]
            curr = history[-1]
        else:
            prev = history[0]
            curr = history[-1]
        
        dy = curr[1] - prev[1]  # Y change (positive = down)
        dx = curr[0] - prev[0]  # X change (positive = right)
        
        # Magnitude
        mag = np.sqrt(dx**2 + dy**2)
        if mag < 1:  # Too small movement
            return 'unknown'
        
        # Determine primary direction based on angle
        angle = np.arctan2(dy, dx)
        
        # Assign direction based on angle quadrants
        if -np.pi/4 <= angle < np.pi/4:
            return 'right'
        elif np.pi/4 <= angle < 3*np.pi/4:
            return 'down'
        elif -3*np.pi/4 <= angle < -np.pi/4:
            return 'up'
        else:
            return 'left'
    
    def _log_event(self, track_id: int, centroid: np.ndarray, 
                   class_id: int, direction: str):
        """
        Log counting event
        
        Args:
            track_id: Track ID
            centroid: Object centroid
            class_id: Object class
            direction: Direction of movement
        """
        
        event = {
            'timestamp': len(self.history),
            'track_id': track_id,
            'centroid': centroid.copy(),
            'class_id': class_id,
            'direction': direction
        }
        
        self.history.append(event)
        
        # Update directional counts
        if direction == 'up':
            self.count_up += 1
        elif direction == 'down':
            self.count_down += 1
        elif direction == 'left':
            self.count_left += 1
        elif direction == 'right':
            self.count_right += 1
        
        logger.debug(f"Count event: ID={track_id}, Direction={direction}, Total={self.total_count}")
    
    def reset(self):
        """Reset all counters"""
        self.total_count = 0
        self.object_counts.clear()
        self.crossed_objects.clear()
        self.count_up = 0
        self.count_down = 0
        self.count_left = 0
        self.count_right = 0
        self.history.clear()
        self.track_history.clear()
        logger.info("Counter reset")
    
    def get_stats(self) -> Dict:
        """
        Get counter statistics
        
        Returns:
            Dictionary with counting statistics
        """
        
        return {
            'total': self.total_count,
            'by_class': dict(self.object_counts),
            'up': self.count_up,
            'down': self.count_down,
            'left': self.count_left,
            'right': self.count_right,
            'net_vertical': self.count_down - self.count_up,
            'net_horizontal': self.count_right - self.count_left,
            'history_length': len(self.history),
            'active_tracks': len(self.track_history)
        }
    
    def get_history(self) -> List[Dict]:
        """Get event history"""
        return list(self.history)
    
    def get_class_stats(self, class_id: int = None) -> Dict:
        """Get statistics for specific class"""
        if class_id is None:
            return dict(self.object_counts)
        return {class_id: self.object_counts.get(class_id, 0)}


class CounterFactory:
    """Factory for creating different counter types"""
    
    @staticmethod
    def create_line_counter(line: Tuple) -> ObjectCounter:
        """Create line-crossing counter"""
        return ObjectCounter(counting_line=line)
    
    @staticmethod
    def create_region_counter(region: Tuple) -> ObjectCounter:
        """Create region-based counter"""
        return ObjectCounter(counting_region=region)


if __name__ == '__main__':
    # Example usage
    
    # Create counter with horizontal line at y=300
    counter = ObjectCounter(counting_line=((0, 300), (640, 300)))
    
    # Simulate tracks moving across line
    tracks_frame1 = [
        {
            'track_id': 1,
            'bbox': [100, 250, 150, 300],
            'centroid': [125, 275],
            'class_id': 0,
            'confidence': 0.95
        }
    ]
    
    tracks_frame2 = [
        {
            'track_id': 1,
            'bbox': [100, 300, 150, 350],
            'centroid': [125, 325],
            'class_id': 0,
            'confidence': 0.96
        }
    ]
    
    counter.update(tracks_frame1)
    print(f"After frame 1: {counter.get_stats()}")
    
    counter.update(tracks_frame2)
    print(f"After frame 2: {counter.get_stats()}")
    
    print(f"\nEvent history:")
    for event in counter.get_history():
        print(f"  Track {event['track_id']}: {event['direction']} at {event['centroid']}")
