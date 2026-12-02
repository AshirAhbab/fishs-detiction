#!/bin/bash
echo "==================================================================="
echo " Starting Fish Species Classifier Local Stack"
echo " Frontend (Port 3000) -> Node API (Port 5000) -> AI Service (Port 8000)"
echo "==================================================================="

# Start Python AI service
cd "$(dirname "$0")/ai-service"
if [ -d "venv" ]; then
    source venv/bin/activate
fi
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
AI_PID=$!

# Start Node API
cd "../node-api"
npm run dev &
NODE_PID=$!

# Start Frontend
cd "../frontend"
npm run dev &
FRONTEND_PID=$!

echo "All services started!"
echo "Open browser: http://localhost:3000"

trap "kill $AI_PID $NODE_PID $FRONTEND_PID; exit" SIGINT SIGTERM
wait
