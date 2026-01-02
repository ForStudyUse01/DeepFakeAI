@echo off
echo 🏥 BookMyDoc - AI Powered Doctor Appointment System
echo ==================================================
echo.
echo Starting the application...
echo.
echo The app will open in your default browser at:
echo http://localhost:8501
echo.
echo Press Ctrl+C to stop the application
echo.
streamlit run app.py --server.port 8501
pause 