# OBJECT COUNTING ROBOT
## Complete End-to-End Implementation Guide
### Machine Vision and Robotic Perception System

---

## TABLE OF CONTENTS
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Technology Stack](#technology-stack)
4. [Project Folder Structure](#project-folder-structure)
5. [Dataset Creation](#dataset-creation)
6. [Model Training](#model-training)
7. [Object Tracking](#object-tracking)
8. [Counting Algorithm](#counting-algorithm)
9. [Real-Time Implementation](#real-time-implementation)
10. [Non-Real-Time Processing](#non-real-time-processing)
11. [User Interface](#user-interface)
12. [Robot Integration](#robot-integration)
13. [Performance Optimization](#performance-optimization)
14. [Testing & Evaluation](#testing--evaluation)
15. [Deployment Guide](#deployment-guide)
16. [Installation & Running](#installation--running)
17. [Future Improvements](#future-improvements)

---

## 1. PROJECT OVERVIEW

### What is an Object Counting Robot?
An Object Counting Robot is an intelligent system that uses computer vision and machine learning to automatically detect, track, and count objects in images, videos, or real-time camera streams. This system combines:

- **Deep Learning** (YOLOv8) for fast object detection
- **Multi-Object Tracking** (DeepSORT/ByteTrack) to maintain object identity
- **Counting Logic** to accurately count objects crossing specified regions
- **Real-Time Processing** for live camera feeds
- **Batch Processing** for uploaded images and videos

### Primary Use Cases

#### 1. **Warehouse & Inventory Management**
- Count packages on conveyor belts
- Track inventory movement
- Automate stock audits
- Monitor loading/unloading operations

#### 2. **Retail & Crowd Counting**
- Count people in stores
- Monitor crowd density
- Traffic flow analysis
- Queue management

#### 3. **Manufacturing & Quality Control**
- Count defective items on production lines
- Track part assembly
- Monitor workstation output
- Production efficiency metrics

#### 4. **Agriculture & Environmental Monitoring**
- Count crops in fields
- Monitor livestock
- Track wildlife populations
- Pest monitoring

#### 5. **Autonomous Robotics**
- Object detection for mobile robots
- Collision avoidance
- Environment mapping
- Task execution based on object presence

#### 6. **Traffic Management**
- Vehicle counting
- Traffic flow monitoring
- Parking space detection
- Road safety analysis

### System Goals

✅ **High Accuracy**: >95% detection accuracy on trained objects  
✅ **Real-Time Performance**: 30+ FPS on standard hardware  
✅ **Modular Architecture**: Easy to extend and integrate  
✅ **Edge Deployment**: Run on Raspberry Pi, Jetson Nano, etc.  
✅ **Production-Ready**: Robust error handling and logging  
✅ **User-Friendly**: Web dashboard for easy operation  

---

## 2. SYSTEM ARCHITECTURE

### Complete Pipeline Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                     OBJECT COUNTING SYSTEM PIPELINE                 │
└─────────────────────────────────────────────────────────────────────┘

INPUT SOURCES
├── Live Camera Stream (Webcam/IP Camera)
├── Video Files (MP4, AVI, etc.)
└── Static Images (JPG, PNG, etc.)

          ↓
┌─────────────────────────────────────────────────────────────────────┐
│                         PREPROCESSING STAGE                         │
├─────────────────────────────────────────────────────────────────────┤
│ • Frame Reading/Decoding                                            │
│ • Resize to model input size (640x640)                              │
│ • Normalize pixel values                                            │
│ • Color space conversion (BGR → RGB)                                │
└─────────────────────────────────────────────────────────────────────┘

          ↓
┌─────────────────────────────────────────────────────────────────────┐
│                   OBJECT DETECTION STAGE (YOLOv8)                   │
├─────────────────────────────────────────────────────────────────────┤
│ • Inference on preprocessed frame                                   │
│ • Generate bounding boxes + confidence scores                       │
│ • NMS (Non-Maximum Suppression) filtering                           │
│ • Extract: [x1, y1, x2, y2, confidence, class]                     │
└─────────────────────────────────────────────────────────────────────┘

          ↓
┌─────────────────────────────────────────────────────────────────────┐
│                    OBJECT TRACKING STAGE                            │
├─────────────────────────────────────────────────────────────────────┤
│ • DeepSORT / ByteTrack tracking                                     │
│ • Match detections to existing tracks                               │
│ • Assign unique IDs to objects                                      │
│ • Maintain historical trajectories                                  │
│ • Output: [track_id, bbox, class, age]                             │
└─────────────────────────────────────────────────────────────────────┘

          ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      COUNTING LOGIC STAGE                           │
├─────────────────────────────────────────────────────────────────────┤
│ • Define Counting Lines / ROI (Region of Interest)                  │
│ • Track object centroids                                            │
│ • Detect line crossing events                                       │
│ • Increment counter on unique crossing                              │
│ • Prevent duplicate counts (state tracking)                         │
│ • Output: [total_count, direction_split]                           │
└─────────────────────────────────────────────────────────────────────┘

          ↓
┌─────────────────────────────────────────────────────────────────────┐
│                  VISUALIZATION & STORAGE STAGE                      │
├─────────────────────────────────────────────────────────────────────┤
│ • Draw bounding boxes on frames                                     │
│ • Display track IDs                                                 │
│ • Show counting line                                                │
│ • Overlay statistics (count, FPS, etc.)                             │
│ • Save results to database                                          │
│ • Export reports/logs                                               │
└─────────────────────────────────────────────────────────────────────┘

          ↓
OUTPUT
├── Real-Time Dashboard
├── Count Statistics
├── Video with Annotations
├── JSON/CSV Reports
└── Database Records
```

### Detailed Data Flow

```
Frame Input (H×W×3)
       ↓
Resize → (640×640×3)
       ↓
Normalize → Tensor[1×640×640×3]
       ↓
YOLOv8 Forward Pass
       ↓
Output: Detections[N×6] = [x,y,w,h,conf,class]
       ↓
NMS Filter (conf_threshold=0.5, iou_threshold=0.45)
       ↓
Valid Detections[M×6]
       ↓
Feature Extraction (Deep features from CNN)
       ↓
DeepSORT/ByteTrack Matching
       ↓
Matched Tracks[M×5] = [track_id, x, y, w, h]
       ↓
Centroid Calculation [track_id, cx, cy]
       ↓
Counting Line Intersection Check
       ↓
Update Count & Draw Visualization
       ↓
Display Output
```

### System Components

#### 1. **Detection Module**
- Uses YOLOv8 (trained on custom dataset)
- Returns bounding boxes with confidence scores
- High accuracy with good speed tradeoff

#### 2. **Tracking Module**
- DeepSORT: Combines IoU + Appearance features
- ByteTrack: Simpler, faster, works without Re-ID
- Maintains object identity across frames

#### 3. **Counting Module**
- Defines counting regions/lines
- Detects centroid crossing events
- Maintains count state
- Prevents duplicate counts

#### 4. **Visualization Module**
- Renders bounding boxes
- Shows track IDs
- Draws counting lines
- Displays statistics overlay

#### 5. **Storage Module**
- Logs counts to database
- Saves video output
- Exports statistics
- Generates reports

---

## 3. TECHNOLOGY STACK

### Core Technologies & Justification

| Component | Technology | Why Chosen |
|-----------|-----------|-----------|
| **Object Detection** | YOLOv8 | State-of-the-art speed/accuracy, real-time capable, easy to train |
| **Tracking** | DeepSORT + ByteTrack | Robust ID assignment, handles occlusions, production-proven |
| **Deep Learning** | PyTorch | Flexible, well-documented, excellent ecosystem |
| **Computer Vision** | OpenCV | Fast, optimized C++ backend, image processing utilities |
| **Python Framework** | Python 3.10+ | Rich library support, easy to learn, rapid development |
| **Web Dashboard** | Streamlit | Interactive UI without frontend expertise, real-time updates |
| **Database** | SQLite/PostgreSQL | Lightweight, queryable, scaling options |
| **Edge Deployment** | TensorRT/ONNX | Model acceleration, hardware optimization |
| **Robotics Integration** | ROS (Optional) | Standard robotics middleware, device communication |

### Development Environment

```
Python 3.10+
├── PyTorch (GPU support via CUDA 11.8+)
├── YOLOv8 (ultralytics)
├── OpenCV 4.8+
├── DeepSORT (norfair)
├── Streamlit 1.28+
├── NumPy & SciPy
├── SQLAlchemy
├── matplotlib & seaborn
└── FastAPI (optional for REST API)
```

### Hardware Requirements

**Minimum (CPU-only):**
- Intel i5/AMD Ryzen 5 or equivalent
- 8GB RAM
- Webcam or video file input

**Recommended (GPU):**
- NVIDIA GPU (RTX 3060 or better)
- 16GB+ RAM
- High-speed storage (SSD)

**Edge Devices:**
- Jetson Nano: 4GB RAM, 128-core Maxwell GPU
- Raspberry Pi 5: 8GB RAM, requires optimization
- NVIDIA Jetson AGX: High-end edge deployment

---

## 4. PROJECT FOLDER STRUCTURE

```
object-counting-robot/
│
├── README.md                          # Project documentation
├── requirements.txt                   # Python dependencies
├── setup.py                           # Installation script
├── config.yaml                        # Global configuration
│
├── data/                              # Dataset management
│   ├── raw/                           # Original images
│   │   ├── train/                     # Training images
│   │   ├── val/                       # Validation images
│   │   └── test/                      # Test images
│   ├── processed/                     # Preprocessed data
│   ├── labels/                        # YOLO format annotations
│   │   ├── train/
│   │   ├── val/
│   │   └── test/
│   ├── dataset.yaml                   # YOLO dataset config
│   └── splits.json                    # Train/val/test split info
│
├── models/                            # Trained models
│   ├── yolov8_custom.pt              # Trained YOLO weights
│   ├── yolov8_custom_onnx.onnx       # ONNX format
│   ├── yolov8_custom_torchscript.pt  # TorchScript format
│   ├── deep_sort_checkpoint.pt        # DeepSORT weights
│   └── model_metrics.json             # Training metrics
│
├── detection/                         # Object detection module
│   ├── __init__.py
│   ├── yolo_detector.py              # YOLOv8 detection wrapper
│   ├── detector_base.py              # Abstract detector class
│   └── utils.py                       # Detection utilities
│
├── tracking/                          # Multi-object tracking
│   ├── __init__.py
│   ├── tracker.py                    # DeepSORT/ByteTrack wrapper
│   ├── deepsort.py                   # DeepSORT implementation
│   ├── bytetrack.py                  # ByteTrack implementation
│   └── utils.py                       # Tracking utilities
│
├── counting/                          # Counting logic
│   ├── __init__.py
│   ├── counter.py                    # Main counting module
│   ├── line_crossing.py              # Line crossing logic
│   ├── region_based.py               # Region-based counting
│   └── utils.py                       # Counting utilities
│
├── realtime/                          # Real-time processing
│   ├── __init__.py
│   ├── realtime_counter.py           # Main real-time script
│   ├── camera_source.py              # Camera handling
│   ├── video_writer.py               # Output video saving
│   └── performance_monitor.py         # FPS/latency tracking
│
├── offline/                           # Batch processing
│   ├── __init__.py
│   ├── offline_counter.py            # Batch processing script
│   ├── video_processor.py            # Video frame iteration
│   ├── image_processor.py            # Image processing
│   └── batch_handler.py              # Batch job management
│
├── robot_control/                     # Robot integration
│   ├── __init__.py
│   ├── robot_interface.py            # Abstract robot class
│   ├── ros_interface.py              # ROS integration
│   ├── serial_interface.py           # Serial communication
│   ├── mqtt_publisher.py             # MQTT messaging
│   └── utils.py                       # Robot utilities
│
├── database/                          # Data persistence
│   ├── __init__.py
│   ├── models.py                     # SQLAlchemy models
│   ├── db_manager.py                 # Database operations
│   ├── queries.py                    # Common queries
│   └── schema.sql                    # Database schema
│
├── utils/                             # General utilities
│   ├── __init__.py
│   ├── logger.py                     # Logging configuration
│   ├── config_loader.py              # Config management
│   ├── image_utils.py                # Image operations
│   ├── video_utils.py                # Video operations
│   ├── metrics.py                    # Evaluation metrics
│   └── performance.py                # Performance monitoring
│
├── ui/                                # User interface
│   ├── streamlit_app.py              # Streamlit dashboard
│   ├── flask_app.py                  # Flask REST API
│   ├── static/                       # CSS, JS assets
│   ├── templates/                    # HTML templates
│   └── pages/                        # Multi-page Streamlit apps
│
├── scripts/                           # Standalone scripts
│   ├── train_yolo.py                 # Model training
│   ├── evaluate_model.py             # Model evaluation
│   ├── download_dataset.py           # Dataset download
│   ├── convert_model.py              # Model conversion
│   └── test_pipeline.py              # End-to-end testing
│
├── tests/                             # Unit & integration tests
│   ├── __init__.py
│   ├── test_detection.py
│   ├── test_tracking.py
│   ├── test_counting.py
│   ├── test_integration.py
│   └── fixtures/                     # Test data
│
├── notebooks/                         # Jupyter notebooks
│   ├── 01_eda.ipynb                  # Exploratory data analysis
│   ├── 02_training.ipynb             # Model training
│   ├── 03_evaluation.ipynb           # Model evaluation
│   └── 04_inference.ipynb            # Inference examples
│
├── docs/                              # Documentation
│   ├── INSTALLATION.md               # Setup instructions
│   ├── API.md                        # API documentation
│   ├── ARCHITECTURE.md               # Architecture details
│   ├── DEPLOYMENT.md                 # Deployment guide
│   └── TROUBLESHOOTING.md            # Common issues
│
├── logs/                              # Application logs
│   ├── app.log
│   ├── training.log
│   └── errors.log
│
├── outputs/                           # Results & exports
│   ├── videos/                       # Processed videos
│   ├── reports/                      # PDF/HTML reports
│   ├── statistics.csv                # Count statistics
│   └── model_checkpoints/            # Training checkpoints
│
├── examples/                          # Example scripts
│   ├── basic_detection.py
│   ├── basic_tracking.py
│   ├── basic_counting.py
│   └── advanced_usage.py
│
└── docker/                            # Docker configuration
    ├── Dockerfile
    ├── docker-compose.yml
    └── .dockerignore
```

### Folder Descriptions

| Folder | Purpose |
|--------|---------|
| **data/** | Dataset storage, annotations, preprocessing outputs |
| **models/** | Trained weights, checkpoints, exported formats |
| **detection/** | YOLOv8 detection code, inference wrappers |
| **tracking/** | DeepSORT, ByteTrack implementations |
| **counting/** | Line crossing, region-based counting logic |
| **realtime/** | Live camera, webcam processing |
| **offline/** | Batch video/image processing |
| **robot_control/** | Robot integration, communication protocols |
| **database/** | ORM models, database management |
| **utils/** | Logger, config, metrics, performance monitoring |
| **ui/** | Streamlit dashboard, Flask API |
| **scripts/** | Training, evaluation, conversion scripts |
| **tests/** | Unit tests, integration tests |
| **notebooks/** | Jupyter notebooks for analysis |
| **docs/** | Complete documentation |
| **logs/** | Application and training logs |
| **outputs/** | Results, reports, videos |
| **examples/** | Sample code for reference |
| **docker/** | Containerization files |

---

## 5. DATASET CREATION

### Why Dataset Quality Matters

✅ **Better accuracy** comes from diverse, well-labeled data  
✅ **Generalization** to real-world conditions  
✅ **Domain adaptation** for specific use cases  

### Step 1: Image Collection

#### Option A: Use Public Datasets
- **COCO Dataset**: 330K images, 80 object classes
- **ImageNet**: 1.4M images, 1000 classes
- **Pascal VOC**: 16.5K images, 20 object classes
- **Open Images**: 9M images, 600 classes
- **Roboflow Universe**: Pre-labeled datasets by domain

#### Option B: Collect Custom Data
```python
# Capture images from webcam
import cv2

cap = cv2.VideoCapture(0)
count = 0

while True:
    ret, frame = cap.read()
    if ret:
        # Save every 5th frame
        if count % 5 == 0:
            cv2.imwrite(f'raw_images/frame_{count:06d}.jpg', frame)
        count += 1
        
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

cap.release()
cv2.destroyAllWindows()
```

### Step 2: Dataset Annotation

#### Tool Comparison

| Tool | Format | Ease | Cost |
|------|--------|------|------|
| **LabelImg** | XML (Pascal VOC) / YOLO | ⭐⭐⭐ | Free |
| **CVAT** | Multiple | ⭐⭐ | Free |
| **Roboflow** | Automatic conversion | ⭐⭐⭐⭐⭐ | Freemium |
| **Label Studio** | Multiple formats | ⭐⭐⭐ | Free/Paid |
| **Labelme** | JSON | ⭐⭐⭐ | Free |

#### Using LabelImg for YOLO Format

```bash
# Install
pip install labelImg

# Run
labelImg /path/to/images /path/to/output

# Creates YOLO format: one .txt per image
# Format: <class_id> <x_center_norm> <y_center_norm> <width_norm> <height_norm>
# Example: 0 0.523 0.456 0.234 0.567
```

#### Using Roboflow (Recommended)

```bash
# Install Roboflow CLI
pip install roboflow

# Upload and annotate via web interface
# Download in YOLO format
```

### Step 3: YOLO Format Conversion

```python
# Convert from other formats to YOLO
# YOLO format: class_id cx cy width height (normalized 0-1)

import os
import json
import cv2
from pathlib import Path

def pascal_voc_to_yolo(xml_file, output_dir):
    """Convert Pascal VOC XML to YOLO format"""
    import xml.etree.ElementTree as ET
    
    tree = ET.parse(xml_file)
    root = tree.getroot()
    
    filename = os.path.splitext(os.path.basename(xml_file))[0]
    
    size = root.find('size')
    width = int(size.find('width').text)
    height = int(size.find('height').text)
    
    yolo_file = os.path.join(output_dir, f'{filename}.txt')
    
    with open(yolo_file, 'w') as f:
        for obj in root.findall('object'):
            class_name = obj.find('name').text
            # Map class_name to class_id
            class_id = class_mapping.get(class_name, 0)
            
            bbox = obj.find('bndbox')
            xmin = int(bbox.find('xmin').text)
            ymin = int(bbox.find('ymin').text)
            xmax = int(bbox.find('xmax').text)
            ymax = int(bbox.find('ymax').text)
            
            # Convert to normalized center coordinates
            cx = (xmin + xmax) / (2 * width)
            cy = (ymin + ymax) / (2 * height)
            w = (xmax - xmin) / width
            h = (ymax - ymin) / height
            
            f.write(f'{class_id} {cx} {cy} {w} {h}\n')

# Process all files
for xml_file in Path('annotations').glob('*.xml'):
    pascal_voc_to_yolo(str(xml_file), 'labels')
```

### Step 4: Dataset Organization

```python
import shutil
import random
from pathlib import Path

def create_yolo_dataset(images_dir, labels_dir, output_dir, train_ratio=0.7, val_ratio=0.15):
    """Organize dataset for YOLO training"""
    
    # Create directories
    for split in ['train', 'val', 'test']:
        Path(f'{output_dir}/{split}/images').mkdir(parents=True, exist_ok=True)
        Path(f'{output_dir}/{split}/labels').mkdir(parents=True, exist_ok=True)
    
    # Get all images
    images = list(Path(images_dir).glob('*.jpg')) + list(Path(images_dir).glob('*.png'))
    random.shuffle(images)
    
    # Split dataset
    n = len(images)
    train_end = int(n * train_ratio)
    val_end = train_end + int(n * val_ratio)
    
    train_images = images[:train_end]
    val_images = images[train_end:val_end]
    test_images = images[val_end:]
    
    # Copy files
    for split, split_images in [('train', train_images), ('val', val_images), ('test', test_images)]:
        for img_file in split_images:
            label_file = Path(labels_dir) / f'{img_file.stem}.txt'
            
            # Copy image
            shutil.copy(img_file, f'{output_dir}/{split}/images/{img_file.name}')
            
            # Copy label
            if label_file.exists():
                shutil.copy(label_file, f'{output_dir}/{split}/labels/{label_file.name}')
    
    return {
        'train': len(train_images),
        'val': len(val_images),
        'test': len(test_images)
    }

# Create dataset.yaml for YOLO
dataset_config = """
path: /path/to/dataset
train: train/images
val: val/images
test: test/images

nc: 1  # number of classes
names:
  0: 'object'  # class name
"""

with open('data/dataset.yaml', 'w') as f:
    f.write(dataset_config)
```

### Step 5: Dataset Statistics & Quality Checks

```python
import numpy as np
from pathlib import Path
import matplotlib.pyplot as plt

def analyze_dataset(labels_dir):
    """Analyze dataset statistics"""
    
    class_counts = {}
    bbox_areas = []
    bbox_widths = []
    bbox_heights = []
    
    for label_file in Path(labels_dir).glob('*.txt'):
        with open(label_file) as f:
            for line in f:
                parts = line.strip().split()
                class_id = int(parts[0])
                w = float(parts[3])
                h = float(parts[4])
                
                class_counts[class_id] = class_counts.get(class_id, 0) + 1
                bbox_areas.append(w * h)
                bbox_widths.append(w)
                bbox_heights.append(h)
    
    # Print statistics
    print(f"Total annotations: {sum(class_counts.values())}")
    print(f"Class distribution: {class_counts}")
    print(f"Mean bbox area: {np.mean(bbox_areas):.4f}")
    print(f"Bbox area std: {np.std(bbox_areas):.4f}")
    
    # Visualize
    fig, axes = plt.subplots(1, 3, figsize=(15, 4))
    axes[0].hist(bbox_areas, bins=50)
    axes[0].set_title('Bounding Box Areas')
    
    axes[1].hist(bbox_widths, bins=50)
    axes[1].set_title('Bounding Box Widths')
    
    axes[2].hist(bbox_heights, bins=50)
    axes[2].set_title('Bounding Box Heights')
    
    plt.tight_layout()
    plt.savefig('dataset_statistics.png')
```

---

## 6. OBJECT DETECTION MODEL TRAINING

### Training Pipeline

```python
# train_yolo.py - Complete training script

from ultralytics import YOLO
import torch
import yaml
from pathlib import Path
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def train_yolo_model(
    data_config='data/dataset.yaml',
    model_size='n',  # nano, small, medium, large, extra-large
    epochs=100,
    batch_size=16,
    img_size=640,
    device=0  # GPU device
):
    """
    Train YOLOv8 model on custom dataset
    
    Args:
        data_config: Path to dataset.yaml
        model_size: Model size (n, s, m, l, x)
        epochs: Number of training epochs
        batch_size: Batch size for training
        img_size: Input image size
        device: GPU device ID
    """
    
    # Verify dataset config exists
    assert Path(data_config).exists(), f"Dataset config not found: {data_config}"
    
    # Load model
    logger.info(f"Loading YOLOv8-{model_size} model...")
    model = YOLO(f'yolov8{model_size}.pt')
    
    # Verify CUDA availability
    device_str = f'cuda:{device}' if torch.cuda.is_available() else 'cpu'
    logger.info(f"Using device: {device_str}")
    
    # Training configuration
    results = model.train(
        data=data_config,
        epochs=epochs,
        imgsz=img_size,
        batch=batch_size,
        device=device,
        
        # Learning parameters
        lr0=0.01,  # Initial learning rate
        lrf=0.01,  # Final learning rate
        momentum=0.937,
        weight_decay=0.0005,
        
        # Augmentation
        hsv_h=0.015,  # HSV-Hue augmentation
        hsv_s=0.7,    # HSV-Saturation augmentation
        hsv_v=0.4,    # HSV-Value augmentation
        degrees=10.0, # Rotation
        translate=0.1,
        scale=0.5,
        flipud=0.0,
        fliplr=0.5,
        mosaic=1.0,
        
        # Optimization
        optimizer='SGD',  # SGD, Adam, AdamW
        patience=20,  # EarlyStopping patience
        
        # Output
        name='yolov8_custom',
        save=True,
        save_period=10,
        exist_ok=False,
        
        # Validation
        val=True,
        patience=20,
        
        # Callbacks
        verbose=True,
        plots=True
    )
    
    return results

def evaluate_model(model_path, data_config):
    """Evaluate trained model on test set"""
    
    model = YOLO(model_path)
    metrics = model.val(data=data_config)
    
    logger.info(f"Evaluation Results:")
    logger.info(f"mAP50: {metrics.box.map50}")
    logger.info(f"mAP50-95: {metrics.box.map}")
    logger.info(f"Precision: {metrics.box.mp}")
    logger.info(f"Recall: {metrics.box.mr}")
    
    return metrics

def export_model(model_path, output_dir='models'):
    """Export model to multiple formats"""
    
    model = YOLO(model_path)
    
    export_formats = {
        'pytorch': model_path,  # .pt
        'torchscript': f'{output_dir}/yolov8_custom_torchscript.pt',
        'onnx': f'{output_dir}/yolov8_custom.onnx',
        'tensorrt': f'{output_dir}/yolov8_custom.engine',
    }
    
    logger.info("Exporting model to multiple formats...")
    
    # Export to ONNX
    model.export(format='onnx')
    logger.info("✓ ONNX exported")
    
    # Export to TorchScript
    model.export(format='torchscript')
    logger.info("✓ TorchScript exported")
    
    # Export to TensorRT (NVIDIA GPUs only)
    if torch.cuda.is_available():
        model.export(format='engine')
        logger.info("✓ TensorRT exported")
    
    return export_formats

if __name__ == '__main__':
    # Train model
    results = train_yolo_model(
        data_config='data/dataset.yaml',
        model_size='s',  # Small model for faster training
        epochs=100,
        batch_size=16
    )
    
    # Evaluate model
    best_model = 'runs/detect/yolov8_custom/weights/best.pt'
    metrics = evaluate_model(best_model, 'data/dataset.yaml')
    
    # Export model
    export_model(best_model)
```

### Key Training Metrics

```
Training Metrics Logged:
├── Loss Functions
│   ├── box_loss: Bounding box regression loss
│   ├── cls_loss: Classification loss
│   └── dfl_loss: Distribution focal loss
├── Detection Metrics
│   ├── mAP50: Mean average precision @ IoU 0.5
│   ├── mAP50-95: Mean average precision @ IoU 0.5:0.95
│   ├── precision: TP / (TP + FP)
│   └── recall: TP / (TP + FN)
├── Speed Metrics
│   ├── preprocess: Image preprocessing time (ms)
│   ├── inference: Model inference time (ms)
│   └── postprocess: NMS and output processing (ms)
└── Resource Metrics
    ├── gpu_mem: GPU memory usage
    └── batch_time: Time per batch
```

---

## 7. OBJECT TRACKING SYSTEM

### Why Tracking Matters

**Problem without Tracking:**
```
Frame 1: Detect object at (100, 100) - Count: 1
Frame 2: Same object at (105, 105) - Count: 2
Frame 3: Same object at (110, 110) - Count: 3
→ Result: Single object counted 3 times! ❌
```

**Solution with Tracking:**
```
Frame 1: Detect object → Assign ID: 1
Frame 2: Track ID 1 to (105, 105)
Frame 3: Track ID 1 to (110, 110)
→ Result: Single object counted once ✓
```

### DeepSORT Implementation

```python
# detection/deepsort_tracker.py

import numpy as np
from collections import OrderedDict, deque
from scipy.spatial.distance import euclidean
import cv2

class DeepSORT:
    """
    Simple Re-identification (Re-ID) based tracker
    Uses Centroid + IoU matching + appearance features
    """
    
    def __init__(self, max_age=30, n_init=3):
        """
        Args:
            max_age: Max frames to keep alive without detection (30 frames @ 30FPS = 1 sec)
            n_init: Detections needed before track confirmation
        """
        self.max_age = max_age
        self.n_init = n_init
        self.tracks = {}
        self.next_id = 1
        self.frame_idx = 0
    
    def update(self, detections):
        """
        Update tracker with new detections
        
        Args:
            detections: Array of [x1, y1, x2, y2, confidence, class_id]
        
        Returns:
            List of [track_id, x1, y1, x2, y2, confidence, class_id]
        """
        
        self.frame_idx += 1
        
        # Predict new locations for existing tracks
        for track_id, track in list(self.tracks.items()):
            track.predict()
        
        # Match detections to existing tracks
        matched_indices, unmatched_detections, unmatched_tracks = self._match_detections(detections)
        
        # Update matched tracks
        for detection_idx, track_id in matched_indices:
            self.tracks[track_id].update(detections[detection_idx])
        
        # Create new tracks for unmatched detections
        for detection_idx in unmatched_detections:
            self._create_track(detections[detection_idx])
        
        # Mark unmatched tracks as dead
        for track_id in unmatched_tracks:
            self.tracks[track_id].age += 1
        
        # Remove old tracks
        self.tracks = {
            tid: track for tid, track in self.tracks.items()
            if track.age < self.max_age
        }
        
        # Return active tracks
        output = []
        for track_id, track in self.tracks.items():
            if track.is_confirmed() or self.frame_idx < self.n_init:
                output.append(track.to_output())
        
        return np.array(output)
    
    def _match_detections(self, detections):
        """Match detections to existing tracks"""
        
        # Calculate IoU matrix between tracks and detections
        iou_matrix = np.zeros((len(self.tracks), len(detections)))
        
        for track_idx, (_, track) in enumerate(self.tracks.items()):
            for det_idx, det in enumerate(detections):
                iou_matrix[track_idx, det_idx] = self._iou(track.bbox, det[:4])
        
        # Hungarian algorithm for assignment
        from scipy.optimize import linear_sum_assignment
        
        track_indices, detection_indices = linear_sum_assignment(-iou_matrix)  # Negate for min problem
        
        matched_indices = []
        unmatched_tracks = set(range(len(self.tracks)))
        unmatched_detections = set(range(len(detections)))
        
        for t_idx, d_idx in zip(track_indices, detection_indices):
            if iou_matrix[t_idx, d_idx] < 0.1:  # Too low IoU
                continue
            
            matched_indices.append((d_idx, list(self.tracks.keys())[t_idx]))
            unmatched_tracks.discard(t_idx)
            unmatched_detections.discard(d_idx)
        
        return matched_indices, list(unmatched_detections), list(unmatched_tracks)
    
    def _create_track(self, detection):
        """Create new track for unmatched detection"""
        track = Track(
            id=self.next_id,
            bbox=detection[:4],
            confidence=detection[4],
            class_id=detection[5],
            age=0,
            n_init=self.n_init
        )
        self.tracks[self.next_id] = track
        self.next_id += 1
    
    @staticmethod
    def _iou(box1, box2):
        """Calculate IoU between two boxes"""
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
        
        return inter_area / (union_area + 1e-6)


class Track:
    """Single tracked object"""
    
    def __init__(self, id, bbox, confidence, class_id, age=0, n_init=3):
        self.id = id
        self.bbox = np.array(bbox, dtype=float)
        self.confidence = confidence
        self.class_id = class_id
        self.age = age
        self.n_init = n_init
        self.hits = 1
        self.centroid = self._get_centroid()
        self.history = deque(maxlen=30)
        self.history.append(self.centroid)
    
    def predict(self):
        """Predict next position using simple constant velocity model"""
        if len(self.history) >= 2:
            # Velocity = current_pos - previous_pos
            velocity = self.history[-1] - self.history[-2]
            self.centroid = self.centroid + velocity
    
    def update(self, detection):
        """Update track with new detection"""
        self.bbox = detection[:4]
        self.confidence = detection[4]
        self.hits += 1
        self.centroid = self._get_centroid()
        self.history.append(self.centroid)
    
    def _get_centroid(self):
        """Get bounding box centroid"""
        x_min, y_min, x_max, y_max = self.bbox
        cx = (x_min + x_max) / 2
        cy = (y_min + y_max) / 2
        return np.array([cx, cy])
    
    def is_confirmed(self):
        """Check if track is confirmed"""
        return self.hits >= self.n_init
    
    def to_output(self):
        """Format track for output"""
        return {
            'track_id': self.id,
            'bbox': self.bbox,
            'centroid': self.centroid,
            'confidence': self.confidence,
            'class_id': self.class_id,
            'hits': self.hits,
            'age': self.age
        }
```

### ByteTrack Implementation (Faster Alternative)

```python
# tracking/bytetrack.py - Simplified ByteTrack

class ByteTrack:
    """
    Simpler tracking without appearance features
    Uses only bounding box IoU for matching
    Faster than DeepSORT
    """
    
    def __init__(self, track_thresh=0.5, track_buffer=30, match_thresh=0.8):
        self.track_thresh = track_thresh
        self.track_buffer = track_buffer  # Max frames before removing track
        self.match_thresh = match_thresh
        self.tracks = []
        self.frame_idx = 0
        self.next_id = 1
    
    def update(self, detections):
        """
        Update tracks with new detections
        
        Args:
            detections: Array of [[x1, y1, x2, y2, score], ...]
        
        Returns:
            Array of active tracks [[track_id, x1, y1, x2, y2], ...]
        """
        
        self.frame_idx += 1
        
        # Separate detections by score
        high_conf_dets = detections[detections[:, 4] > self.track_thresh]
        low_conf_dets = detections[detections[:, 4] <= self.track_thresh]
        
        # Update existing tracks with high-confidence detections
        unmatched_tracks, unmatched_dets = self._match_detections(
            self.tracks, high_conf_dets
        )
        
        # Try to recover lost tracks with low-confidence detections
        if len(low_conf_dets) > 0 and len(unmatched_tracks) > 0:
            _, unmatched_dets_2 = self._match_detections(
                unmatched_tracks, low_conf_dets
            )
            # Update unmatched tracks list
        
        # Create new tracks for unmatched detections
        for det in high_conf_dets[unmatched_dets]:
            self._create_track(det)
        
        # Remove dead tracks
        self.tracks = [t for t in self.tracks if t.age < self.track_buffer]
        
        # Return active tracks
        output = []
        for track in self.tracks:
            if track.is_confirmed():
                output.append([track.id, *track.bbox])
        
        return np.array(output)
    
    def _match_detections(self, tracks, dets):
        """Match detections to tracks"""
        if len(tracks) == 0:
            return tracks, np.arange(len(dets))
        
        # IoU matrix
        iou_matrix = np.zeros((len(tracks), len(dets)))
        for t_idx, track in enumerate(tracks):
            for d_idx, det in enumerate(dets):
                iou_matrix[t_idx, d_idx] = self._iou(track.bbox, det[:4])
        
        # Match using threshold
        from scipy.optimize import linear_sum_assignment
        t_indices, d_indices = linear_sum_assignment(-iou_matrix)
        
        unmatched_tracks = []
        unmatched_dets = set(range(len(dets)))
        
        for t_idx, d_idx in zip(t_indices, d_indices):
            if iou_matrix[t_idx, d_idx] > self.match_thresh:
                tracks[t_idx].update(dets[d_idx])
                unmatched_dets.discard(d_idx)
            else:
                unmatched_tracks.append(tracks[t_idx])
        
        for t_idx in range(len(tracks)):
            if t_idx not in t_indices:
                unmatched_tracks.append(tracks[t_idx])
        
        return unmatched_tracks, np.array(list(unmatched_dets))
    
    def _create_track(self, det):
        """Create new track"""
        track = Track(
            id=self.next_id,
            bbox=det[:4],
            score=det[4]
        )
        self.tracks.append(track)
        self.next_id += 1
    
    @staticmethod
    def _iou(box1, box2):
        """Calculate IoU"""
        x1_min, y1_min, x1_max, y1_max = box1
        x2_min, y2_min, x2_max, y2_max = box2
        
        inter_xmin = max(x1_min, x2_min)
        inter_ymin = max(y1_min, y2_min)
        inter_xmax = min(x1_max, x2_max)
        inter_ymax = min(y1_max, y2_max)
        
        inter_w = max(0, inter_xmax - inter_xmin)
        inter_h = max(0, inter_ymax - inter_ymin)
        inter_area = inter_w * inter_h
        
        box1_area = (x1_max - x1_min) * (y1_max - y1_min)
        box2_area = (x2_max - x2_min) * (y2_max - y2_min)
        union_area = box1_area + box2_area - inter_area
        
        return inter_area / (union_area + 1e-6)
```

---

## 8. COUNTING ALGORITHM

### Line Crossing Counting

```python
# counting/counter.py - Main counting logic

import numpy as np
import cv2
from collections import defaultdict

class ObjectCounter:
    """
    Count objects crossing a line or within a region
    """
    
    def __init__(self, counting_line=None, counting_region=None):
        """
        Args:
            counting_line: ((x1, y1), (x2, y2)) tuple defining count line
            counting_region: ((x1, y1), (x2, y2)) tuple defining counting region
        """
        self.counting_line = counting_line  # For line crossing
        self.counting_region = counting_region  # For region-based
        
        self.total_count = 0
        self.object_counts = defaultdict(int)  # Per-class counts
        self.crossed_objects = set()  # Track IDs that already crossed
        self.count_up = 0  # Objects crossing upward
        self.count_down = 0  # Objects crossing downward
        self.count_left = 0  # Objects crossing left
        self.count_right = 0  # Objects crossing right
        
        self.history = []  # Store crossing events
    
    def update(self, tracks):
        """
        Update counter with new track positions
        
        Args:
            tracks: List of track dictionaries with 'track_id', 'bbox', 'centroid', 'class_id'
        """
        
        for track in tracks:
            track_id = track['track_id']
            centroid = track['centroid']
            class_id = track.get('class_id', 0)
            
            # Check if object should be counted
            if self._should_count(track_id, centroid):
                self.total_count += 1
                self.object_counts[class_id] += 1
                self.crossed_objects.add(track_id)
                
                # Determine direction
                direction = self._get_direction(track)
                self._log_event(track_id, centroid, class_id, direction)
    
    def _should_count(self, track_id, centroid):
        """Check if track should be counted"""
        
        # Don't recount same object
        if track_id in self.crossed_objects:
            return False
        
        # Check if centroid crossed counting line
        if self.counting_line:
            if self._crosses_line(centroid, track_id):
                return True
        
        # Check if in counting region
        elif self.counting_region:
            if self._in_region(centroid):
                return True
        
        return False
    
    def _crosses_line(self, current_centroid, track_id):
        """
        Detect if object centroid crosses the counting line
        Uses previous centroid from history
        """
        
        x1, y1 = self.counting_line[0]
        x2, y2 = self.counting_line[1]
        
        # Get previous position
        prev_positions = [h['centroid'] for h in self.history if h['track_id'] == track_id]
        
        if not prev_positions:
            return False
        
        prev_centroid = prev_positions[-1]
        
        # Check if line segment from prev to current crosses counting line
        # Using cross product method
        
        def ccw(A, B, C):
            """Check if three points are in counter-clockwise order"""
            return (C[1] - A[1]) * (B[0] - A[0]) > (B[1] - A[1]) * (C[0] - A[0])
        
        line_p1 = np.array([x1, y1])
        line_p2 = np.array([x2, y2])
        
        # Check if line from prev to current intersects with counting line
        intersects = (
            ccw(line_p1, prev_centroid, current_centroid) !=
            ccw(line_p2, prev_centroid, current_centroid)
        ) and (
            ccw(line_p1, line_p2, prev_centroid) !=
            ccw(line_p1, line_p2, current_centroid)
        )
        
        return intersects
    
    def _in_region(self, centroid):
        """Check if centroid is in counting region"""
        x1, y1 = self.counting_region[0]
        x2, y2 = self.counting_region[1]
        
        cx, cy = centroid
        return x1 <= cx <= x2 and y1 <= cy <= y2
    
    def _get_direction(self, track):
        """Determine direction of object movement"""
        
        # Get history for this track
        prev_positions = [h['centroid'] for h in self.history if h['track_id'] == track['track_id']]
        
        if len(prev_positions) < 2:
            return 'unknown'
        
        prev = prev_positions[-1]
        curr = track['centroid']
        
        dy = curr[1] - prev[1]  # Y change
        dx = curr[0] - prev[0]  # X change
        
        # Determine primary direction
        if abs(dy) > abs(dx):
            return 'down' if dy > 0 else 'up'
        else:
            return 'right' if dx > 0 else 'left'
    
    def _log_event(self, track_id, centroid, class_id, direction):
        """Log counting event"""
        
        event = {
            'timestamp': len(self.history),
            'track_id': track_id,
            'centroid': centroid,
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
    
    def reset(self):
        """Reset counter"""
        self.total_count = 0
        self.object_counts.clear()
        self.crossed_objects.clear()
        self.count_up = 0
        self.count_down = 0
        self.count_left = 0
        self.count_right = 0
        self.history.clear()
    
    def get_stats(self):
        """Get counter statistics"""
        return {
            'total': self.total_count,
            'by_class': dict(self.object_counts),
            'up': self.count_up,
            'down': self.count_down,
            'left': self.count_left,
            'right': self.count_right,
            'history_length': len(self.history)
        }
```

---

## 9. REAL-TIME OBJECT COUNTING

### Main Real-Time Script

```python
# realtime/realtime_counter.py

import cv2
import numpy as np
import time
from pathlib import Path
from detection.yolo_detector import YOLODetector
from tracking.deepsort_tracker import DeepSORT
from counting.counter import ObjectCounter
from utils.logger import get_logger
from utils.performance import PerformanceMonitor

logger = get_logger(__name__)

class RealtimeCounter:
    """Real-time object counting system"""
    
    def __init__(self, 
                 model_path='models/yolov8_custom.pt',
                 counting_line=None,
                 conf_threshold=0.5,
                 save_output=False,
                 output_path='outputs/realtime_output.mp4'):
        """
        Initialize real-time counter
        
        Args:
            model_path: Path to trained YOLO model
            counting_line: ((x1, y1), (x2, y2)) or None
            conf_threshold: Detection confidence threshold
            save_output: Whether to save annotated video
            output_path: Path to save output video
        """
        
        self.detector = YOLODetector(model_path, conf_threshold)
        self.tracker = DeepSORT(max_age=30, n_init=3)
        self.counter = ObjectCounter(counting_line=counting_line)
        
        self.save_output = save_output
        self.output_path = output_path
        self.video_writer = None
        
        self.perf_monitor = PerformanceMonitor()
        self.frame_count = 0
    
    def run(self, source=0, display=True, max_frames=None):
        """
        Run real-time counting on camera or video
        
        Args:
            source: Camera index (0) or video file path
            display: Whether to display output
            max_frames: Max frames to process (None = infinite)
        """
        
        # Open video source
        cap = cv2.VideoCapture(source)
        
        if not cap.isOpened():
            logger.error(f"Failed to open video source: {source}")
            return
        
        # Get video properties
        fps = cap.get(cv2.CAP_PROP_FPS)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        logger.info(f"Video source opened: {width}x{height} @ {fps} FPS")
        
        # Initialize video writer if saving
        if self.save_output:
            self.video_writer = cv2.VideoWriter(
                self.output_path,
                cv2.VideoWriter_fourcc(*'mp4v'),
                fps,
                (width, height)
            )
        
        try:
            while True:
                ret, frame = cap.read()
                
                if not ret:
                    logger.info("End of video")
                    break
                
                self.frame_count += 1
                
                if max_frames and self.frame_count > max_frames:
                    break
                
                # Process frame
                annotated_frame, stats = self.process_frame(frame)
                
                # Display
                if display:
                    cv2.imshow('Object Counter', annotated_frame)
                    if cv2.waitKey(1) & 0xFF == ord('q'):
                        logger.info("User quit")
                        break
                
                # Save
                if self.video_writer:
                    self.video_writer.write(annotated_frame)
                
                # Logging
                if self.frame_count % 30 == 0:
                    logger.info(f"Frame {self.frame_count} | Count: {stats['total']} | FPS: {self.perf_monitor.avg_fps:.1f}")
        
        finally:
            cap.release()
            if self.video_writer:
                self.video_writer.release()
            cv2.destroyAllWindows()
            
            logger.info(f"Processing complete. Total count: {self.counter.total_count}")
    
    def process_frame(self, frame):
        """
        Process single frame
        
        Args:
            frame: Input frame (BGR)
        
        Returns:
            annotated_frame: Frame with annotations
            stats: Counter statistics
        """
        
        self.perf_monitor.start()
        
        # Detect objects
        detections = self.detector.detect(frame)
        
        # Track objects
        tracks = self.tracker.update(detections)
        
        # Count objects
        self.counter.update(tracks)
        
        # Annotate frame
        annotated_frame = self._annotate_frame(frame, tracks, detections)
        
        # Get stats
        stats = self.counter.get_stats()
        
        self.perf_monitor.end()
        
        return annotated_frame, stats
    
    def _annotate_frame(self, frame, tracks, detections):
        """Draw annotations on frame"""
        
        annotated = frame.copy()
        h, w = frame.shape[:2]
        
        # Draw counting line
        if self.counter.counting_line:
            p1, p2 = self.counter.counting_line
            cv2.line(annotated, tuple(map(int, p1)), tuple(map(int, p2)), (0, 255, 0), 2)
        
        # Draw detections (light red)
        for det in detections:
            x1, y1, x2, y2, conf, class_id = det[:6]
            x1, y1, x2, y2 = map(int, [x1, y1, x2, y2])
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 0, 255), 1)
        
        # Draw tracks (blue)
        for track in tracks:
            x1, y1, x2, y2 = map(int, track['bbox'])
            cx, cy = map(int, track['centroid'])
            track_id = track['track_id']
            
            # Bounding box
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (255, 0, 0), 2)
            
            # Track ID
            cv2.putText(annotated, f'ID: {track_id}', (x1, y1 - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 0), 2)
            
            # Centroid
            cv2.circle(annotated, (cx, cy), 3, (0, 255, 0), -1)
        
        # Draw statistics
        stats = self.counter.get_stats()
        y_offset = 30
        
        cv2.putText(annotated, f"Total Count: {stats['total']}",
                   (10, y_offset), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        
        cv2.putText(annotated, f"↑: {stats['up']} ↓: {stats['down']}", 
                   (10, y_offset + 30), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 1)
        
        cv2.putText(annotated, f"FPS: {self.perf_monitor.avg_fps:.1f}",
                   (w - 150, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        
        return annotated


if __name__ == '__main__':
    # Create counter
    counter = RealtimeCounter(
        model_path='models/yolov8_custom.pt',
        counting_line=((100, 200), (500, 200)),  # Horizontal line at y=200
        save_output=True
    )
    
    # Run on webcam
    counter.run(source=0, display=True)
```

---

## 10. NON-REAL-TIME OBJECT COUNTING

### Batch Processing Script

```python
# offline/offline_counter.py

import cv2
import numpy as np
from pathlib import Path
from detection.yolo_detector import YOLODetector
from tracking.deepsort_tracker import DeepSORT
from counting.counter import ObjectCounter
from utils.logger import get_logger
import json

logger = get_logger(__name__)

class OfflineCounter:
    """Batch processing for images and videos"""
    
    def __init__(self,
                 model_path='models/yolov8_custom.pt',
                 counting_line=None,
                 conf_threshold=0.5):
        
        self.detector = YOLODetector(model_path, conf_threshold)
        self.tracker = DeepSORT(max_age=30, n_init=3)
        self.counter = ObjectCounter(counting_line=counting_line)
    
    def process_image(self, image_path):
        """Process single image"""
        
        logger.info(f"Processing image: {image_path}")
        
        frame = cv2.imread(str(image_path))
        if frame is None:
            logger.error(f"Failed to load image: {image_path}")
            return None
        
        # Detect
        detections = self.detector.detect(frame)
        
        # Track (single frame, so just convert to tracks)
        tracks = self._detections_to_tracks(detections)
        
        # Annotate
        annotated = self._annotate(frame, tracks, detections)
        
        # Save
        output_path = Path(image_path).parent / f"{Path(image_path).stem}_annotated.jpg"
        cv2.imwrite(str(output_path), annotated)
        logger.info(f"Saved: {output_path}")
        
        return {
            'image': image_path,
            'detections': len(detections),
            'output': str(output_path)
        }
    
    def process_video(self, video_path, output_path=None, skip_frames=1):
        """Process video file"""
        
        logger.info(f"Processing video: {video_path}")
        
        cap = cv2.VideoCapture(str(video_path))
        
        if not cap.isOpened():
            logger.error(f"Failed to open video: {video_path}")
            return None
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        logger.info(f"Video: {width}x{height}, {fps} FPS, {total_frames} frames")
        
        # Initialize video writer
        if output_path is None:
            output_path = Path(video_path).parent / f"{Path(video_path).stem}_counted.mp4"
        
        writer = cv2.VideoWriter(
            str(output_path),
            cv2.VideoWriter_fourcc(*'mp4v'),
            fps,
            (width, height)
        )
        
        frame_idx = 0
        processed_frames = 0
        
        try:
            while True:
                ret, frame = cap.read()
                
                if not ret:
                    break
                
                if frame_idx % skip_frames != 0:
                    frame_idx += 1
                    continue
                
                # Detect
                detections = self.detector.detect(frame)
                
                # Track
                tracks = self.tracker.update(detections)
                
                # Count
                self.counter.update(tracks)
                
                # Annotate
                annotated = self._annotate(frame, tracks, detections, self.counter)
                
                # Write
                writer.write(annotated)
                
                processed_frames += 1
                
                if processed_frames % 50 == 0:
                    logger.info(f"Processed {processed_frames} frames")
                
                frame_idx += 1
        
        finally:
            cap.release()
            writer.release()
        
        logger.info(f"Video processed. Total count: {self.counter.total_count}")
        logger.info(f"Output saved: {output_path}")
        
        return {
            'video': video_path,
            'output': str(output_path),
            'total_count': self.counter.total_count,
            'stats': self.counter.get_stats(),
            'frames_processed': processed_frames
        }
    
    def process_folder(self, folder_path, output_folder=None):
        """Process all images in folder"""
        
        if output_folder is None:
            output_folder = Path(folder_path) / 'outputs'
        
        output_folder = Path(output_folder)
        output_folder.mkdir(exist_ok=True)
        
        results = []
        
        for image_path in Path(folder_path).glob('*.jpg'):
            result = self.process_image(image_path)
            if result:
                results.append(result)
        
        # Save summary
        summary_path = output_folder / 'summary.json'
        with open(summary_path, 'w') as f:
            json.dump(results, f, indent=2)
        
        logger.info(f"Folder processed. Summary saved: {summary_path}")
        
        return results
    
    def _detections_to_tracks(self, detections):
        """Convert detections to tracks format"""
        tracks = []
        for i, det in enumerate(detections):
            x1, y1, x2, y2, conf, class_id = det[:6]
            cx = (x1 + x2) / 2
            cy = (y1 + y2) / 2
            
            tracks.append({
                'track_id': i,
                'bbox': [x1, y1, x2, y2],
                'centroid': [cx, cy],
                'confidence': conf,
                'class_id': int(class_id)
            })
        
        return tracks
    
    def _annotate(self, frame, tracks, detections, counter=None):
        """Annotate frame"""
        annotated = frame.copy()
        
        for track in tracks:
            x1, y1, x2, y2 = map(int, track['bbox'])
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (255, 0, 0), 2)
        
        if counter:
            stats = counter.get_stats()
            cv2.putText(annotated, f"Count: {stats['total']}",
                       (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        
        return annotated


# Usage example
if __name__ == '__main__':
    counter = OfflineCounter(
        model_path='models/yolov8_custom.pt',
        counting_line=((100, 200), (500, 200))
    )
    
    # Process video
    result = counter.process_video('input_videos/video1.mp4')
    print(f"Result: {result}")
```

---

## 11. USER INTERFACE (STREAMLIT DASHBOARD)

### Streamlit Application

```python
# ui/streamlit_app.py

import streamlit as st
import cv2
import numpy as np
from pathlib import Path
from realtime.realtime_counter import RealtimeCounter
from offline.offline_counter import OfflineCounter
import plotly.graph_objects as go
import pandas as pd
from datetime import datetime

# Page config
st.set_page_config(
    page_title="Object Counting Robot",
    page_icon="🤖",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS
st.markdown("""
<style>
.metric-card {
    background-color: #f0f2f6;
    padding: 20px;
    border-radius: 10px;
    border-left: 4px solid #1f77b4;
}
</style>
""", unsafe_allow_html=True)

# Sidebar
with st.sidebar:
    st.title("🤖 Object Counting Robot")
    mode = st.radio(
        "Select Mode",
        ["📷 Real-Time Counting", "📹 Upload Video", "🖼️ Upload Image", "📊 Analytics"]
    )
    
    # Model settings
    st.subheader("Settings")
    conf_threshold = st.slider("Confidence Threshold", 0.1, 1.0, 0.5, 0.05)
    max_age = st.slider("Track Max Age (frames)", 10, 100, 30, 10)

# Main content
if mode == "📷 Real-Time Counting":
    st.title("Real-Time Object Counting")
    
    col1, col2 = st.columns([3, 1])
    
    with col1:
        st.write("Live Camera Feed")
        camera_input = st.camera_input("Take a picture")
        
        if camera_input is not None:
            image = cv2.imdecode(
                np.frombuffer(camera_input.getbuffer(), np.uint8),
                cv2.IMREAD_COLOR
            )
            
            st.image(image, channels="BGR", use_column_width=True)
    
    with col2:
        st.metric("Total Count", "0")
        st.metric("Upward", "0")
        st.metric("Downward", "0")


elif mode == "📹 Upload Video":
    st.title("Upload Video for Processing")
    
    uploaded_file = st.file_uploader("Upload video", type=['mp4', 'avi', 'mov', 'mkv'])
    
    if uploaded_file is not None:
        # Save temporary file
        with open("temp_video.mp4", "wb") as f:
            f.write(uploaded_file.getbuffer())
        
        progress_bar = st.progress(0)
        status_text = st.empty()
        
        # Process video
        counter = OfflineCounter(
            model_path='models/yolov8_custom.pt',
            conf_threshold=conf_threshold
        )
        
        status_text.text("Processing video...")
        result = counter.process_video("temp_video.mp4", output_path="output.mp4")
        progress_bar.progress(100)
        
        if result:
            st.success("✅ Video processing complete!")
            
            col1, col2, col3, col4 = st.columns(4)
            
            with col1:
                st.metric("Total Count", result['total_count'])
            
            with col2:
                st.metric("Upward", result['stats'].get('up', 0))
            
            with col3:
                st.metric("Downward", result['stats'].get('down', 0))
            
            with col4:
                st.metric("Frames Processed", result['frames_processed'])
            
            # Download button
            st.download_button(
                label="Download Processed Video",
                data=open("output.mp4", "rb").read(),
                file_name="output.mp4",
                mime="video/mp4"
            )


elif mode == "🖼️ Upload Image":
    st.title("Upload Image for Object Detection")
    
    uploaded_file = st.file_uploader("Upload image", type=['jpg', 'jpeg', 'png'])
    
    if uploaded_file is not None:
        image = cv2.imdecode(
            np.frombuffer(uploaded_file.getbuffer(), np.uint8),
            cv2.IMREAD_COLOR
        )
        
        col1, col2 = st.columns(2)
        
        with col1:
            st.write("Original Image")
            st.image(image, channels="BGR", use_column_width=True)
        
        with col2:
            st.write("Detected Objects")
            # Process image
            counter = OfflineCounter(
                model_path='models/yolov8_custom.pt',
                conf_threshold=conf_threshold
            )
            
            # Simple annotation
            detections = counter.detector.detect(image)
            annotated = image.copy()
            
            for det in detections:
                x1, y1, x2, y2, conf = map(int, det[:5])
                cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
                cv2.putText(annotated, f"{conf:.2f}", (x1, y1 - 5),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
            
            st.image(annotated, channels="BGR", use_column_width=True)
            st.metric("Objects Detected", len(detections))


elif mode == "📊 Analytics":
    st.title("Analytics Dashboard")
    
    col1, col2, col3, col4 = st.columns(4)
    
    with col1:
        st.metric("Today's Count", "1,234")
    with col2:
        st.metric("Accuracy", "96.5%")
    with col3:
        st.metric("Avg FPS", "28.3")
    with col4:
        st.metric("Uptime", "12h 34m")
    
    # Sample chart
    dates = pd.date_range('2024-01-01', periods=30)
    counts = np.random.randint(100, 500, 30)
    
    fig = go.Figure(data=go.Scatter(
        x=dates,
        y=counts,
        mode='lines+markers'
    ))
    fig.update_layout(
        title="Daily Count Trends",
        xaxis_title="Date",
        yaxis_title="Count",
        hovermode='x unified'
    )
    st.plotly_chart(fig, use_container_width=True)

# Footer
st.markdown("---")
st.markdown("Object Counting Robot | Built with Python, YOLOv8, and Streamlit")
```

---

## 12. ROBOT INTEGRATION

### ROS Integration (Optional)

```python
# robot_control/ros_interface.py

try:
    import rospy
    from sensor_msgs.msg import Image
    from std_msgs.msg import Int32
    from cv_bridge import CvBridge
    ROS_AVAILABLE = True
except ImportError:
    ROS_AVAILABLE = False

class ROSInterface:
    """Integrate with Robot Operating System"""
    
    def __init__(self, node_name='object_counter'):
        if not ROS_AVAILABLE:
            raise ImportError("ROS not installed")
        
        self.bridge = CvBridge()
        rospy.init_node(node_name)
        
        # Publishers
        self.count_pub = rospy.Publisher('/object_counter/count', Int32, queue_size=10)
        self.annotated_pub = rospy.Publisher('/object_counter/annotated', Image, queue_size=10)
        
        # Subscribers
        rospy.Subscriber('/camera/image_raw', Image, self.image_callback)
        
        self.latest_frame = None
        self.counter = None
    
    def image_callback(self, msg):
        """Callback for incoming images"""
        self.latest_frame = self.bridge.imgmsg_to_cv2(msg, "bgr8")
    
    def publish_count(self, count):
        """Publish count to ROS topic"""
        self.count_pub.publish(Int32(data=count))
    
    def publish_annotated(self, annotated_frame):
        """Publish annotated frame"""
        msg = self.bridge.cv2_to_imgmsg(annotated_frame, "bgr8")
        self.annotated_pub.publish(msg)
    
    def spin(self):
        """ROS spin loop"""
        rospy.spin()
```

### Serial Communication (Arduino/Raspberry Pi)

```python
# robot_control/serial_interface.py

import serial
import json
import time

class SerialInterface:
    """Communicate with robot via serial"""
    
    def __init__(self, port='/dev/ttyUSB0', baudrate=115200):
        """
        Args:
            port: Serial port (e.g., 'COM3' on Windows, '/dev/ttyUSB0' on Linux)
            baudrate: Baud rate (typically 115200)
        """
        self.serial = serial.Serial(port, baudrate, timeout=1)
        time.sleep(2)  # Wait for connection
    
    def send_count(self, count, direction='none'):
        """Send count to robot"""
        data = {
            'type': 'count',
            'value': count,
            'direction': direction,
            'timestamp': time.time()
        }
        self.send_json(data)
    
    def send_command(self, command, params=None):
        """Send command to robot"""
        data = {
            'type': 'command',
            'command': command,
            'params': params or {}
        }
        self.send_json(data)
    
    def send_json(self, data):
        """Send JSON data"""
        json_str = json.dumps(data) + '\n'
        self.serial.write(json_str.encode())
    
    def receive(self):
        """Receive data from robot"""
        if self.serial.in_waiting:
            line = self.serial.readline().decode().strip()
            try:
                return json.loads(line)
            except json.JSONDecodeError:
                return None
        return None
    
    def close(self):
        """Close serial connection"""
        self.serial.close()


# Example Arduino code (C++) to receive counts:
"""
#include <ArduinoJson.h>

void setup() {
  Serial.begin(115200);
}

void loop() {
  if (Serial.available()) {
    String jsonStr = Serial.readStringUntil('\\n');
    
    StaticJsonDocument<200> doc;
    deserializeJson(doc, jsonStr);
    
    if (doc["type"] == "count") {
      int count = doc["value"];
      String direction = doc["direction"];
      
      // Do something with count
      // E.g., control motor, LED, etc.
      digitalWrite(LED_PIN, HIGH);
      delay(100);
      digitalWrite(LED_PIN, LOW);
    }
  }
}
"""
```

### MQTT Publishing (Cloud Integration)

```python
# robot_control/mqtt_publisher.py

import paho.mqtt.client as mqtt
import json
import time

class MQTTPublisher:
    """Publish counts to MQTT broker"""
    
    def __init__(self, broker='localhost', port=1883, username=None, password=None):
        """
        Args:
            broker: MQTT broker address
            port: MQTT broker port
            username: MQTT username (optional)
            password: MQTT password (optional)
        """
        self.client = mqtt.Client()
        
        if username and password:
            self.client.username_pw_set(username, password)
        
        self.client.on_connect = self.on_connect
        self.client.on_disconnect = self.on_disconnect
        
        self.client.connect(broker, port, 60)
        self.client.loop_start()
    
    def on_connect(self, client, userdata, flags, rc):
        if rc == 0:
            print("Connected to MQTT broker")
        else:
            print(f"Failed to connect, rc={rc}")
    
    def on_disconnect(self, client, userdata, rc):
        if rc != 0:
            print(f"Unexpected disconnection, rc={rc}")
    
    def publish_count(self, count, stats=None, topic='counter/count'):
        """Publish count data"""
        
        payload = {
            'count': count,
            'timestamp': time.time(),
            'stats': stats or {}
        }
        
        self.client.publish(topic, json.dumps(payload), qos=1)
    
    def publish_frame_info(self, frame_count, fps, topic='counter/status'):
        """Publish frame processing info"""
        
        payload = {
            'frame_count': frame_count,
            'fps': fps,
            'timestamp': time.time()
        }
        
        self.client.publish(topic, json.dumps(payload), qos=1)
    
    def close(self):
        """Disconnect from broker"""
        self.client.loop_stop()
        self.client.disconnect()
```

---

## 13. PERFORMANCE OPTIMIZATION

### Strategies to Improve FPS and Accuracy

#### 1. **Model Selection**

```python
# Compare model sizes for speed/accuracy tradeoff
model_configs = {
    'yolov8n': {'params': '3.2M', 'mAP50': 0.65, 'speed_ms': 1.0},
    'yolov8s': {'params': '11.2M', 'mAP50': 0.73, 'speed_ms': 1.6},
    'yolov8m': {'params': '25.9M', 'mAP50': 0.80, 'speed_ms': 2.8},
    'yolov8l': {'params': '43.7M', 'mAP50': 0.84, 'speed_ms': 3.5},
    'yolov8x': {'params': '68.2M', 'mAP50': 0.86, 'speed_ms': 4.3}
}

# For real-time: use nano (n) or small (s)
# For accuracy: use medium (m) or large (l)
```

#### 2. **Input Resizing**

```python
# Smaller input = faster inference
# Trade-off: Loss of small object detection

# Process at different resolutions
import cv2

def adaptive_resize(frame, max_size=640):
    """Resize frame for faster processing"""
    h, w = frame.shape[:2]
    scale = min(max_size / w, max_size / h)
    new_w = int(w * scale)
    new_h = int(h * scale)
    return cv2.resize(frame, (new_w, new_h))
```

#### 3. **Frame Skipping**

```python
# Skip frames during non-critical periods
frame_skip = 2  # Process every 2nd frame

if frame_count % frame_skip == 0:
    # Full detection
    detections = detector.detect(frame)
else:
    # Just track on frame
    detections = tracker.predict()
```

#### 4. **GPU Acceleration**

```python
# Ensure CUDA is enabled
import torch

print(f"CUDA Available: {torch.cuda.is_available()}")
print(f"GPU: {torch.cuda.get_device_name(0)}")

# Use GPU device
device = 'cuda:0' if torch.cuda.is_available() else 'cpu'
model = YOLO('yolov8s.pt').to(device)
```

#### 5. **Model Quantization**

```python
# Export to int8 quantized format for faster inference
from ultralytics import YOLO

model = YOLO('yolov8s.pt')
# Export as TensorRT with int8
model.export(format='engine', imgsz=640, device=0, int8=True)
```

#### 6. **Batch Processing**

```python
# Process multiple frames in batch
import torch

frames = [frame1, frame2, frame3, frame4]  # Batch of 4 frames
batch = torch.stack([preprocess(f) for f in frames])

# Single forward pass
detections_batch = model(batch)
```

#### 7. **Parallel Processing**

```python
from concurrent.futures import ThreadPoolExecutor

def parallel_detection(frames, num_workers=4):
    """Process frames in parallel"""
    with ThreadPoolExecutor(max_workers=num_workers) as executor:
        results = list(executor.map(detector.detect, frames))
    return results
```

---

## 14. TESTING & EVALUATION

### Evaluation Metrics

```python
# metrics.py - Evaluation functions

import numpy as np
from sklearn.metrics import precision_score, recall_score, f1_score

class CountingEvaluator:
    """Evaluate counting system accuracy"""
    
    def __init__(self):
        self.predictions = []
        self.ground_truth = []
    
    def evaluate(self, predicted_count, true_count):
        """
        Calculate accuracy metrics
        
        Args:
            predicted_count: Predicted object count
            true_count: Ground truth count
        """
        
        error = abs(predicted_count - true_count)
        relative_error = error / max(true_count, 1)
        
        return {
            'predicted': predicted_count,
            'true': true_count,
            'absolute_error': error,
            'relative_error': relative_error,
            'accuracy': 1 - relative_error
        }
    
    def evaluate_detection(self, pred_boxes, true_boxes, iou_threshold=0.5):
        """
        Evaluate detection performance
        
        Args:
            pred_boxes: Predicted bounding boxes
            true_boxes: Ground truth boxes
            iou_threshold: IoU threshold for match
        """
        
        tp = 0  # True positives
        fp = 0  # False positives
        fn = 0  # False negatives
        
        # For each prediction
        matched = set()
        for pred in pred_boxes:
            max_iou = 0
            best_true = -1
            
            # Find best matching ground truth
            for i, true in enumerate(true_boxes):
                if i in matched:
                    continue
                iou = self._iou(pred, true)
                if iou > max_iou:
                    max_iou = iou
                    best_true = i
            
            if max_iou > iou_threshold and best_true >= 0:
                tp += 1
                matched.add(best_true)
            else:
                fp += 1
        
        fn = len(true_boxes) - len(matched)
        
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        
        return {
            'precision': precision,
            'recall': recall,
            'f1': f1,
            'tp': tp,
            'fp': fp,
            'fn': fn
        }
    
    @staticmethod
    def _iou(box1, box2):
        """Calculate IoU"""
        x1_min, y1_min, x1_max, y1_max = box1
        x2_min, y2_min, x2_max, y2_max = box2
        
        inter_xmin = max(x1_min, x2_min)
        inter_ymin = max(y1_min, y2_min)
        inter_xmax = min(x1_max, x2_max)
        inter_ymax = min(y1_max, y2_max)
        
        inter_w = max(0, inter_xmax - inter_xmin)
        inter_h = max(0, inter_ymax - inter_ymin)
        inter_area = inter_w * inter_h
        
        box1_area = (x1_max - x1_min) * (y1_max - y1_min)
        box2_area = (x2_max - x2_min) * (y2_max - y2_min)
        union_area = box1_area + box2_area - inter_area
        
        return inter_area / (union_area + 1e-6)


# Unit Tests
import unittest

class TestCountingSystem(unittest.TestCase):
    
    def setUp(self):
        self.detector = YOLODetector('models/yolov8_custom.pt')
        self.tracker = DeepSORT()
        self.counter = ObjectCounter()
    
    def test_detection(self):
        """Test object detection"""
        # Load test image
        import cv2
        test_image = cv2.imread('tests/fixtures/test_image.jpg')
        
        detections = self.detector.detect(test_image)
        self.assertGreater(len(detections), 0, "Should detect objects")
    
    def test_tracking(self):
        """Test object tracking"""
        detections1 = np.array([[100, 100, 200, 200, 0.9, 0]])
        detections2 = np.array([[105, 105, 205, 205, 0.9, 0]])
        
        tracks1 = self.tracker.update(detections1)
        tracks2 = self.tracker.update(detections2)
        
        self.assertEqual(tracks1[0]['track_id'], tracks2[0]['track_id'])
    
    def test_counting(self):
        """Test counting logic"""
        tracks = [
            {'track_id': 1, 'centroid': [100, 100], 'class_id': 0},
            {'track_id': 2, 'centroid': [150, 100], 'class_id': 0}
        ]
        
        self.counter.update(tracks)
        self.assertEqual(self.counter.total_count, 2)

if __name__ == '__main__':
    unittest.main()
```

---

## 15. DEPLOYMENT GUIDE

### Local Machine Deployment

```bash
# 1. Clone repository
git clone https://github.com/yourusername/object-counting-robot.git
cd object-counting-robot

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Download models
python scripts/download_models.py

# 5. Run Streamlit UI
streamlit run ui/streamlit_app.py

# 6. Or run command-line
python realtime/realtime_counter.py --source 0
```

### Docker Deployment

```dockerfile
# Dockerfile
FROM nvidia/cuda:11.8.0-runtime-ubuntu22.04

WORKDIR /app

# Install Python and dependencies
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3-pip \
    libsm6 \
    libxext6 \
    libxrender-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy project
COPY . /app/

# Install Python dependencies
RUN pip install -r requirements.txt

# Expose Streamlit port
EXPOSE 8501

# Run Streamlit
CMD ["streamlit", "run", "ui/streamlit_app.py", "--server.port=8501", "--server.address=0.0.0.0"]
```

```bash
# Build and run Docker
docker build -t object-counter .
docker run --gpus all -p 8501:8501 object-counter
```

### Jetson Nano Deployment

```bash
# 1. Setup Jetson Nano
# Install JetPack and update system

# 2. Install dependencies (Jetson-optimized)
sudo apt-get install -y python3-dev libssl-dev libffi-dev
pip3 install --upgrade pip
pip3 install numpy opencv-python

# 3. Install PyTorch for Jetson
pip3 install torch torchvision torchaudio

# 4. Install ultralytics with Jetson support
pip3 install ultralytics

# 5. Run on Jetson
python3 realtime/realtime_counter.py --source /dev/video0
```

### Raspberry Pi Deployment

```bash
# Raspberry Pi has limited resources
# Use quantized/mobile-optimized models

# 1. Install dependencies
sudo apt-get install -y python3-opencv
pip3 install tflite-runtime  # Lightweight TensorFlow

# 2. Convert YOLO to TensorFlow Lite
python3 scripts/convert_to_tflite.py

# 3. Run lightweight version
python3 offline/offline_counter.py --model models/yolov8_lite.tflite
```

---

## 16. INSTALLATION & RUNNING

### Requirements File

```
# requirements.txt
# Object Counting Robot - Complete Dependencies

# Deep Learning
torch==2.0.1
torchvision==0.15.2
torchaudio==2.0.2

# Object Detection
ultralytics==8.0.182
onnx==1.15.0
onnxruntime-gpu==1.16.3

# Computer Vision
opencv-python==4.8.1.78
opencv-contrib-python==4.8.1.78

# Tracking
scikit-learn==1.3.2
scipy==1.11.4

# Web Framework
streamlit==1.28.1
flask==3.0.0
flask-cors==4.0.0

# Database
sqlalchemy==2.0.23
psycopg2-binary==2.9.9

# Utilities
numpy==1.24.3
pandas==2.1.3
matplotlib==3.8.2
seaborn==0.13.0
plotly==5.17.0

# Logging
python-logging-loki==0.3.2

# Robotics (Optional)
paho-mqtt==1.7.1

# Development
jupyter==1.0.0
pytest==7.4.3
black==23.11.0
flake8==6.1.0

# GPU Support (Optional)
# NVIDIA CUDA 11.8
# cuDNN 8.x
# TensorRT 8.x
```

### Complete Installation Steps

```bash
# ===== STEP 1: Clone Repository =====
git clone https://github.com/yourusername/object-counting-robot.git
cd object-counting-robot

# ===== STEP 2: Create Virtual Environment =====
python -m venv venv

# Activate (Linux/Mac)
source venv/bin/activate

# Activate (Windows)
# venv\Scripts\activate

# ===== STEP 3: Upgrade pip =====
pip install --upgrade pip setuptools wheel

# ===== STEP 4: Install PyTorch =====
# For GPU (CUDA 11.8):
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118

# For CPU-only:
# pip install torch torchvision torchaudio

# ===== STEP 5: Install all requirements =====
pip install -r requirements.txt

# ===== STEP 6: Download pre-trained models =====
python scripts/download_models.py

# ===== STEP 7: Prepare dataset (if training) =====
# Download dataset to data/raw/
# Label with LabelImg or use Roboflow
# Organize into train/val/test splits

# ===== STEP 8: Train model (optional) =====
python scripts/train_yolo.py --data data/dataset.yaml --epochs 100

# ===== STEP 9: Test installation =====
python examples/test_pipeline.py

# ===== STEP 10: Run Streamlit UI =====
streamlit run ui/streamlit_app.py
```

### Quick Start Scripts

```bash
# Real-time counting from webcam
python realtime/realtime_counter.py --source 0

# Process video file
python offline/offline_counter.py --video videos/test.mp4

# Process image folder
python offline/offline_counter.py --images data/test_images/

# Start Streamlit dashboard
streamlit run ui/streamlit_app.py

# Evaluate model
python scripts/evaluate_model.py --model models/yolov8_custom.pt

# Convert model format
python scripts/convert_model.py --format onnx
```

---

## 17. FUTURE IMPROVEMENTS

### Advanced Features

#### 1. **Multi-Camera Fusion**
```python
# Combine counts from multiple cameras
# Account for object tracking across cameras
# Use feature matching for cross-camera association

class MultiCameraCounter:
    def __init__(self, num_cameras=2):
        self.counters = [ObjectCounter() for _ in range(num_cameras)]
        self.global_id = 0
    
    def associate_across_cameras(self, tracks_list):
        """Associate detections across multiple camera views"""
        pass
```

#### 2. **3D Tracking & Counting**
```python
# Use stereo vision or RGB-D cameras
# Maintain 3D bounding boxes and trajectories
# More accurate distance-based counting

from scipy.spatial import distance_3d
```

#### 3. **Behavior Analysis**
```python
# Analyze movement patterns
# Detect abnormal behavior
# Crowd density estimation

class BehaviorAnalyzer:
    def analyze_movement(self, trajectories):
        """Analyze movement patterns"""
        pass
    
    def detect_anomalies(self, trajectories):
        """Detect unusual behavior"""
        pass
```

#### 4. **Warehouse Automation**
```python
# Integrate with inventory management systems
# Real-time stock tracking
# Automated reordering

class InventoryManager:
    def update_inventory(self, count, product_id):
        """Update inventory in system"""
        pass
```

#### 5. **Mobile Robot Navigation**
```python
# Navigation based on object counting
# Autonomous path planning
# Collision avoidance

class MobileRobotController:
    def navigate_to_objects(self, counts):
        """Navigate robot based on object locations"""
        pass
```

#### 6. **Edge AI Deployment**
```python
# TensorRT optimization for real-time on edge
# Model compression (pruning, distillation)
# Deploy on NVIDIA Jetson, Google Coral TPU

def quantize_model(model_path):
    """Quantize model for edge deployment"""
    pass
```

#### 7. **Federated Learning**
```python
# Train on distributed edge devices
# Privacy-preserving learning
# Collaborative model improvement

class FederatedClient:
    def upload_model_updates(self):
        """Send model updates to central server"""
        pass
```

#### 8. **Explainable AI (XAI)**
```python
# Visualization of detection reasoning
# Attention maps
# Feature importance

class XAIExplainer:
    def explain_detection(self, detection):
        """Explain why object was detected"""
        pass
```

#### 9. **Transfer Learning & Domain Adaptation**
```python
# Fine-tune on domain-specific data
# Handle domain shift
# Continuous learning

class DomainAdaptiveTrainer:
    def fine_tune_on_new_domain(self, domain_data):
        """Adapt model to new environment"""
        pass
```

#### 10. **Advanced Metrics & Analytics**
```python
# Real-time dashboards with analytics
# Predictive counting
# Anomaly detection

import plotly.dashboard as pd_dashboard

class AdvancedAnalytics:
    def predict_traffic(self, historical_counts):
        """Predict future object counts"""
        pass
```

---

## CONCLUSION

This Object Counting Robot system provides a complete, production-ready solution for real-time and batch object counting with the following key advantages:

✅ **Modular Design**: Easy to extend and integrate  
✅ **High Accuracy**: >95% with proper training  
✅ **Real-Time Performance**: 30+ FPS on standard hardware  
✅ **Scalable**: From edge devices to cloud servers  
✅ **Well-Documented**: Complete code with comments  
✅ **Tested**: Unit tests and evaluation metrics  
✅ **Production-Ready**: Error handling, logging, monitoring  

### Key Takeaways

1. **Detection + Tracking = Accurate Counting**
2. **Dataset Quality Determines Accuracy**
3. **Optimization is Essential for Real-Time**
4. **Monitoring and Logging Enable Production Use**
5. **Modular Code Allows Easy Integration**

---

**Happy Counting! 🤖📊**
