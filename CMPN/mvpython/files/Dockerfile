# Dockerfile
# Object Counting Robot - Docker Image
# Supports both GPU and CPU deployment

FROM nvidia/cuda:11.8.0-runtime-ubuntu22.04

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3-pip \
    python3-dev \
    build-essential \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip
RUN pip3 install --upgrade pip setuptools wheel

# Copy project files
COPY requirements.txt /app/
COPY *.py /app/
COPY models/ /app/models/

# Install Python dependencies
RUN pip3 install -r requirements.txt

# Create necessary directories
RUN mkdir -p /app/data /app/outputs /app/logs

# Expose Streamlit port
EXPOSE 8501

# Set environment variables
ENV PYTHONUNBUFFERED=1

# Default command: Start Streamlit dashboard
CMD ["streamlit", "run", "streamlit_app.py", "--server.port=8501", "--server.address=0.0.0.0"]

# Alternative: Real-time counter
# CMD ["python3", "realtime_counter.py", "--source", "0"]

# Alternative: Offline processing
# CMD ["python3", "-c", "from offline_counter import OfflineCounter; c = OfflineCounter(); c.process_video('video.mp4')"]
