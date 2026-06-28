from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
from app.models.quiz import QuestionType, QuizStatus


class QuestionBase(BaseModel):
    question_text: str
    question_type: QuestionType
    points: int = 1
    content: dict


class QuestionCreate(QuestionBase):
    pass


class QuestionOut(QuestionBase):
    id: int
    quiz_id: int
    order: int
    
    class Config:
        from_attributes = True


class QuizBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: QuizStatus = QuizStatus.DRAFT
    time_limit: Optional[int] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    max_attempts: int = 1
    shuffle_questions: bool = False
    shuffle_options: bool = False
    randomize_per_student: bool = False


class QuizCreate(QuizBase):
    pass


class QuizUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[QuizStatus] = None
    time_limit: Optional[int] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    max_attempts: Optional[int] = None
    shuffle_questions: Optional[bool] = None
    shuffle_options: Optional[bool] = None
    randomize_per_student: Optional[bool] = None


class QuizOut(QuizBase):
    id: int
    teacher_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class QuizDetail(QuizOut):
    questions: List[QuestionOut]


class ExamSessionState(BaseModel):
    answers: dict = {}
    flags: List[int] = []
    current_page: int = 1


class ExamSessionOut(BaseModel):
    id: int
    quiz_id: int
    user_id: int
    variant_id: int
    status: str
    start_time: datetime
    end_time: Optional[datetime] = None
    current_state: dict
    
    class Config:
        from_attributes = True


class SubmissionOut(BaseModel):
    id: int
    session_id: int
    question_id: int
    response: dict
    is_correct: Optional[bool] = None
    score: int = 0
    feedback: Optional[str] = None
    
    class Config:
        from_attributes = True
