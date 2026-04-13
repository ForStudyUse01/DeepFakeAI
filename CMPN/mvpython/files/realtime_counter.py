# realtime/realtime_counter.py
"""
Real-Time Object Counting System
Processes camera stream with real-time detection, tracking, and counting
"""

import cv2
import numpy as np
import time
from pathlib import Path
from typing import Optional, Tuple
import argparse
import logging
from datetime import datetime

# Import modules (adjust imports based on your structure)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent))

from detection_yolo_detector import YOLODetector
from tracking_deepsort import DeepSORT
from counting_counter import ObjectCounter

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class PerformanceMonitor:
    """Monitor FPS and latency"""
    
    def __init__(self, window_size: int = 30):
        self.window_size = window_size
        self.frame_times = []
        self.start_time = None
    
    def start(self):
        """Start timing"""
        self.start_time = time.time()
    
    def end(self):
        """End timing and record"""
        if self.start_time:
            elapsed = time.time() - self.start_time
            self.frame_times.append(elapsed)
            
            if len(self.frame_times) > self.window_size:
                self.frame_times.pop(0)
    
    @property
    def avg_fps(self) -> float:
        """Get average FPS"""
        if not self.frame_times:
            return 0
        avg_time = np.mean(self.frame_times)
        return 1 / avg_time if avg_time > 0 else 0
    
    @property
    def avg_latency_ms(self) -> float:
        """Get average latency in milliseconds"""
        if not self.frame_times:
            return 0
        return np.mean(self.frame_times) * 1000


