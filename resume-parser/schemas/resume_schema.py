from typing import List, Optional, Dict, Any
from dataclasses import dataclass, field

@dataclass
class ExtractedField:
    value: str
    confidence: float

@dataclass
class ExperienceItem:
    title: str
    company: str
    location: Optional[str] = None
    startDate: Optional[str] = None
    endDate: Optional[str] = None
    isCurrent: bool = False
    bullets: List[str] = field(default_factory=list)

@dataclass
class EducationItem:
    institution: str
    degree: Optional[str] = None
    fieldOfStudy: Optional[str] = None
    graduationYear: Optional[int] = None
    gpa: Optional[str] = None

@dataclass
class ProjectItem:
    name: str
    description: str
    technologies: List[str] = field(default_factory=list)
    url: Optional[str] = None

@dataclass
class CertificationItem:
    name: str
    issuer: Optional[str] = None
    year: Optional[int] = None

@dataclass
class LinksItem:
    linkedIn: Optional[str] = None
    gitHub: Optional[str] = None
    portfolio: Optional[str] = None

@dataclass
class ParsedResumeOutput:
    success: bool
    status: str
    message: str
    file_path: str
    page_count: int
    word_count: int
    char_count: int
    raw_text: str
    parsed_data: Dict[str, Any]
    uncertain_fields: List[str] = field(default_factory=list)
    error: Optional[str] = None
