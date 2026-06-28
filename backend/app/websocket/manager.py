import json
import asyncio
from typing import Dict, List, Set, Optional, Any
from datetime import datetime
from fastapi import WebSocket
from sqlalchemy.orm import Session
from app.models.submission import ExamSession
from app.models.quiz import Quiz
from app.models.user import User


class ConnectionManager:
    """Manage WebSocket connections for live monitoring"""
    
    def __init__(self):
        # Store active connections: {quiz_id: {teacher_id: {connection_id: websocket}}}
        self.active_connections: Dict[int, Dict[int, Dict[str, WebSocket]]] = {}
        
        # Store student connections: {session_id: {student_id: connection_id}}
        self.student_connections: Dict[int, Dict[int, str]] = {}
        
        # Store connection metadata: {connection_id: {quiz_id, teacher_id, type}}
        self.connection_metadata: Dict[str, Dict[str, Any]] = {}
        
        # Store last heartbeat: {connection_id: timestamp}
        self.last_heartbeat: Dict[str, datetime] = {}
        
        # Connection counter for unique IDs
        self.connection_counter = 0
    
    async def connect(
        self,
        websocket: WebSocket,
        quiz_id: int,
        user_id: int,
        user_type: str = "teacher"  # "teacher" or "student"
    ) -> str:
        """
        Register a new WebSocket connection.
        Returns connection ID.
        """
        await websocket.accept()
        
        connection_id = f"{user_type}_{quiz_id}_{user_id}_{self.connection_counter}"
        self.connection_counter += 1
        
        # Store connection
        if quiz_id not in self.active_connections:
            self.active_connections[quiz_id] = {}
        
        if user_id not in self.active_connections[quiz_id]:
            self.active_connections[quiz_id][user_id] = {}
        
        self.active_connections[quiz_id][user_id][connection_id] = websocket
        
        # Store metadata
        self.connection_metadata[connection_id] = {
            "quiz_id": quiz_id,
            "user_id": user_id,
            "user_type": user_type,
            "connected_at": datetime.utcnow()
        }
        
        # Record heartbeat
        self.last_heartbeat[connection_id] = datetime.utcnow()
        
        return connection_id
    
    def disconnect(self, connection_id: str) -> None:
        """Unregister a WebSocket connection."""
        if connection_id not in self.connection_metadata:
            return
        
        metadata = self.connection_metadata[connection_id]
        quiz_id = metadata["quiz_id"]
        user_id = metadata["user_id"]
        
        # Remove connection
        if quiz_id in self.active_connections:
            if user_id in self.active_connections[quiz_id]:
                self.active_connections[quiz_id][user_id].pop(connection_id, None)
                
                # Clean up empty dicts
                if not self.active_connections[quiz_id][user_id]:
                    del self.active_connections[quiz_id][user_id]
                if not self.active_connections[quiz_id]:
                    del self.active_connections[quiz_id]
        
        # Remove metadata
        self.connection_metadata.pop(connection_id, None)
        self.last_heartbeat.pop(connection_id, None)
    
    async def broadcast_to_teachers(
        self,
        quiz_id: int,
        message: Dict[str, Any],
        exclude_user_id: Optional[int] = None
    ) -> None:
        """Send message to all teachers monitoring a quiz."""
        if quiz_id not in self.active_connections:
            return
        
        message_json = json.dumps(message)
        disconnected = []
        
        for user_id, connections in self.active_connections[quiz_id].items():
            # Skip if excluded
            if exclude_user_id and user_id == exclude_user_id:
                continue
            
            # Check if this is a teacher connection
            for connection_id, websocket in connections.items():
                metadata = self.connection_metadata.get(connection_id, {})
                if metadata.get("user_type") == "teacher":
                    try:
                        await websocket.send_text(message_json)
                    except Exception as e:
                        print(f"Error sending message: {e}")
                        disconnected.append(connection_id)
        
        # Clean up disconnected connections
        for connection_id in disconnected:
            self.disconnect(connection_id)
    
    async def broadcast_to_students(
        self,
        quiz_id: int,
        message: Dict[str, Any],
        exclude_user_id: Optional[int] = None
    ) -> None:
        """Send message to all students taking a quiz."""
        if quiz_id not in self.active_connections:
            return
        
        message_json = json.dumps(message)
        disconnected = []
        
        for user_id, connections in self.active_connections[quiz_id].items():
            # Skip if excluded
            if exclude_user_id and user_id == exclude_user_id:
                continue
            
            # Check if this is a student connection
            for connection_id, websocket in connections.items():
                metadata = self.connection_metadata.get(connection_id, {})
                if metadata.get("user_type") == "student":
                    try:
                        await websocket.send_text(message_json)
                    except Exception as e:
                        print(f"Error sending message: {e}")
                        disconnected.append(connection_id)
        
        # Clean up disconnected connections
        for connection_id in disconnected:
            self.disconnect(connection_id)
    
    async def broadcast_to_all(
        self,
        quiz_id: int,
        message: Dict[str, Any]
    ) -> None:
        """Send message to all connected users for a quiz."""
        if quiz_id not in self.active_connections:
            return
        
        message_json = json.dumps(message)
        disconnected = []
        
        for user_id, connections in self.active_connections[quiz_id].items():
            for connection_id, websocket in connections.items():
                try:
                    await websocket.send_text(message_json)
                except Exception as e:
                    print(f"Error sending message: {e}")
                    disconnected.append(connection_id)
        
        # Clean up disconnected connections
        for connection_id in disconnected:
            self.disconnect(connection_id)
    
    async def send_personal(
        self,
        connection_id: str,
        message: Dict[str, Any]
    ) -> bool:
        """Send message to a specific connection."""
        if connection_id not in self.connection_metadata:
            return False
        
        metadata = self.connection_metadata[connection_id]
        quiz_id = metadata["quiz_id"]
        user_id = metadata["user_id"]
        
        if quiz_id not in self.active_connections:
            return False
        if user_id not in self.active_connections[quiz_id]:
            return False
        if connection_id not in self.active_connections[quiz_id][user_id]:
            return False
        
        websocket = self.active_connections[quiz_id][user_id][connection_id]
        
        try:
            await websocket.send_text(json.dumps(message))
            return True
        except Exception as e:
            print(f"Error sending personal message: {e}")
            self.disconnect(connection_id)
            return False
    
    def get_active_students(self, quiz_id: int) -> List[Dict[str, Any]]:
        """Get list of active students for a quiz."""
        if quiz_id not in self.active_connections:
            return []
        
        students = []
        for user_id, connections in self.active_connections[quiz_id].items():
            for connection_id, _ in connections.items():
                metadata = self.connection_metadata.get(connection_id, {})
                if metadata.get("user_type") == "student":
                    students.append({
                        "user_id": user_id,
                        "connection_id": connection_id,
                        "connected_at": metadata.get("connected_at"),
                        "last_heartbeat": self.last_heartbeat.get(connection_id)
                    })
        
        return students
    
    def get_active_teachers(self, quiz_id: int) -> List[Dict[str, Any]]:
        """Get list of active teachers monitoring a quiz."""
        if quiz_id not in self.active_connections:
            return []
        
        teachers = []
        for user_id, connections in self.active_connections[quiz_id].items():
            for connection_id, _ in connections.items():
                metadata = self.connection_metadata.get(connection_id, {})
                if metadata.get("user_type") == "teacher":
                    teachers.append({
                        "user_id": user_id,
                        "connection_id": connection_id,
                        "connected_at": metadata.get("connected_at"),
                        "last_heartbeat": self.last_heartbeat.get(connection_id)
                    })
        
        return teachers
    
    def update_heartbeat(self, connection_id: str) -> None:
        """Update last heartbeat timestamp."""
        if connection_id in self.last_heartbeat:
            self.last_heartbeat[connection_id] = datetime.utcnow()
    
    def is_user_connected(self, quiz_id: int, user_id: int) -> bool:
        """Check if a user has active connections."""
        if quiz_id not in self.active_connections:
            return False
        return user_id in self.active_connections[quiz_id]
    
    def get_connection_count(self, quiz_id: int) -> int:
        """Get total number of active connections for a quiz."""
        if quiz_id not in self.active_connections:
            return 0
        
        count = 0
        for connections in self.active_connections[quiz_id].values():
            count += len(connections)
        
        return count


# Global connection manager instance
manager = ConnectionManager()
