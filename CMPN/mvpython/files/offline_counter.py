# offline/offline_counter.py
"""
Offline Object Counting
Batch processing for images and videos
"""

import cv2
import numpy as np
from pathlib import Path
from typing import Optional, Dict, List
import json
import logging
from datetime import datetime
import argparse
import sys

sys.path.insert(0, str(Path(__file__).parent.parent))

from detection_yolo_detector import YOLODetector
from tracking_deepsort import DeepSORT
from counting_counter import ObjectCounter

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


class OfflineCounter:
    """
    Offline batch processor for object counting
    Processes images and videos without real-time requirements
    """
    
    def __init__(self,
                 model_path: str = 'models/yolov8s.pt',
                 conf_threshold: float = 0.5,
                 counting_line: Optional[tuple] = None):
        """
        Initialize offline counter
        
        Args:
            model_path: Path to YOLO model
            conf_threshold: Detection confidence threshold
            counting_line: Line for counting ((x1,y1), (x2,y2))
        """
        
        logger.info("Initializing Offline Counter...")
        
        self.detector = YOLODetector(model_path, conf_threshold)
        self.tracker = DeepSORT(max_age=30, n_init=3)
        self.counter = ObjectCounter(counting_line=counting_line)
        
        logger.info("Offline Counter initialized")
    
    def process_image(self,
                     image_path: str,
                     output_dir: Optional[str] = None) -> Dict:
        """
        Process single image
        
        Args:
            image_path: Path to input image
            output_dir: Directory to save annotated image
        
        Returns:
            Dictionary with results
        """
        
        logger.info(f"Processing image: {image_path}")
        
        # Load image
        frame = cv2.imread(str(image_path))
        if frame is None:
            logger.error(f"Failed to load image: {image_path}")
            return {'error': f'Failed to load image: {image_path}'}
        
        h, w = frame.shape[:2]
        logger.info(f"Image size: {w}x{h}")
        
        # Detect
        detections = self.detector.detect(frame)
        
        # Track (single frame)
        tracks = self.tracker.update(detections)
        
        # Count
        self.counter.update(tracks)
        
        # Annotate
        annotated = self._annotate(frame, tracks, detections)
        
        # Save if requested
        output_path = None
        if output_dir:
            output_dir = Path(output_dir)
            output_dir.mkdir(parents=True, exist_ok=True)
            
            input_name = Path(image_path).stem
            output_path = output_dir / f"{input_name}_detected.jpg"
            
            cv2.imwrite(str(output_path), annotated)
            logger.info(f"Saved: {output_path}")
        
        stats = self.counter.get_stats()
        
        return {
            'image': str(image_path),
            'output': str(output_path) if output_path else None,
            'detections': len(detections),
            'tracks': len(tracks),
            'stats': stats
        }
    
    def process_video(self,
                     video_path: str,
                     output_path: Optional[str] = None,
                     skip_frames: int = 1) -> Dict:
        """
        Process video file
        
        Args:
            video_path: Path to input video
            output_path: Path to save output video
            skip_frames: Process every Nth frame
        
        Returns:
            Dictionary with results
        """
        
        logger.info(f"Processing video: {video_path}")
        
        # Open video
        cap = cv2.VideoCapture(str(video_path))
        
        if not cap.isOpened():
            logger.error(f"Failed to open video: {video_path}")
            return {'error': f'Failed to open video: {video_path}'}
        
        # Get video properties
        fps = cap.get(cv2.CAP_PROP_FPS)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        logger.info(f"Video: {width}x{height}, {fps} FPS, {total_frames} frames")
        
        # Initialize output video if requested
        writer = None
        if output_path is None:
            output_path = Path(video_path).parent / f"{Path(video_path).stem}_counted.mp4"
        
        output_path = Path(output_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        try:
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            writer = cv2.VideoWriter(
                str(output_path),
                fourcc,
                fps,
                (width, height)
            )
            
            if not writer.isOpened():
                logger.error("Failed to initialize video writer")
                return {'error': 'Failed to initialize video writer'}
        
        except Exception as e:
            logger.error(f"Error initializing video writer: {e}")
            return {'error': str(e)}
        
        # Process frames
        frame_idx = 0
        processed_frames = 0
        total_detections = 0
        
        try:
            while True:
                ret, frame = cap.read()
                
                if not ret:
                    break
                
                # Skip frames if requested
                if frame_idx % skip_frames != 0:
                    frame_idx += 1
                    continue
                
                # Detect
                detections = self.detector.detect(frame)
                total_detections += len(detections)
                
                # Track
                tracks = self.tracker.update(detections)
                
                # Count
                self.counter.update(tracks)
                
                # Annotate
                annotated = self._annotate(frame, tracks, detections)
                
                # Write
                writer.write(annotated)
                
                processed_frames += 1
                
                # Log progress
                if processed_frames % 50 == 0:
                    logger.info(f"Processed {processed_frames} frames")
                
                frame_idx += 1
        
        finally:
            cap.release()
            if writer:
                writer.release()
        
        logger.info(f"Video processing complete: {output_path}")
        
        stats = self.counter.get_stats()
        
        return {
            'video': str(video_path),
            'output': str(output_path),
            'frames_total': total_frames,
            'frames_processed': processed_frames,
            'detections_total': total_detections,
            'stats': stats
        }
    
    def process_folder(self,
                      folder_path: str,
                      output_folder: Optional[str] = None,
                      file_type: str = 'jpg') -> List[Dict]:
        """
        Process all images in folder
        
        Args:
            folder_path: Path to folder
            output_folder: Output folder
            file_type: File type to process (jpg, png, etc.)
        
        Returns:
            List of results
        """
        
        logger.info(f"Processing folder: {folder_path}")
        
        if output_folder is None:
            output_folder = Path(folder_path) / 'outputs'
        
        # Find all images
        image_files = list(Path(folder_path).glob(f'*.{file_type}'))
        logger.info(f"Found {len(image_files)} images")
        
        if not image_files:
            logger.warning(f"No {file_type} files found in {folder_path}")
            return []
        
        results = []
        
        for i, image_file in enumerate(image_files, 1):
            logger.info(f"Processing {i}/{len(image_files)}: {image_file.name}")
            
            result = self.process_image(str(image_file), output_folder)
            results.append(result)
            
            # Reset counter for next image
            self.counter.reset()
            self.tracker = DeepSORT(max_age=30, n_init=3)
        
        # Save summary
        summary_path = Path(output_folder) / 'summary.json'
        with open(summary_path, 'w') as f:
            json.dump(results, f, indent=2)
        
        logger.info(f"Summary saved: {summary_path}")
        
        return results
    
    def _annotate(self,
                 frame: np.ndarray,
                 tracks: List[Dict],
                 detections: np.ndarray) -> np.ndarray:
        """
        Annotate frame with detections and tracks
        
        Args:
            frame: Input frame
            tracks: Track list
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
            cv2.line(annotated, p1, p2, (0, 255, 0), 2)
        
        # Draw tracks
        for track in tracks:
            x1, y1, x2, y2 = map(int, track['bbox'])
            cx, cy = map(int, track['centroid'])
            track_id = track['track_id']
            
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (255, 0, 0), 2)
            cv2.putText(annotated, f'ID:{track_id}', (x1, y1 - 5),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 0), 1)
            cv2.circle(annotated, (cx, cy), 3, (0, 255, 0), -1)
        
        # Draw stats
        stats = self.counter.get_stats()
        cv2.putText(annotated, f"Count: {stats['total']}", (10, 30),
                   cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        
        return annotated
    
    def reset(self):
        """Reset counter and tracker"""
        self.counter.reset()
        self.tracker = DeepSORT(max_age=30, n_init=3)


def main():
    """Command-line interface"""
    
    parser = argparse.ArgumentParser(
        description='Offline Object Counting'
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
        help='Confidence threshold'
    )
    
    subparsers = parser.add_subparsers(dest='mode', help='Processing mode')
    
    # Image mode
    image_parser = subparsers.add_parser('image', help='Process single image')
    image_parser.add_argument('--input', required=True, help='Input image path')
    image_parser.add_argument('--output', help='Output directory')
    
    # Video mode
    video_parser = subparsers.add_parser('video', help='Process video')
    video_parser.add_argument('--input', required=True, help='Input video path')
    video_parser.add_argument('--output', help='Output video path')
    video_parser.add_argument('--skip', type=int, default=1, help='Skip frames')
    
    # Folder mode
    folder_parser = subparsers.add_parser('folder', help='Process folder')
    folder_parser.add_argument('--input', required=True, help='Input folder')
    folder_parser.add_argument('--output', help='Output folder')
    folder_parser.add_argument('--type', default='jpg', help='File type')
    
    args = parser.parse_args()
    
    # Create counter
    counter = OfflineCounter(
        model_path=args.model,
        conf_threshold=args.conf
    )
    
    # Process based on mode
    if args.mode == 'image':
        result = counter.process_image(args.input, args.output)
        print(json.dumps(result, indent=2))
    
    elif args.mode == 'video':
        result = counter.process_video(args.input, args.output, args.skip)
        print(json.dumps(result, indent=2))
    
    elif args.mode == 'folder':
        results = counter.process_folder(args.input, args.output, args.type)
        print(json.dumps(results, indent=2))
    
    else:
        parser.print_help()


if __name__ == '__main__':
    main()
