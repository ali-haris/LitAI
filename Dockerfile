FROM python:3.11-slim

WORKDIR /app

# Copy requirements and install
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the backend folder
COPY backend/ ./backend/

# Set env variable to ensure python finds backend package
ENV PYTHONPATH=/app

EXPOSE 8000

# Start Uvicorn, dynamically binding to $PORT provided by Railway
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
