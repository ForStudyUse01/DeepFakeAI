# 🚀 QUICK REFERENCE GUIDE
## Object Counting Robot - Fast Setup & Usage

---

## ⚡ 5-Minute Setup

```bash
# 1. Clone and navigate
git clone <repo-url>
cd object-counting-robot

# 2. Create environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run application
python realtime_counter.py --source 0
```

---

## 🎯 Common Commands

### Real-Time Counting
```bash
# Webcam with default settings
python realtime_counter.py --source 0

# Webcam with custom line (x1 y1 x2 y2)
python realtime_counter.py --source 0 --line 100 300 640 300

# Save output video
python realtime_counter.py --source 0 --save --output my_output.mp4

# Process video file
python realtime_counter.py --source input_video.mp4
```

### Batch Processing
```bash
# Process single image
python offline_counter.py image --input photo.jpg --output results/

# Process video
python offline_counter.py video --input video.mp4 --output output.mp4

# Process folder of images
python offline_counter.py folder --input images/ --output results/
```

### Web Dashboard
```bash
# Start Streamlit dashboard
streamlit run streamlit_app.py

# Access at: http://localhost:8501
```

---

## 📊 Python Usage Examples

### Quick Detection

```python
from detection_yolo_detector import YOLODetector
import cv2

detector = YOLODetector('models/yolov8s.pt')
frame = cv2.imread('image.jpg')
detections = detector.detect(frame)

print(f"Found {len(detections)} objects")
```

### Real-Time Counter

```python
from realtime_counter import RealtimeCounter

counter = RealtimeCounter(
    model_path='models/yolov8s.pt',
    counting_line=((100, 300), (640, 300))
)

counter.run(source=0)  # 0 = webcam
```

### Offline Processing

```python
from offline_counter import OfflineCounter

counter = OfflineCounter(model_path='models/yolov8s.pt')
result = counter.process_video('input.mp4', 'output.mp4')

print(f"Total count: {result['stats']['total']}")
```

---

## ⚙️ Configuration Tips

### Change Confidence Threshold
```bash
# Default: 0.5
python realtime_counter.py --conf 0.7  # Stricter
python realtime_counter.py --conf 0.3  # Lenient
```

### Change Model Size
```bash
# Faster (fewer detections)
python realtime_counter.py --model models/yolov8n.pt

# Better accuracy (slower)
python realtime_counter.py --model models/yolov8m.pt
```

### Customize Counting Line
```bash
# Horizontal line at y=300
--line 0 300 640 300

# Vertical line at x=320
--line 320 0 320 480

# Diagonal line
--line 0 0 640 480
```

---

## 🐛 Troubleshooting

### Camera Not Found
```bash
# Check available cameras
python -c "import cv2; print(cv2.VideoCapture(0).isOpened())"

# Try different camera index
python realtime_counter.py --source 1  # Second camera
```

### Out of Memory
```bash
# Use smaller model
python realtime_counter.py --model models/yolov8n.pt

# Or reduce batch size in code
```

### GPU Not Used
```bash
# Verify CUDA available
python -c "import torch; print(torch.cuda.is_available())"

# Install PyTorch with CUDA support
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

### Slow Performance
```bash
# Profile the system
python scripts/benchmark.py

# Use GPU acceleration
# Install TensorRT: pip install tensorrt

# Reduce input resolution (edit realtime_counter.py)
```

---

## 📈 Performance Tips

### Speed vs Accuracy
| Priority | Model | Conf | Size |
|----------|-------|------|------|
| Speed | yolov8n | 0.5 | 640 |
| Balanced | yolov8s | 0.5 | 640 |
| Accuracy | yolov8m | 0.6 | 704 |

### Optimize Settings
```python
# Reduce frame skip for speed
skip_frames = 2  # Process every 2nd frame

# Reduce tracking age for memory
tracker = DeepSORT(max_age=15)  # Default: 30

# Increase confidence for accuracy
--conf 0.7
```

---

## 🔧 File Structure

```
object-counting-robot/
├── README.md                   # Project overview
├── INSTALLATION.md             # Setup guide
├── OBJECT_COUNTING_ROBOT_GUIDE.md  # Complete guide
├── requirements.txt            # Dependencies
│
├── detection_yolo_detector.py # Detection module
├── tracking_deepsort.py       # Tracking module
├── counting_counter.py        # Counting logic
├── realtime_counter.py        # Real-time processor
├── offline_counter.py         # Batch processor
├── streamlit_app.py           # Web dashboard
│
├── models/                    # Pre-trained models
│   ├── yolov8n.pt
│   ├── yolov8s.pt
│   └── yolov8m.pt
│
├── data/                      # Dataset
├── outputs/                   # Results
└── examples/                  # Code examples
```

---

## 📱 API Reference (Quick)

### YOLODetector
```python
from detection_yolo_detector import YOLODetector

detector = YOLODetector(model_path, conf_threshold=0.5)
detections = detector.detect(frame)  # Returns Nx6 array
```

### DeepSORT Tracker
```python
from tracking_deepsort import DeepSORT

tracker = DeepSORT(max_age=30, n_init=3)
tracks = tracker.update(detections)  # Returns list of track dicts
```

### ObjectCounter
```python
from counting_counter import ObjectCounter

counter = ObjectCounter(counting_line=((x1, y1), (x2, y2)))
counter.update(tracks)
stats = counter.get_stats()  # Returns dict with counts
```

---

## 🎓 Learning Resources

- **YOLOv8 Docs**: https://docs.ultralytics.com
- **DeepSORT**: https://github.com/nwojke/deep_sort
- **PyTorch**: https://pytorch.org/tutorials
- **OpenCV**: https://docs.opencv.org

---

## 🆘 Need Help?

1. Check TROUBLESHOOTING.md
2. Review OBJECT_COUNTING_ROBOT_GUIDE.md for detailed info
3. Check Python scripts for inline documentation
4. Run with verbose logging: `--verbose`

---

## 💾 Common File Formats

### Input
- **Video**: MP4, AVI, MOV, MKV
- **Image**: JPG, PNG, BMP, TIFF
- **Camera**: Index (0, 1, 2...) or IP URL

### Output
- **Video**: MP4 (H.264)
- **Statistics**: JSON, CSV
- **Annotations**: Image overlay
- **Reports**: PDF, HTML

---

## 🚀 Next Steps

1. **Read** OBJECT_COUNTING_ROBOT_GUIDE.md for full details
2. **Run** example: `python realtime_counter.py --source 0`
3. **Customize** counting_line for your use case
4. **Train** custom model on your dataset
5. **Deploy** on edge device (Jetson, RPi, etc.)

---

**Happy Counting! 🤖📊**

For detailed help, see OBJECT_COUNTING_ROBOT_GUIDE.md
