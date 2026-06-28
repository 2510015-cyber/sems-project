from sqlalchemy import Column, String, Integer, Boolean, Enum, ForeignKey, DateTime, JSON, Text
from sqlalchemy.orm import relationship
import enum
from datetime import datetime
from app.models.base_model import TimestampModel

class SessionStatus(str, enum.Enum):
    ACTIVE = "active"
    SUBMITTED = "submitted"
    TIMED_OUT = "timed_out"

class ExamSession(TimestampModel):
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    quiz_id = Column(Integer, ForeignKey("quiz.id"), nullable=False)
    variant_id = Column(Integer, ForeignKey("quizvariant.id"), nullable=False)
    status = Column(Enum(SessionStatus), default=SessionStatus.ACTIVE)
    
    start_time = Column(DateTime, default=datetime.utcnow)
    end_time = Column(DateTime)
    
    # Stores current progress for resume support
    # Format: {"answers": {"q_id": response}, "flags": [q_id1, q_id2], "current_page": 1}
    current_state = Column(JSON, default=dict)
    
    user = relationship("User")
    quiz = relationship("Quiz")
    variant = relationship("QuizVariant")
    submissions = relationship("Submission", back_populates="session")

class Submission(TimestampModel):
    session_id = Column(Integer, ForeignKey("examsession.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("question.id"), nullable=False)
    
    # The student's response
    response = Column(JSON, nullable=False)
    
    # Grading fields
    is_correct = Column(Boolean)
    score = Column(Integer, default=0)
    feedback = Column(Text)
    
    session = relationship("ExamSession", back_populates="submissions")
    question = relationship("Question")