class RealtimeCounter:
    """
    Real-time object counting system
    Combines detection, tracking, and counting for live streams
    """
    
    def __init__(self,
                 model_path: str = 'models/yolov8s.pt',
                 conf_threshold: float = 0.5,
                 counting_line: Optional[Tuple] = None,
                 save_output: bool = False,
                 output_path: str = 'outputs/realtime_output.mp4'):
        """
        Initialize real-time counter
        
        Args:
            model_path: Path to YOLO model
            conf_threshold: Detection confidence threshold
            counting_line: Line for counting ((x1,y1), (x2,y2))
            save_output: Whether to save annotated video
            output_path: Path to save output video
        """
        
        logger.info("Initializing Real-Time Counter...")
        
        # Initialize modules
        self.detector = YOLODetector(model_path, conf_threshold)
        self.tracker = DeepSORT(max_age=30, n_init=3)
        self.counter = ObjectCounter(counting_line=counting_line)
        
        # Output settings
        self.save_output = save_output
        self.output_path = output_path
        self.video_writer = None
        
        # Performance monitoring
        self.perf_monitor = PerformanceMonitor(window_size=30)
        self.frame_count = 0
        self.start_time = None
        
        logger.info("Real-Time Counter initialized successfully")
    
    def run(self,
            source: int = 0,
            display: bool = True,
            max_frames: Optional[int] = None,
            fps_limit: Optional[int] = None):
        """
        Run real-time counting on video source
        
        Args:
            source: Video source (0 for webcam, or video file path)
            display: Whether to display output
            max_frames: Maximum frames to process
            fps_limit: Limit FPS (useful for testing)
        """
        
        # Open video source
        logger.info(f"Opening video source: {source}")
        cap = cv2.VideoCapture(source)
        
        if not cap.isOpened():
            logger.error(f"Failed to open video source: {source}")
            return
        
        # Get video properties
        fps = cap.get(cv2.CAP_PROP_FPS)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        logger.info(f"Video properties: {width}x{height} @ {fps} FPS, {total_frames} total frames")
        
        # Initialize video writer if saving
        if self.save_output:
            output_dir = Path(self.output_path).parent
            output_dir.mkdir(parents=True, exist_ok=True)
            
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            self.video_writer = cv2.VideoWriter(
                str(self.output_path),
                fourcc,
                fps,
                (width, height)
            )
            logger.info(f"Video output initialized: {self.output_path}")
        
        self.start_time = time.time()
        
        try:
            while True:
                ret, frame = cap.read()
                
                if not ret:
                    logger.info("End of video reached")
                    break
                
                self.frame_count += 1
                
                # Stop if max frames reached
                if max_frames and self.frame_count > max_frames:
                    logger.info(f"Max frames ({max_frames}) reached")
                    break
                
                # Process frame
                self.perf_monitor.start()
                annotated_frame, stats = self.process_frame(frame)
                self.perf_monitor.end()
                
                # Display
                if display:
                    cv2.imshow('Object Counter - Press Q to Quit', annotated_frame)
                    if cv2.waitKey(1) & 0xFF == ord('q'):
                        logger.info("User quit")
                        break
                
                # Save
                if self.video_writer:
                    self.video_writer.write(annotated_frame)
                
                # Logging
                if self.frame_count % 30 == 0:
                    elapsed = time.time() - self.start_time
                    logger.info(
                        f"Frame {self.frame_count}/{total_frames} | "
                        f"Count: {stats['total']} | "
                        f"FPS: {self.perf_monitor.avg_fps:.1f} | "
                        f"Elapsed: {elapsed:.1f}s"
                    )
                
                # FPS limiting
                if fps_limit:
                    time.sleep(1 / fps_limit)
        
        except KeyboardInterrupt:
            logger.info("Interrupted by user")
        
        finally:
            cap.release()
            if self.video_writer:
                self.video_writer.release()
            cv2.destroyAllWindows()
            
            # Print final statistics
            self._print_final_stats()
    
    def process_frame(self, frame: np.ndarray) -> Tuple[np.ndarray, dict]:
        """
        Process single frame
        
        Args:
            frame: Input frame (BGR)
        
        Returns:
            (annotated_frame, statistics)
        """
        
        # Detect objects
        detections = self.detector.detect(frame)
        
        # Track objects
        tracks = self.tracker.update(detections)
        
        # Count objects
        self.counter.update(tracks)
        
        # Annotate frame
        annotated_frame = self._annotate_frame(frame, tracks, detections)
        
        # Get statistics
        stats = self.counter.get_stats()
        
        return annotated_frame, stats
    
    def _annotate_frame(self,
                       frame: np.ndarray,
                       tracks: list,
                       detections: np.ndarray) -> np.ndarray:
        """
        Draw annotations on frame
        
        Args:
            frame: Input frame
            tracks: List of track dictionaries
            detections: Detection array
        
        Returns:
            Annotated frame
        """
        
        annotated = frame.copy()
        h, w = frame.shape[:2]
        
        # Draw counting line
        if self.counter.counting_line:
            p1, p2 = self.counter.counting_line
            p1 = tuple(map(int, p1))
            p2 = tuple(map(int, p2))
            cv2.line(annotated, p1, p2, (0, 255, 0), 3)
            cv2.putText(annotated, "Counting Line", (p1[0] + 10, p1[1] - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        
        # Draw tracks with IDs
        for track in tracks:
            x1, y1, x2, y2 = map(int, track['bbox'])
            cx, cy = map(int, track['centroid'])
            track_id = track['track_id']
            is_confirmed = track.get('is_confirmed', False)
            
            # Color based on confirmation status
            color = (0, 255, 0) if is_confirmed else (0, 165, 255)
            
            # Draw bounding box
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
            
            # Draw track ID
            id_text = f'ID:{track_id}'
            cv2.putText(annotated, id_text, (x1, y1 - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
            
            # Draw centroid
            cv2.circle(annotated, (cx, cy), 4, (255, 0, 0), -1)
            
            # Draw trajectory (last few positions)
            if 'history' in track and len(track['history']) > 1:
                history = np.array(track['history'], dtype=np.int32)
                cv2.polylines(annotated, [history], False, color, 1)
        
        # Draw statistics panel
        stats = self.counter.get_stats()
        y_offset = 35
        bg_color = (20, 20, 20)
        text_color = (0, 255, 0)
        
        # Semi-transparent background for text
        cv2.rectangle(annotated, (10, 10), (400, y_offset + 120), bg_color, -1)
        cv2.addWeighted(annotated, 0.8, annotated, 0.2, 0)
        
        # Main count
        cv2.putText(annotated,
                   f"Total Count: {stats['total']}",
                   (20, y_offset),
                   cv2.FONT_HERSHEY_SIMPLEX,
                   1.2, text_color, 2)
        
        # Directional counts
        cv2.putText(annotated,
                   f"Up: {stats['up']}  Down: {stats['down']}",
                   (20, y_offset + 35),
                   cv2.FONT_HERSHEY_SIMPLEX,
                   0.7, (255, 255, 0), 2)
        
        cv2.putText(annotated,
                   f"Left: {stats['left']}  Right: {stats['right']}",
                   (20, y_offset + 60),
                   cv2.FONT_HERSHEY_SIMPLEX,
                   0.7, (255, 255, 0), 2)
        
        # Performance metrics
        cv2.putText(annotated,
                   f"FPS: {self.perf_monitor.avg_fps:.1f}  Latency: {self.perf_monitor.avg_latency_ms:.1f}ms",
                   (20, y_offset + 90),
                   cv2.FONT_HERSHEY_SIMPLEX,
                   0.6, (0, 200, 255), 1)
        
        # Frame count
        cv2.putText(annotated,
                   f"Frame: {self.frame_count}",
                   (w - 200, 30),
                   cv2.FONT_HERSHEY_SIMPLEX,
                   0.7, text_color, 1)
        
        return annotated
    
    def _print_final_stats(self):
        """Print final statistics"""
        
        elapsed_time = time.time() - self.start_time
        stats = self.counter.get_stats()
        
        logger.info("=" * 60)
        logger.info("PROCESSING COMPLETE")
        logger.info("=" * 60)
        logger.info(f"Total Frames: {self.frame_count}")
        logger.info(f"Total Time: {elapsed_time:.1f}s")
        logger.info(f"Average FPS: {self.perf_monitor.avg_fps:.1f}")
        logger.info(f"Average Latency: {self.perf_monitor.avg_latency_ms:.1f}ms")
        logger.info(f"Total Count: {stats['total']}")
        logger.info(f"  - Upward: {stats['up']}")
        logger.info(f"  - Downward: {stats['down']}")
        logger.info(f"  - Leftward: {stats['left']}")
        logger.info(f"  - Rightward: {stats['right']}")
        logger.info(f"Class Distribution: {stats['by_class']}")
        logger.info("=" * 60)


def main():
    """Command-line interface"""
    
    parser = argparse.ArgumentParser(
        description='Real-Time Object Counting System'
    )
    parser.add_argument(
        '--source',
        type=int,
        default=0,
        help='Video source (0 for webcam, or path to video file)'
    )
    parser.add_argument(
        '--model',
        type=str,
        default='models/yolov8s.pt',
        help='Path to YOLO model'
    )
    parser.add_argument(
        '--conf',
        type=float,
        default=0.5,
        help='Detection confidence threshold'
    )
    parser.add_argument(
        '--line',
        type=int,
        nargs=4,
        default=[100, 300, 640, 300],
        help='Counting line coordinates (x1 y1 x2 y2)'
    )
    parser.add_argument(
        '--save',
        action='store_true',
        help='Save output video'
    )
    parser.add_argument(
        '--output',
        type=str,
        default='outputs/realtime_output.mp4',
        help='Output video path'
    )
    parser.add_argument(
        '--max-frames',
        type=int,
        default=None,
        help='Maximum frames to process'
    )
    parser.add_argument(
        '--no-display',
        action='store_true',
        help='Disable display'
    )
    
    args = parser.parse_args()
    
    # Parse counting line
    counting_line = (
        (args.line[0], args.line[1]),
        (args.line[2], args.line[3])
    )
    
    # Create counter
    counter = RealtimeCounter(
        model_path=args.model,
        conf_threshold=args.conf,
        counting_line=counting_line,
        save_output=args.save,
        output_path=args.output
    )
    
    # Run
    counter.run(
        source=args.source,
        display=not args.no_display,
        max_frames=args.max_frames
    )


if __name__ == '__main__':
    main()
