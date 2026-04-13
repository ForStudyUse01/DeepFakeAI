# INSTALLATION.md
# Object Counting Robot - Installation Guide

## System Requirements

### Minimum (CPU-only)
- **OS**: Windows 10+, macOS 10.15+, Linux (Ubuntu 20.04+)
- **CPU**: Intel i5 or equivalent (6+ cores recommended)
- **RAM**: 8GB minimum (16GB recommended)
- **Storage**: 10GB free space
- **Python**: 3.9+

### Recommended (GPU-accelerated)
- **GPU**: NVIDIA RTX 3060 or better (6GB VRAM minimum)
- **CUDA**: 11.8
- **cuDNN**: 8.x
- **RAM**: 16GB+

### Edge Deployment
- **Jetson Nano**: 4GB RAM, 128-core Maxwell GPU
- **Raspberry Pi 5**: 8GB RAM (optimization required)
- **Jetson AGX Orin**: Production-grade edge AI

---

## Step-by-Step Installation

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/object-counting-robot.git
cd object-counting-robot
```

### 2. Create Virtual Environment

#### On Linux/macOS:
```bash
python3 -m venv venv
source venv/bin/activate
```

#### On Windows:
```bash
python -m venv venv
venv\Scripts\activate
```

### 3. Upgrade pip

```bash
pip install --upgrade pip setuptools wheel
```

### 4. Install PyTorch

#### For GPU (CUDA 11.8):
```bash
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

#### For CPU-only:
```bash
pip install torch torchvision torchaudio
```

#### For Jetson Nano:
```bash
sudo apt-get install python3-pip
pip3 install torch torchvision torchaudio
```

### 5. Install All Dependencies

```bash
pip install -r requirements.txt
```

### 6. Verify Installation

```bash
python -c "import torch; print(f'PyTorch: {torch.__version__}')"
python -c "import cv2; print(f'OpenCV: {cv2.__version__}')"
python -c "from ultralytics import YOLO; print('YOLOv8: OK')"
```

### 7. Download Pre-trained Models

```bash
# Download YOLOv8 models (will auto-download on first use)
# Or manually download:

mkdir -p models

# YOLOv8 Nano (fastest)
wget https://github.com/ultralytics/assets/releases/download/v0.0.0/yolov8n.pt -O models/yolov8n.pt

# YOLOv8 Small
wget https://github.com/ultralytics/assets/releases/download/v0.0.0/yolov8s.pt -O models/yolov8s.pt

# YOLOv8 Medium
wget https://github.com/ultralytics/assets/releases/download/v0.0.0/yolov8m.pt -O models/yolov8m.pt
```

### 8. Create Required Directories

```bash
mkdir -p data/raw/{train,val,test}
mkdir -p data/labels/{train,val,test}
mkdir -p models
mkdir -p outputs/{videos,reports}
mkdir -p logs
```

---

## Running the Application

### Option 1: Real-Time Counter (Webcam)

```bash
python realtime_counter.py --source 0 --model models/yolov8s.pt
```

**Arguments:**
- `--source`: Camera index (0) or video file path
- `--model`: Path to YOLO model
- `--conf`: Confidence threshold (default 0.5)
- `--save`: Save output video
- `--line`: Counting line coordinates (x1 y1 x2 y2)

### Option 2: Process Video File

```bash
python offline_counter.py video --input videos/test.mp4 --output output.mp4
```

### Option 3: Process Images

```bash
python offline_counter.py image --input image.jpg --output outputs/
```

### Option 4: Process Folder

```bash
python offline_counter.py folder --input data/images/ --output outputs/
```

### Option 5: Streamlit Dashboard

```bash
streamlit run streamlit_app.py
```

Opens web dashboard at: http://localhost:8501

---

## Training Custom Model

### 1. Prepare Dataset

```bash
# Organize your dataset:
data/
├── train/
│   ├── images/
│   └── labels/  (YOLO format .txt files)
├── val/
│   ├── images/
│   └── labels/
└── test/
    ├── images/
    └── labels/
```

### 2. Create dataset.yaml

```yaml
path: /path/to/dataset
train: train/images
val: val/images
test: test/images

nc: 1  # Number of classes
names:
  0: 'object'  # Class names
```

### 3. Train Model

```bash
python scripts/train_yolo.py --data data/dataset.yaml --epochs 100 --batch 16
```

---

## Troubleshooting

### Issue: CUDA not available
```bash
# Check CUDA installation
python -c "import torch; print(torch.cuda.is_available())"

# Install CUDA 11.8 from NVIDIA website
# Or use CPU-only version:
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
```

### Issue: Out of memory
```bash
# Reduce model size
python realtime_counter.py --model models/yolov8n.pt  # Use nano model

# Or reduce input resolution
# Edit realtime_counter.py and change img_size to 480 or 320
```

### Issue: Camera not detected
```bash
# Check camera access (Linux)
ls -l /dev/video*

# Allow camera permissions (Linux)
sudo usermod -a -G video $USER

# Check camera with OpenCV
python -c "import cv2; cap = cv2.VideoCapture(0); print(cap.isOpened())"
```

### Issue: Slow FPS
```bash
# Use smaller model
python realtime_counter.py --model models/yolov8n.pt

# Use GPU
# Ensure PyTorch is built with CUDA support

# Skip frames
# Edit realtime_counter.py to process every Nth frame
```

---

## Docker Deployment

### Build Docker Image

```bash
docker build -t object-counter:latest .
```

### Run Docker Container

```bash
# With GPU
docker run --gpus all -p 8501:8501 -v $(pwd)/outputs:/app/outputs object-counter:latest

# CPU-only
docker run -p 8501:8501 -v $(pwd)/outputs:/app/outputs object-counter:latest
```

---

## Jetson Nano Deployment

```bash
# 1. Update system
sudo apt-get update && sudo apt-get upgrade -y

# 2. Install Python dependencies
sudo apt-get install python3-dev libatlas-base-dev libjasper-dev libharfbuzz0b libwebp6

# 3. Install PyTorch (Jetson-optimized)
pip3 install --pre torch torchvision torchaudio -f https://download.pytorch.org/whl/torch_stable.html

# 4. Run application
python3 realtime_counter.py --source 0
```

---

## Next Steps

1. **Customize for Your Use Case**
   - Edit `counting_line` in realtime_counter.py
   - Train on your own dataset

2. **Deploy to Production**
   - Use Docker for containerization
   - Deploy on edge device (Jetson, RPi)
   - Integrate with ROS or other robotics framework

3. **Monitor and Log**
   - Enable logging to track counts
   - Store results in database
   - Create analytics dashboard

---

## Getting Help

- **Documentation**: See README.md
- **Issues**: Check TROUBLESHOOTING.md
- **Examples**: Check examples/ folder
- **API Docs**: See API.md

---

## License

This project is licensed under the MIT License. See LICENSE file for details.
