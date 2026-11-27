import json
import logging
from typing import Dict, List, Any
from fastapi import WebSocket

logger = logging.getLogger("cybershield.ws")

class ConnectionManager:
    def __init__(self):
        # Maps case_id -> list of active WebSocket connections
        self.case_connections: Dict[int, List[WebSocket]] = {}
        # List of global listeners (e.g., admin / officer dashboard feed)
        self.global_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket, case_id: int = None):
        await websocket.accept()
        if case_id is not None:
            if case_id not in self.case_connections:
                self.case_connections[case_id] = []
            self.case_connections[case_id].append(websocket)
        else:
            self.global_connections.append(websocket)
        logger.info(f"WebSocket connected. CaseId: {case_id}. Total global: {len(self.global_connections)}")

    def disconnect(self, websocket: WebSocket, case_id: int = None):
        if case_id is not None and case_id in self.case_connections:
            if websocket in self.case_connections[case_id]:
                self.case_connections[case_id].remove(websocket)
            if not self.case_connections[case_id]:
                del self.case_connections[case_id]
        elif websocket in self.global_connections:
            self.global_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. CaseId: {case_id}")

    async def broadcast_case_update(self, case_id: int, event_type: str, data: Any):
        """Send targeted update to anyone viewing this case, and also alert global dashboard."""
        payload = {
            "type": event_type,
            "case_id": case_id,
            "data": data
        }
        message = json.dumps(payload, default=str)

        # Notify case-specific subscribers
        if case_id in self.case_connections:
            stale = []
            for ws in self.case_connections[case_id]:
                try:
                    await ws.send_text(message)
                except Exception:
                    stale.append(ws)
            for s in stale:
                self.disconnect(s, case_id)

        # Notify global dashboard
        stale_global = []
        for ws in self.global_connections:
            try:
                await ws.send_text(message)
            except Exception:
                stale_global.append(ws)
        for s in stale_global:
            self.disconnect(s)

    async def broadcast_global(self, event_type: str, data: Any):
        payload = {
            "type": event_type,
            "data": data
        }
        message = json.dumps(payload, default=str)
        stale = []
        for ws in self.global_connections:
            try:
                await ws.send_text(message)
            except Exception:
                stale.append(ws)
        for s in stale:
            self.disconnect(s)

manager = ConnectionManager()
