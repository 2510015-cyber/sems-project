import json
import asyncio
from typing import Any
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from datetime import datetime
from app.api import deps
from app.websocket.manager import manager
from app.services.exam_session import exam_session_service
from app.services.violation import violation_service
from app.models.quiz import Quiz
from app.models.submission import ExamSession
from app.models.user import User

router = APIRouter()


@router.websocket("/ws/monitor/{quiz_id}/{token}")
async def websocket_monitor(
    websocket: WebSocket,
    quiz_id: int,
    token: str,
    db: Session = Depends(deps.get_db)
):
    """
    WebSocket endpoint for teachers to monitor quiz in real-time.
    
    Message types:
    - heartbeat: Keep connection alive
    - get_students: Request list of active students
    - get_violations: Request recent violations
    - get_submission_status: Request submission status
    """
    
    # Verify token and get user
    try:
        user = deps.get_current_user_from_token(token, db)
    except Exception as e:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    # Verify user is teacher of this quiz
    quiz = db.query(Quiz).get(quiz_id)
    if not quiz or quiz.teacher_id != user.id:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    # Connect
    connection_id = await manager.connect(
        websocket,
        quiz_id=quiz_id,
        user_id=user.id,
        user_type="teacher"
    )
    
    # Send connection confirmation
    await manager.send_personal(
        connection_id,
        {
            "type": "connected",
            "connection_id": connection_id,
            "quiz_id": quiz_id,
            "timestamp": datetime.utcnow().isoformat()
        }
    )
    
    try:
        while True:
            # Receive message
            data = await websocket.receive_text()
            message = json.loads(data)
            message_type = message.get("type")
            
            # Update heartbeat
            manager.update_heartbeat(connection_id)
            
            # Handle different message types
            if message_type == "heartbeat":
                await manager.send_personal(
                    connection_id,
                    {
                        "type": "heartbeat_ack",
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif message_type == "get_students":
                # Get active students
                students = []
                sessions = db.query(ExamSession).filter(
                    ExamSession.quiz_id == quiz_id,
                    ExamSession.status == "active"
                ).all()
                
                for session in sessions:
                    user_obj = db.query(User).get(session.user_id)
                    violations = violation_service.get_violation_count(db, session.id)
                    
                    students.append({
                        "session_id": session.id,
                        "user_id": session.user_id,
                        "user_name": user_obj.full_name if user_obj else "Unknown",
                        "user_email": user_obj.email if user_obj else "",
                        "start_time": session.start_time.isoformat(),
                        "status": session.status,
                        "violations": violations.get("total_violations", 0),
                        "answered_questions": len(session.current_state.get("answers", {})) if session.current_state else 0
                    })
                
                await manager.send_personal(
                    connection_id,
                    {
                        "type": "students_list",
                        "students": students,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif message_type == "get_violations":
                # Get recent violations
                session_id = message.get("session_id")
                if not session_id:
                    continue
                
                violations = violation_service.get_violations(db, session_id=session_id)
                
                await manager.send_personal(
                    connection_id,
                    {
                        "type": "violations_list",
                        "session_id": session_id,
                        "violations": [
                            {
                                "id": v.id,
                                "type": v.violation_type,
                                "description": v.description,
                                "severity": v.severity,
                                "timestamp": v.created_at.isoformat()
                            }
                            for v in violations
                        ],
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif message_type == "get_submission_status":
                # Get submission status for all students
                sessions = db.query(ExamSession).filter(
                    ExamSession.quiz_id == quiz_id
                ).all()
                
                status_data = []
                for session in sessions:
                    user_obj = db.query(User).get(session.user_id)
                    status_data.append({
                        "session_id": session.id,
                        "user_id": session.user_id,
                        "user_name": user_obj.full_name if user_obj else "Unknown",
                        "status": session.status,
                        "start_time": session.start_time.isoformat() if session.start_time else None,
                        "end_time": session.end_time.isoformat() if session.end_time else None,
                        "score": session.score,
                        "submitted_at": session.submitted_at.isoformat() if session.submitted_at else None
                    })
                
                await manager.send_personal(
                    connection_id,
                    {
                        "type": "submission_status",
                        "submissions": status_data,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
    
    except WebSocketDisconnect:
        manager.disconnect(connection_id)
    except Exception as e:
        print(f"WebSocket error: {e}")
        manager.disconnect(connection_id)


@router.websocket("/ws/student/{session_id}/{token}")
async def websocket_student(
    websocket: WebSocket,
    session_id: int,
    token: str,
    db: Session = Depends(deps.get_db)
):
    """
    WebSocket endpoint for students during exam.
    Sends real-time updates to monitoring teachers.
    
    Message types:
    - activity: Student activity (answer, flag, etc.)
    - heartbeat: Keep connection alive
    """
    
    # Verify token and get user
    try:
        user = deps.get_current_user_from_token(token, db)
    except Exception as e:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    # Verify session belongs to user
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session or session.user_id != user.id:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    # Connect
    connection_id = await manager.connect(
        websocket,
        quiz_id=session.quiz_id,
        user_id=user.id,
        user_type="student"
    )
    
    # Notify teachers of student connection
    await manager.broadcast_to_teachers(
        session.quiz_id,
        {
            "type": "student_connected",
            "session_id": session_id,
            "user_id": user.id,
            "user_name": user.full_name,
            "timestamp": datetime.utcnow().isoformat()
        }
    )
    
    try:
        while True:
            # Receive message
            data = await websocket.receive_text()
            message = json.loads(data)
            message_type = message.get("type")
            
            # Update heartbeat
            manager.update_heartbeat(connection_id)
            
            # Handle different message types
            if message_type == "heartbeat":
                # Send heartbeat ack
                await manager.send_personal(
                    connection_id,
                    {
                        "type": "heartbeat_ack",
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
                
                # Notify teachers of student activity
                await manager.broadcast_to_teachers(
                    session.quiz_id,
                    {
                        "type": "student_activity",
                        "session_id": session_id,
                        "user_id": user.id,
                        "activity": "active",
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif message_type == "activity":
                # Student performed an action
                activity_type = message.get("activity_type")
                
                # Notify teachers
                await manager.broadcast_to_teachers(
                    session.quiz_id,
                    {
                        "type": "student_activity",
                        "session_id": session_id,
                        "user_id": user.id,
                        "activity": activity_type,
                        "details": message.get("details"),
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif message_type == "violation":
                # Violation occurred
                violation_type = message.get("violation_type")
                
                # Notify teachers
                await manager.broadcast_to_teachers(
                    session.quiz_id,
                    {
                        "type": "violation_detected",
                        "session_id": session_id,
                        "user_id": user.id,
                        "violation_type": violation_type,
                        "description": message.get("description"),
                        "severity": message.get("severity", 1),
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
    
    except WebSocketDisconnect:
        manager.disconnect(connection_id)
        
        # Notify teachers of student disconnection
        await manager.broadcast_to_teachers(
            session.quiz_id,
            {
                "type": "student_disconnected",
                "session_id": session_id,
                "user_id": user.id,
                "user_name": user.full_name,
                "timestamp": datetime.utcnow().isoformat()
            }
        )
    except Exception as e:
        print(f"WebSocket error: {e}")
        manager.disconnect(connection_id)


@router.get("/monitoring/{quiz_id}/status")
async def get_monitoring_status(
    quiz_id: int,
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user)
) -> Any:
    """Get current monitoring status for a quiz."""
    
    # Verify user is teacher of this quiz
    quiz = db.query(Quiz).get(quiz_id)
    if not quiz or quiz.teacher_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this quiz"
        )
    
    # Get active students
    sessions = db.query(ExamSession).filter(
        ExamSession.quiz_id == quiz_id,
        ExamSession.status == "active"
    ).all()
    
    active_students = []
    for session in sessions:
        user_obj = db.query(User).get(session.user_id)
        violations = violation_service.get_violation_count(db, session.id)
        
        active_students.append({
            "session_id": session.id,
            "user_id": session.user_id,
            "user_name": user_obj.full_name if user_obj else "Unknown",
            "user_email": user_obj.email if user_obj else "",
            "start_time": session.start_time.isoformat(),
            "status": session.status,
            "violations": violations.get("total_violations", 0),
            "answered_questions": len(session.current_state.get("answers", {})) if session.current_state else 0
        })
    
    # Get submitted students
    submitted_sessions = db.query(ExamSession).filter(
        ExamSession.quiz_id == quiz_id,
        ExamSession.status == "submitted"
    ).all()
    
    submitted_students = []
    for session in submitted_sessions:
        user_obj = db.query(User).get(session.user_id)
        submitted_students.append({
            "session_id": session.id,
            "user_id": session.user_id,
            "user_name": user_obj.full_name if user_obj else "Unknown",
            "score": session.score,
            "submitted_at": session.submitted_at.isoformat() if session.submitted_at else None
        })
    
    return {
        "quiz_id": quiz_id,
        "quiz_title": quiz.title,
        "active_students": active_students,
        "submitted_students": submitted_students,
        "total_active": len(active_students),
        "total_submitted": len(submitted_students),
        "timestamp": datetime.utcnow().isoformat()
    }
