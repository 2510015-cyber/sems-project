from sqlalchemy import Column, String, Integer, ForeignKey, DateTime, Text, Boolean
from sqlalchemy.orm import relationship
import enum
from datetime import datetime
from app.db.base_model import TimestampModel


class ViolationType(str, enum.Enum):
    FULLSCREEN_EXIT = "fullscreen_exit"
    TAB_SWITCH = "tab_switch"
    WINDOW_BLUR = "window_blur"
    COPY_ATTEMPT = "copy_attempt"
    PASTE_ATTEMPT = "paste_attempt"
    RIGHT_CLICK = "right_click"
    DEVTOOLS_OPEN = "devtools_open"
    KEYBOARD_SHORTCUT = "keyboard_shortcut"
    INACTIVITY = "inactivity"
    MULTIPLE_WINDOWS = "multiple_windows"
    SCREEN_CAPTURE = "screen_capture"


class ExamViolation(TimestampModel):
    session_id = Column(Integer, ForeignKey("examsession.id"), nullable=False)
    violation_type = Column(String, nullable=False)  # ViolationType enum
    description = Column(Text, nullable=True)
    ip_address = Column(String, nullable=True)
    user_agent = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Severity level: 1 (low) to 5 (critical)
    severity = Column(Integer, default=1)
    
    # Whether this violation triggered auto-submission
    triggered_submission = Column(Boolean, default=False)
    
    session = relationship("ExamSession")


class SecurityConfig(TimestampModel):
    """Global security configuration for exams"""
    
    # Violation thresholds
    max_violations = Column(Integer, default=5)
    max_tab_switches = Column(Integer, default=3)
    max_fullscreen_exits = Column(Integer, default=2)
    max_copy_paste_attempts = Column(Integer, default=5)
    max_devtools_detections = Column(Integer, default=1)
    
    # Inactivity settings
    inactivity_timeout_minutes = Column(Integer, default=5)
    inactivity_warning_minutes = Column(Integer, default=4)
    
    # Feature toggles
    enforce_fullscreen = Column(Boolean, default=True)
    detect_tab_switch = Column(Boolean, default=True)
    detect_window_blur = Column(Boolean, default=True)
    block_copy_paste = Column(Boolean, default=True)
    block_right_click = Column(Boolean, default=True)
    detect_devtools = Column(Boolean, default=True)
    block_keyboard_shortcuts = Column(Boolean, default=True)
    track_inactivity = Column(Boolean, default=True)
    
    # Action on violation
    auto_submit_on_violation = Column(Boolean, default=True)
    auto_submit_after_violations = Column(Integer, default=5)
    
    # Logging
    log_all_violations = Column(Boolean, default=True)
    log_mouse_movements = Column(Boolean, default=False)
    log_keystrokes = Column(Boolean, default=False)
