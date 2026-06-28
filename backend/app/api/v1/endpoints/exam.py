from typing import Any, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.services.exam_session import exam_session_service
from app.services.variant import variant_service
from app.models.user import UserRole
from app.schemas.quiz import ExamSessionOut, SubmissionOut
from app.models.quiz import Quiz
from app.models.submission import ExamSession

router = APIRouter()


@router.post("/sessions/{quiz_id}/start", response_model=ExamSessionOut)
def start_exam_session(
    quiz_id: int,
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Start an exam session for a student."""
    # Verify student role
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students can take exams"
        )
    
    # Verify quiz exists and is published
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    if quiz.status != "published":
        raise HTTPException(status_code=400, detail="Quiz is not published")
    
    try:
        session = exam_session_service.start_exam(
            db, quiz_id=quiz_id, user_id=current_user.id
        )
        return session
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/sessions/{session_id}", response_model=ExamSessionOut)
def get_exam_session(
    session_id: int,
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Get exam session details."""
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Verify ownership
    if session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this session"
        )
    
    return session


@router.post("/sessions/{session_id}/autosave")
def autosave_answer(
    session_id: int,
    question_id: int,
    response: Dict[str, Any],
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Autosave an answer."""
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this session"
        )
    
    try:
        updated_session = exam_session_service.autosave_answer(
            db, session_id=session_id, question_id=question_id, response=response
        )
        return {"status": "saved", "session": updated_session}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/sessions/{session_id}/flag")
def toggle_flag(
    session_id: int,
    question_id: int,
    flag: bool,
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Toggle question flag."""
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this session"
        )
    
    try:
        updated_session = exam_session_service.toggle_flag(
            db, session_id=session_id, question_id=question_id, flag=flag
        )
        return {"status": "updated", "session": updated_session}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/sessions/{session_id}/page")
def update_page(
    session_id: int,
    page: int,
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Update current page."""
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this session"
        )
    
    try:
        updated_session = exam_session_service.update_current_page(
            db, session_id=session_id, page=page
        )
        return {"status": "updated", "session": updated_session}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/sessions/{session_id}/submit", response_model=ExamSessionOut)
def submit_exam(
    session_id: int,
    answers: Dict[int, Any],
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Submit the exam."""
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this session"
        )
    
    try:
        submitted_session = exam_session_service.submit_exam(
            db, session_id=session_id, answers=answers
        )
        return submitted_session
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/sessions/{session_id}/submissions", response_model=list[SubmissionOut])
def get_submissions(
    session_id: int,
    db: Session = Depends(deps.get_db),
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    """Get all submissions for a session (for review)."""
    session = exam_session_service.get_session(db, session_id=session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this session"
        )
    
    submissions = exam_session_service.get_submissions(db, session_id=session_id)
    return submissions
