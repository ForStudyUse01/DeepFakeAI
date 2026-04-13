call python -m venv backend\venv
call backend\venv\Scripts\pip install fastapi uvicorn pydantic python-multipart
cd frontend
call npm install
cd ..
