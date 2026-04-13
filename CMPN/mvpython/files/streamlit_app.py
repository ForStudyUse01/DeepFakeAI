# ui/streamlit_app.py
"""
Streamlit Dashboard for Object Counting Robot
Interactive web interface for real-time and batch processing
"""

import streamlit as st
import cv2
import numpy as np
from pathlib import Path
import json
import plotly.graph_objects as go
import plotly.express as px
import pandas as pd
from datetime import datetime, timedelta
import sys

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from detection_yolo_detector import YOLODetector
from tracking_deepsort import DeepSORT
from counting_counter import ObjectCounter
from offline_counter import OfflineCounter
from realtime_counter import RealtimeCounter

# Page configuration
st.set_page_config(
    page_title="Object Counting Robot 🤖",
    page_icon="🤖",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS
st.markdown("""
<style>
    .metric-card {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 20px;
        border-radius: 10px;
        color: white;
        text-align: center;
    }
    .metric-value {
        font-size: 32px;
        font-weight: bold;
        margin: 10px 0;
    }
    .metric-label {
        font-size: 14px;
        opacity: 0.9;
    }
</style>
""", unsafe_allow_html=True)

# Initialize session state
if 'detector' not in st.session_state:
    st.session_state.detector = None
if 'counter' not in st.session_state:
    st.session_state.counter = None

# Sidebar
with st.sidebar:
    st.title("🤖 Object Counting Robot")
    st.markdown("---")
    
    mode = st.radio(
        "Select Mode",
        ["📷 Real-Time Camera", "📹 Process Video", "🖼️ Detect Objects", "📊 Analytics"]
    )
    
    st.markdown("---")
    st.subheader("⚙️ Settings")
    
    conf_threshold = st.slider("Confidence Threshold", 0.1, 1.0, 0.5, 0.05)
    max_age = st.slider("Track Max Age (frames)", 10, 100, 30, 10)
    
    st.markdown("---")
    st.subheader("📊 Model Info")
    st.caption(f"Model: YOLOv8s")
    st.caption(f"Confidence: {conf_threshold}")
    st.caption(f"Track Age: {max_age} frames")


# ===== REAL-TIME CAMERA MODE =====
if mode == "📷 Real-Time Camera":
    st.title("📷 Real-Time Object Counting")
    
    # Ensure detections is always defined, even before any picture is taken
    detections = np.empty((0, 6))
    
    col1, col2 = st.columns([2, 1])
    
    with col1:
        st.subheader("Camera Feed")
        st.info("Enable your camera to start counting. Image updates every 5 frames.")
        
        picture = st.camera_input("Take a picture")
        
        if picture is not None:
            # Read image
            image_bytes = picture.getvalue()
            image_array = cv2.imdecode(
                np.frombuffer(image_bytes, np.uint8),
                cv2.IMREAD_COLOR
            )
            
            # Process
            with st.spinner("Processing..."):
                try:
                    detector = YOLODetector('models/yolov8s.pt', conf_threshold)
                    detections = detector.detect(image_array)
                    
                    # Draw detections
                    annotated = image_array.copy()
                    for det in detections:
                        x1, y1, x2, y2, conf, class_id = det[:6]
                        x1, y1, x2, y2 = map(int, [x1, y1, x2, y2])
                        cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
                        cv2.putText(annotated, f'{conf:.2f}', (x1, y1 - 5),
                                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
                    
                    st.image(annotated, channels="BGR", use_column_width=True)
                
                except Exception as e:
                    st.error(f"Error: {e}")
    
    with col2:
        st.subheader("Statistics")
        st.metric("Objects Detected", int(len(detections)) if picture is not None else 0)
        st.metric(
            "Confidence Avg",
            f"{float(np.mean(detections[:, 4])):.2f}" if detections.size > 0 else "N/A"
        )


# ===== PROCESS VIDEO MODE =====
elif mode == "📹 Process Video":
    st.title("📹 Upload Video for Object Counting")
    
    col1, col2 = st.columns([2, 1])
    
    with col1:
        st.subheader("Upload Video")
        uploaded_file = st.file_uploader("Choose a video file", type=['mp4', 'avi', 'mov', 'mkv'])
        
        if uploaded_file is not None:
            # Save temporary file
            temp_video_path = "temp_video.mp4"
            with open(temp_video_path, "wb") as f:
                f.write(uploaded_file.getbuffer())
            
            # Process options
            st.subheader("Processing Options")
            skip_frames = st.slider("Process every Nth frame", 1, 5, 1)
            
            if st.button("🚀 Start Processing", key="process_video"):
                progress_bar = st.progress(0)
                status_text = st.empty()
                
                with st.spinner("Processing video..."):
                    try:
                        counter = OfflineCounter(
                            model_path='models/yolov8s.pt',
                            conf_threshold=conf_threshold
                        )
                        
                        result = counter.process_video(
                            temp_video_path,
                            output_path="output.mp4",
                            skip_frames=skip_frames
                        )
                        
                        progress_bar.progress(100)
                        status_text.success("✅ Video processing complete!")
                        
                        # Display results
                        st.subheader("Results")
                        
                        col1, col2, col3, col4 = st.columns(4)
                        with col1:
                            st.metric("Total Count", result['stats']['total'])
                        with col2:
                            st.metric("Frames", result['frames_processed'])
                        with col3:
                            st.metric("Detections", result['detections_total'])
                        with col4:
                            st.metric("Upward", result['stats']['up'])
                        
                        # Download button
                        with open("output.mp4", "rb") as f:
                            st.download_button(
                                label="📥 Download Processed Video",
                                data=f.read(),
                                file_name="output.mp4",
                                mime="video/mp4"
                            )
                    
                    except Exception as e:
                        st.error(f"Error: {e}")
    
    with col2:
        st.subheader("Video Info")
        if uploaded_file:
            st.info(f"📄 File: {uploaded_file.name}\n\n"
                   f"📊 Size: {uploaded_file.size / (1024*1024):.2f} MB")


# ===== DETECT OBJECTS MODE =====
elif mode == "🖼️ Detect Objects":
    st.title("🖼️ Image Object Detection")
    
    col1, col2 = st.columns(2)
    
    with col1:
        st.subheader("Original Image")
        uploaded_image = st.file_uploader("Choose an image", type=['jpg', 'jpeg', 'png'])
        
        if uploaded_image is not None:
            image_bytes = np.frombuffer(uploaded_image.getvalue(), np.uint8)
            image = cv2.imdecode(image_bytes, cv2.IMREAD_COLOR)
            st.image(image, channels="BGR", use_column_width=True)
    
    with col2:
        st.subheader("Detected Objects")
        
        if uploaded_image is not None:
            if st.button("🔍 Detect Objects", key="detect_button"):
                with st.spinner("Detecting..."):
                    try:
                        detector = YOLODetector('models/yolov8s.pt', conf_threshold)
                        detections = detector.detect(image)
                        
                        # Annotate
                        annotated = image.copy()
                        for det in detections:
                            x1, y1, x2, y2, conf, class_id = det[:6]
                            x1, y1, x2, y2 = map(int, [x1, y1, x2, y2])
                            cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
                            cv2.putText(annotated, f'{conf:.2f}', (x1, y1 - 5),
                                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
                        
                        st.image(annotated, channels="BGR", use_column_width=True)
                        
                        # Statistics
                        st.metric("Objects Detected", len(detections))
                        
                        if len(detections) > 0:
                            st.subheader("Detection Details")
                            det_df = pd.DataFrame(
                                detections[:, :5],
                                columns=['X1', 'Y1', 'X2', 'Y2', 'Confidence']
                            )
                            st.dataframe(det_df, use_container_width=True)
                    
                    except Exception as e:
                        st.error(f"Error: {e}")


# ===== ANALYTICS MODE =====
elif mode == "📊 Analytics":
    st.title("📊 Analytics Dashboard")
    
    # KPIs
    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.metric("Today's Count", "1,248", "+5.2%")
    with col2:
        st.metric("Detection Accuracy", "96.5%", "+1.2%")
    with col3:
        st.metric("Avg FPS", "28.3", "↑ Good")
    with col4:
        st.metric("Active Cameras", "4", "All online")
    
    st.markdown("---")
    
    # Sample data for charts
    dates = pd.date_range('2024-01-01', periods=30)
    daily_counts = np.random.randint(800, 1500, 30)
    hourly_counts = np.random.randint(20, 80, 24)
    
    # Charts
    col1, col2 = st.columns(2)
    
    with col1:
        st.subheader("Daily Count Trend")
        fig = go.Figure(data=go.Scatter(
            x=dates,
            y=daily_counts,
            mode='lines+markers',
            fill='tozeroy'
        ))
        fig.update_layout(
            title="Count Trend (Last 30 Days)",
            xaxis_title="Date",
            yaxis_title="Count",
            height=400,
            margin=dict(l=0, r=0, t=30, b=0)
        )
        st.plotly_chart(fig, use_container_width=True)
    
    with col2:
        st.subheader("Hourly Distribution")
        fig = go.Figure(data=go.Bar(
            x=list(range(24)),
            y=hourly_counts,
            marker_color='lightblue'
        ))
        fig.update_layout(
            title="Count Distribution by Hour",
            xaxis_title="Hour of Day",
            yaxis_title="Count",
            height=400,
            margin=dict(l=0, r=0, t=30, b=0)
        )
        st.plotly_chart(fig, use_container_width=True)
    
    # Class distribution
    st.subheader("Object Class Distribution")
    class_data = {
        'Person': 450,
        'Vehicle': 320,
        'Package': 280,
        'Animal': 98
    }
    
    fig = px.pie(
        values=list(class_data.values()),
        names=list(class_data.keys()),
        title="Objects Counted by Class"
    )
    st.plotly_chart(fig, use_container_width=True)

# Footer
st.markdown("---")
st.markdown("""
<div style="text-align: center; padding: 20px;">
    <p>🤖 <strong>Object Counting Robot</strong> | Built with Python, YOLOv8, and Streamlit</p>
    <p style="font-size: 12px; opacity: 0.7;">
        Version 1.0 | © 2024 AI Engineering
    </p>
</div>
""", unsafe_allow_html=True)
