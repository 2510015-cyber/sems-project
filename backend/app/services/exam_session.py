from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models.submission import ExamSession, SessionStatus, Submission
from app.models.quiz import Quiz
from app.services.variant import variant_service


class ExamSessionService:
    def start_exam(
        self, 
        db: Session, 
        *, 
        quiz_id: int, 
        user_id: int, 
        attempt: int = 1
    ) -> ExamSession:
        """Start a new exam session for a student."""
        # Check if session already exists
        existing_session = db.query(ExamSession).filter(
            ExamSession.quiz_id == quiz_id,
            ExamSession.user_id == user_id,
            ExamSession.status == SessionStatus.ACTIVE
        ).first()
        
        if existing_session:
            return existing_session
        
        # Get or create variant
        quiz = db.query(Quiz).get(quiz_id)
        if not quiz:
            raise ValueError(f"Quiz {quiz_id} not found")
        
        variant = variant_service.get_or_create_variant(
            db, quiz=quiz, user_id=user_id, attempt=attempt
        )
        
        # Create exam session
        session = ExamSession(
            user_id=user_id,
            quiz_id=quiz_id,
            variant_id=variant.id,
            status=SessionStatus.ACTIVE,
            start_time=datetime.utcnow(),
            current_state={
                "answers": {},
                "flags": [],
                "current_page": 1
            }
        )
        
        db.add(session)
        db.commit()
        db.refresh(session)
        return session
    
    def get_session(self, db: Session, *, session_id: int) -> Optional[ExamSession]:
        """Get an exam session."""
        return db.query(ExamSession).filter(ExamSession.id == session_id).first()
    
    def autosave_answer(
        self,
        db: Session,
        *,
        session_id: int,
        question_id: int,
        response: Dict[str, Any]
    ) -> ExamSession:
        """Autosave an answer to the current state."""
        session = self.get_session(db, session_id=session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found")
        
        # Update current state
        current_state = session.current_state or {}
        if "answers" not in current_state:
            current_state["answers"] = {}
        
        current_state["answers"][str(question_id)] = response
        session.current_state = current_state
        
        db.add(session)
        db.commit()
        db.refresh(session)
        return session
    
    def toggle_flag(
        self,
        db: Session,
        *,
        session_id: int,
        question_id: int,
        flag: bool
    ) -> ExamSession:
        """Toggle question flag."""
        session = self.get_session(db, session_id=session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found")
        
        current_state = session.current_state or {}
        if "flags" not in current_state:
            current_state["flags"] = []
        
        if flag and question_id not in current_state["flags"]:
            current_state["flags"].append(question_id)
        elif not flag and question_id in current_state["flags"]:
            current_state["flags"].remove(question_id)
        
        session.current_state = current_state
        db.add(session)
        db.commit()
        db.refresh(session)
        return session
    
    def update_current_page(
        self,
        db: Session,
        *,
        session_id: int,
        page: int
    ) -> ExamSession:
        """Update current page."""
        session = self.get_session(db, session_id=session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found")
        
        current_state = session.current_state or {}
        current_state["current_page"] = page
        session.current_state = current_state
        
        db.add(session)
        db.commit()
        db.refresh(session)
        return session
    
    def submit_exam(
        self,
        db: Session,
        *,
        session_id: int,
        answers: Dict[int, Any]
    ) -> ExamSession:
        """Submit the exam and finalize all answers."""
        session = self.get_session(db, session_id=session_id)
        if not session:
            raise ValueError(f"Session {session_id} not found")
        
        # Create submissions for all answers
        for question_id, response in answers.items():
            submission = Submission(
                session_id=session_id,
                question_id=int(question_id),
                response=response
            )
            db.add(submission)
        
        # Mark session as submitted
        session.status = SessionStatus.SUBMITTED
        session.end_time = datetime.utcnow()
        
        db.add(session)
        db.commit()
        db.refresh(session)
        return session
    
    def get_submissions(
        self,
        db: Session,
        *,
        session_id: int
    ) -> list[Submission]:
        """Get all submissions for a session."""
        return db.query(Submission).filter(Submission.session_id == session_id).all()


exam_session_service = ExamSessionService()
