from sqlalchemy import Column, String, Integer, ForeignKey, DateTime, Boolean, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base_model import TimestampModel


class SEBSession(TimestampModel):
    """Track SEB browser sessions and their verification status"""
    
    exam_session_id = Column(Integer, ForeignKey("examsession.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    quiz_id = Column(Integer, ForeignKey("quiz.id"), nullable=False)
    
    # SEB Browser Information
    seb_version = Column(String, nullable=True)  # SEB version (e.g., "3.0.0")
    seb_user_agent = Column(String, nullable=True)  # SEB user agent string
    seb_machine_identifier = Column(String, nullable=True)  # Unique machine identifier
    seb_session_identifier = Column(String, nullable=True)  # Unique session identifier
    
    # Verification Status
    is_seb_verified = Column(Boolean, default=False)  # Whether SEB was verified
    verification_timestamp = Column(DateTime, nullable=True)  # When verification occurred
    verification_method = Column(String, nullable=True)  # How it was verified (header, config, etc.)
    
    # Configuration Verification
    config_verified = Column(Boolean, default=False)  # Whether config was verified
    config_key_verified = Column(Boolean, default=False)  # Whether config key matched
    integrity_verified = Column(Boolean, default=False)  # Whether integrity check passed
    
    # Additional Data
    seb_headers = Column(JSON, nullable=True)  # SEB-specific HTTP headers
    seb_config_data = Column(JSON, nullable=True)  # SEB configuration data
    
    # Relationships
    exam_session = relationship("ExamSession")
    user = relationship("User")
    quiz = relationship("Quiz")


class SEBConfig(TimestampModel):
    """Store SEB configuration templates for exams"""
    
    quiz_id = Column(Integer, ForeignKey("quiz.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    
    # Configuration Details
    config_name = Column(String, nullable=False)
    config_data = Column(JSON, nullable=False)  # Full SEB config in JSON format
    config_key = Column(String, nullable=True)  # Config key (hashed)
    config_key_salt = Column(String, nullable=True)  # Salt for config key
    
    # URL and Download
    config_url = Column(String, nullable=True)  # URL to download config
    config_file_hash = Column(String, nullable=True)  # SHA256 hash of config file
    
    # Settings
    is_active = Column(Boolean, default=True)
    allow_download = Column(Boolean, default=True)
    
    # Relationships
    quiz = relationship("Quiz")
    teacher = relationship("User")


class SEBWhitelist(TimestampModel):
    """Whitelist of allowed SEB versions and configurations"""
    
    # Version Control
    seb_version = Column(String, nullable=False, unique=True)  # e.g., "3.0.0"
    is_allowed = Column(Boolean, default=True)
    is_deprecated = Column(Boolean, default=False)
    deprecation_date = Column(DateTime, nullable=True)
    
    # Integrity Information
    executable_hash = Column(String, nullable=True)  # SHA256 hash of SEB executable
    executable_url = Column(String, nullable=True)  # URL to download SEB
    
    # Notes
    notes = Column(String, nullable=True)
    security_level = Column(String, default="standard")  # standard, high, critical


class SEBViolation(TimestampModel):
    """Track SEB verification failures and violations"""
    
    exam_session_id = Column(Integer, ForeignKey("examsession.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("user.id"), nullable=False)
    quiz_id = Column(Integer, ForeignKey("quiz.id"), nullable=False)
    
    # Violation Details
    violation_type = Column(String, nullable=False)  # e.g., "seb_not_detected", "version_mismatch"
    description = Column(String, nullable=True)
    severity = Column(Integer, default=1)  # 1-5
    
    # Detection Information
    detected_browser = Column(String, nullable=True)  # Browser detected instead
    user_agent = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    
    # Action Taken
    action_taken = Column(String, nullable=True)  # e.g., "access_denied", "warning"
    
    # Relationships
    exam_session = relationship("ExamSession")
    user = relationship("User")
    quiz = relationship("Quiz")
