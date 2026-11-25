#!/usr/bin/env python3
"""
Hire Flow AI - Production Resume Parsing Service
Extracts high-fidelity structured text and entities from PDF and DOCX resumes.
Supports:
- PyMuPDF (fitz) for PDF documents with layout-aware text block ordering (handles multi-column layouts)
- python-docx for DOCX documents (paragraphs and tables)
- Safe handling of corrupted, empty, scanned, or encrypted documents
- Entity extraction: Candidate Name, Email, Phone, Location, Links, Skills Taxonomy,
  Work Experience, Education, Projects, Certifications
- Uncertainty detection: flags uncertain fields for manual review without hallucination
- Strict JSON output protocol for Node.js IPC
"""

import os
import sys
import json
import re
from typing import Dict, Any, List, Optional, Tuple

# Comprehensive Technology & Professional Skills Taxonomy
SKILLS_TAXONOMY = [
    # Languages
    "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "C", "Go", "Golang",
    "Rust", "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R", "Dart", "MATLAB",
    "SQL", "HTML", "HTML5", "CSS", "CSS3", "Bash", "Shell", "PowerShell",
    # Frontend
    "React", "React.js", "Next.js", "Vue", "Vue.js", "Nuxt.js", "Angular", "Svelte",
    "Tailwind CSS", "Bootstrap", "Material-UI", "Redux", "Zustand", "GraphQL",
    "Webpack", "Vite", "Responsive Design", "WebSockets", "Figma",
    # Backend & Frameworks
    "Node.js", "Express", "Express.js", "NestJS", "FastAPI", "Django", "Flask",
    "Spring", "Spring Boot", "ASP.NET", "Ruby on Rails", "Laravel", "gRPC",
    "RESTful APIs", "REST API", "Microservices", "Serverless",
    # Databases & Caching
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "DynamoDB", "Cassandra",
    "Elasticsearch", "Neo4j", "Firebase", "Supabase", "Prisma", "Mongoose",
    # Cloud & DevOps
    "AWS", "Amazon Web Services", "Azure", "Google Cloud", "GCP", "Docker",
    "Kubernetes", "K8s", "Terraform", "Ansible", "CI/CD", "GitHub Actions",
    "GitLab CI", "Jenkins", "CircleCI", "Linux", "Ubuntu", "Nginx", "Prometheus",
    "Grafana", "Cloudflare",
    # AI / Machine Learning / Data
    "Machine Learning", "Deep Learning", "Artificial Intelligence", "PyTorch",
    "TensorFlow", "Scikit-Learn", "Keras", "Pandas", "NumPy", "OpenCV",
    "Natural Language Processing", "NLP", "LLM", "Generative AI", "LangChain",
    "Hugging Face", "Data Science", "Computer Vision",
    # Software Engineering & Practices
    "Git", "GitHub", "GitLab", "Unit Testing", "Jest", "Vitest", "PyTest",
    "Cypress", "Agile", "Scrum", "Jira", "CI/CD Pipelines", "System Design",
    "Distributed Systems", "Object-Oriented Programming", "OOP", "Design Patterns",
    "OAuth", "JWT", "Cybersecurity", "Penetration Testing"
]

COMMON_TITLES = [
    "Software Engineer", "Senior Software Engineer", "Staff Software Engineer",
    "Lead Engineer", "Full Stack Engineer", "Frontend Engineer", "Backend Engineer",
    "Data Scientist", "Machine Learning Engineer", "DevOps Engineer", "Cloud Architect",
    "System Architect", "Product Manager", "Engineering Manager", "Technical Lead",
    "Quality Assurance Engineer", "QA Engineer", "Mobile Developer", "iOS Developer",
    "Android Developer", "Security Engineer", "Data Engineer", "Intern", "Research Assistant"
]

DEGREE_NAMES = [
    "Bachelor of Science", "B.S.", "BS", "Bachelor of Arts", "B.A.", "BA",
    "Bachelor of Engineering", "B.E.", "B.Tech", "Bachelor",
    "Master of Science", "M.S.", "MS", "Master of Arts", "M.A.", "MA",
    "Master of Business Administration", "MBA", "M.Tech", "Master",
    "Doctor of Philosophy", "Ph.D.", "PhD", "Doctorate",
    "Associate of Science", "Associate Degree"
]

def extract_text_from_pdf(file_path: str) -> Dict[str, Any]:
    """
    Extracts text from PDF using PyMuPDF (fitz) with layout-aware block sorting
    to avoid column interleaving in multi-column layouts.
    """
    try:
        import fitz
    except ImportError:
        raise ImportError("PyMuPDF is not installed. Install via `pip install pymupdf`")

    try:
        doc = fitz.open(file_path)
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to open PDF document: {str(e)}",
            "is_corrupted": True
        }

    if doc.is_encrypted:
        try:
            # Attempt decryption with empty password
            if not doc.authenticate(""):
                return {
                    "success": False,
                    "error": "PDF is password protected and cannot be read",
                    "is_encrypted": True
                }
        except Exception:
            return {
                "success": False,
                "error": "Encrypted PDF file cannot be opened",
                "is_encrypted": True
            }

    page_count = len(doc)
    if page_count == 0:
        return {
            "success": False,
            "error": "PDF contains zero pages",
            "is_empty": True
        }

    pages_data = []
    full_text_blocks = []

    for page_idx, page in enumerate(doc):
        # Extract blocks: (x0, y0, x1, y1, text, block_no, block_type)
        # block_type 0 is text, 1 is image
        blocks = page.get_text("blocks")
        # Sort blocks by y0 (top to bottom), then x0 (left to right) for multi-column resumes
        text_blocks = [b for b in blocks if b[6] == 0 and b[4].strip()]
        text_blocks.sort(key=lambda b: (round(b[1] / 20) * 20, b[0]))

        page_str = "\n".join(b[4].strip() for b in text_blocks)
        pages_data.append({
            "page": page_idx + 1,
            "text": page_str,
            "word_count": len(page_str.split())
        })
        full_text_blocks.append(page_str)

    raw_text = "\n\n".join(full_text_blocks).strip()
    metadata = {}
    if doc.metadata:
        metadata = {
            "title": doc.metadata.get("title") or "",
            "author": doc.metadata.get("author") or "",
            "subject": doc.metadata.get("subject") or "",
            "creator": doc.metadata.get("creator") or ""
        }

    return {
        "success": True,
        "format": "pdf",
        "page_count": page_count,
        "pages": pages_data,
        "raw_text": raw_text,
        "metadata": metadata
    }

def extract_text_from_docx(file_path: str) -> Dict[str, Any]:
    """
    Extracts text from DOCX using python-docx, including paragraphs and tables.
    """
    try:
        import docx
    except ImportError:
        raise ImportError("python-docx is not installed. Install via `pip install python-docx`")

    try:
        doc = docx.Document(file_path)
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to open DOCX document: {str(e)}",
            "is_corrupted": True
        }

    lines = []
    # 1. Paragraphs
    for p in doc.paragraphs:
        txt = p.text.strip()
        if txt:
            lines.append(txt)

    # 2. Tables (resumes often put skills, contact, or experience in tables)
    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                lines.append(" | ".join(row_cells))

    raw_text = "\n".join(lines).strip()
    metadata = {}
    if hasattr(doc, "core_properties") and doc.core_properties:
        metadata = {
            "title": doc.core_properties.title or "",
            "author": doc.core_properties.author or ""
        }

    return {
        "success": True,
        "format": "docx",
        "page_count": max(1, round(len(raw_text.split()) / 400)),
        "raw_text": raw_text,
        "metadata": metadata
    }

def extract_contact_info(raw_text: str, author_meta: str = "") -> Tuple[Dict[str, Any], List[str]]:
    """
    Extracts Candidate Name, Email, Phone, Location, and Social/Portfolio links.
    Returns (contact_dict, uncertain_fields_list).
    """
    uncertain_fields = []
    lines = [line.strip() for line in raw_text.split("\n") if line.strip()]

    # 1. Email Extraction
    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    emails = re.findall(email_pattern, raw_text)
    detected_email = ""
    email_conf = 0.0
    if emails:
        detected_email = emails[0].strip(".,;")
        email_conf = 0.95
    else:
        uncertain_fields.append("email")

    # 2. Phone Extraction
    phone_pattern = r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
    phones = re.findall(phone_pattern, raw_text)
    # Filter valid match
    detected_phone = ""
    phone_conf = 0.0
    for match in re.finditer(phone_pattern, raw_text):
        candidate_phone = match.group(0).strip(".,;")
        # Check digit count
        digits = re.sub(r'\D', '', candidate_phone)
        if 9 <= len(digits) <= 15:
            detected_phone = candidate_phone
            phone_conf = 0.9
            break
    if not detected_phone:
        uncertain_fields.append("phone")

    # 3. Links Extraction (LinkedIn, GitHub, Portfolio)
    linkedin_match = re.search(r'(https?://)?(www\.)?linkedin\.com/in/([a-zA-Z0-9_-]+)', raw_text, re.IGNORECASE)
    github_match = re.search(r'(https?://)?(www\.)?github\.com/([a-zA-Z0-9_-]+)', raw_text, re.IGNORECASE)
    portfolio_match = re.search(r'(https?://)?(www\.)?([a-zA-Z0-9-]+\.(?:dev|io|me|tech|com|co|net|org))(/[^\s]*)?', raw_text, re.IGNORECASE)

    detected_linkedin = linkedin_match.group(0) if linkedin_match else ""
    detected_github = github_match.group(0) if github_match else ""
    detected_portfolio = ""
    if portfolio_match:
        cand_url = portfolio_match.group(0)
        if "linkedin.com" not in cand_url and "github.com" not in cand_url:
            detected_portfolio = cand_url

    # 4. Location Extraction
    location_pattern = r'\b([A-Z][a-zA-Z\s.-]+),\s*([A-Z]{2}|[A-Z][a-zA-Z]+)\b'
    location_match = re.search(location_pattern, "\n".join(lines[:15]))
    detected_location = ""
    location_conf = 0.0
    if location_match:
        loc_str = location_match.group(0).strip()
        # Filter out false positives
        if not any(kw in loc_str.lower() for kw in ["curriculum", "resume", "university", "college", "experience"]):
            detected_location = loc_str
            location_conf = 0.85
    if not detected_location:
        uncertain_fields.append("location")

    # 5. Name Extraction (Smart Heuristics)
    detected_name = ""
    name_conf = 0.0
    blacklist_words = {
        "resume", "curriculum", "vitae", "cv", "page", "email", "phone",
        "contact", "profile", "summary", "experience", "education", "skills",
        "portfolio", "developer", "engineer", "software", "senior", "lead", "junior"
    }

    # Inspect the first 5 lines
    for line in lines[:5]:
        cleaned_line = re.sub(r'[^a-zA-Z\s]', '', line).strip()
        words = cleaned_line.split()
        if 2 <= len(words) <= 4:
            # Check if all words are title-cased and not in blacklist
            if all(w.istitle() and w.lower() not in blacklist_words for w in words):
                detected_name = cleaned_line
                name_conf = 0.9
                break

    # If not found, check author metadata
    if not detected_name and author_meta:
        cleaned_author = re.sub(r'[^a-zA-Z\s]', '', author_meta).strip()
        auth_words = cleaned_author.split()
        if 2 <= len(auth_words) <= 4 and all(w.istitle() for w in auth_words):
            detected_name = cleaned_author
            name_conf = 0.7

    if not detected_name and lines:
        # Fallback to first line if reasonably short
        candidate_first = re.sub(r'[^a-zA-Z\s]', '', lines[0]).strip()
        if 2 <= len(candidate_first.split()) <= 4:
            detected_name = candidate_first
            name_conf = 0.4
            uncertain_fields.append("name")
        else:
            uncertain_fields.append("name")
    elif name_conf < 0.7:
        uncertain_fields.append("name")

    return {
        "name": {"value": detected_name, "confidence": name_conf},
        "email": {"value": detected_email, "confidence": email_conf},
        "phone": {"value": detected_phone, "confidence": phone_conf},
        "location": {"value": detected_location, "confidence": location_conf},
        "links": {
            "linkedIn": detected_linkedin,
            "gitHub": detected_github,
            "portfolio": detected_portfolio
        }
    }, uncertain_fields

def extract_skills(raw_text: str) -> List[str]:
    """
    Extracts technical and professional skills using boundaries and aliases.
    """
    found_skills = set()
    text_lower = raw_text.lower()

    for skill in SKILLS_TAXONOMY:
        # Construct boundary pattern
        escaped = re.escape(skill.lower())
        pattern = r'(?<![a-zA-Z0-9])' + escaped + r'(?![a-zA-Z0-9])'
        if re.search(pattern, text_lower):
            # Normalize casing from taxonomy
            found_skills.add(skill)

    # Sort alphabetically
    return sorted(list(found_skills))

def extract_sections(raw_text: str) -> Dict[str, str]:
    """
    Identifies common section boundaries in resumes.
    """
    section_patterns = {
        "experience": r'(?i)^(?:work\s+experience|professional\s+experience|employment\s+history|experience|career\s+history)\b',
        "education": r'(?i)^(?:education|academic\s+background|academics|qualifications)\b',
        "skills": r'(?i)^(?:technical\s+skills|core\s+competencies|technologies|skills\s*(?:&|and)\s*tools|skills)\b',
        "projects": r'(?i)^(?:key\s+projects|personal\s+projects|technical\s+projects|projects)\b',
        "certifications": r'(?i)^(?:certifications|licenses\s*(?:&|and)\s*certifications|credentials|certificates)\b',
        "summary": r'(?i)^(?:professional\s+summary|summary|profile|about\s+me|objective)\b'
    }

    lines = raw_text.split("\n")
    sections: Dict[str, List[str]] = {k: [] for k in section_patterns}
    current_sec = "header"

    for line in lines:
        trimmed = line.strip()
        matched_sec = None
        for sec_key, pattern in section_patterns.items():
            if re.match(pattern, trimmed):
                matched_sec = sec_key
                break

        if matched_sec:
            current_sec = matched_sec
        elif current_sec != "header":
            sections[current_sec].append(line)

    return {k: "\n".join(v).strip() for k, v in sections.items()}

def extract_education(raw_text: str, edu_section_text: str) -> List[Dict[str, Any]]:
    """
    Extracts academic degrees, institutions, and graduation years.
    """
    target_text = edu_section_text if edu_section_text.strip() else raw_text
    lines = [l.strip() for l in target_text.split("\n") if l.strip()]

    institutions_keywords = [
        "University", "College", "Institute", "Polytechnic", "School of", "Academy"
    ]

    education_records = []
    current_edu: Dict[str, Any] = {}

    for line in lines:
        # Detect institution
        is_inst = any(re.search(r'\b' + re.escape(kw) + r'\b', line, re.IGNORECASE) for kw in institutions_keywords)
        if is_inst:
            if current_edu and current_edu.get("institution"):
                education_records.append(current_edu)
                current_edu = {}
            current_edu["institution"] = line

        # Detect degree
        for d in DEGREE_NAMES:
            if re.search(r'\b' + re.escape(d) + r'\b', line, re.IGNORECASE):
                current_edu["degree"] = d
                break

        # Detect graduation year
        year_match = re.search(r'\b(19\d{2}|20\d{2})\b', line)
        if year_match:
            try:
                current_edu["graduationYear"] = int(year_match.group(1))
            except ValueError:
                pass

        # Detect GPA
        gpa_match = re.search(r'(?i)\bgpa[:\s]+([0-4]\.\d{1,2}|[0-9]{1,2}\.?\d?%?)', line)
        if gpa_match:
            current_edu["gpa"] = gpa_match.group(1)

    if current_edu and (current_edu.get("institution") or current_edu.get("degree")):
        education_records.append(current_edu)

    return education_records

def extract_experience(raw_text: str, exp_section_text: str) -> List[Dict[str, Any]]:
    """
    Extracts work experience: job title, company, dates, and bullet descriptions.
    """
    target_text = exp_section_text if exp_section_text.strip() else raw_text
    lines = [l.strip() for l in target_text.split("\n") if l.strip()]

    date_range_pattern = r'((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4})\s*[-–—to]+\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4}|Present|Current)'

    experiences = []
    current_exp: Optional[Dict[str, Any]] = None

    for line in lines:
        date_match = re.search(date_range_pattern, line, re.IGNORECASE)
        if date_match:
            if current_exp and current_exp.get("title"):
                experiences.append(current_exp)

            start_d = date_match.group(1).strip()
            end_d = date_match.group(2).strip()
            is_curr = "present" in end_d.lower() or "current" in end_d.lower()

            # The rest of the line or previous line might be Title/Company
            remaining_text = re.sub(date_range_pattern, '', line, flags=re.IGNORECASE).strip(" |-,–—")

            title = remaining_text if remaining_text else "Professional Role"
            company = ""
            for sep in [" - ", " – ", " — ", " at ", " @ ", " | "]:
                if sep in title:
                    parts = title.split(sep, 1)
                    title = parts[0].strip()
                    company = parts[1].strip()
                    break

            current_exp = {
                "title": title,
                "company": company,
                "startDate": start_d,
                "endDate": end_d,
                "isCurrent": is_curr,
                "bullets": []
            }
        elif current_exp is not None:
            # Bullet point or description
            if line.startswith(("-", "•", "*", "–")) or len(line) > 20:
                bullet = line.lstrip("-•*– ").strip()
                if bullet:
                    current_exp["bullets"].append(bullet)
            elif not current_exp.get("company") and len(line) < 60:
                current_exp["company"] = line

    if current_exp and (current_exp.get("title") or current_exp.get("company")):
        experiences.append(current_exp)

    return experiences

def extract_projects(projects_section_text: str) -> List[Dict[str, Any]]:
    """
    Extracts projects mentioned in the Projects section.
    """
    if not projects_section_text.strip():
        return []

    lines = [l.strip() for l in projects_section_text.split("\n") if l.strip()]
    projects = []
    current_proj: Optional[Dict[str, Any]] = None

    for line in lines:
        if line.startswith(("-", "•", "*")):
            if current_proj:
                current_proj["description"] += " " + line.lstrip("-•* ").strip()
        elif len(line) < 60 and not line.endswith("."):
            if current_proj:
                projects.append(current_proj)
            current_proj = {
                "name": line,
                "description": "",
                "technologies": []
            }
        elif current_proj:
            current_proj["description"] += " " + line

    if current_proj:
        projects.append(current_proj)

    return projects

def extract_certifications(cert_section_text: str, raw_text: str) -> List[Dict[str, Any]]:
    """
    Extracts certifications and credentials.
    """
    common_certs = [
        "AWS Certified Solutions Architect", "AWS Certified Developer",
        "Google Cloud Certified", "Azure Solutions Architect", "CKA",
        "Certified Kubernetes Administrator", "CISSP", "PMP", "CompTIA Security+",
        "Certified Scrum Master", "CSM"
    ]
    target_text = cert_section_text if cert_section_text.strip() else raw_text
    certs = []

    for cert in common_certs:
        if re.search(r'\b' + re.escape(cert) + r'\b', target_text, re.IGNORECASE):
            certs.append({
                "name": cert,
                "issuer": "Verified Authority"
            })

    return certs

def parse_document(file_path: str) -> Dict[str, Any]:
    """
    Main entry point: orchestrates file extraction, sectioning, entity extraction,
    and returns a normalized JSON payload for Node.js.
    """
    if not os.path.exists(file_path):
        return {
            "success": False,
            "status": "failed",
            "error": f"File does not exist: {file_path}"
        }

    file_size = os.path.getsize(file_path)
    if file_size == 0:
        return {
            "success": False,
            "status": "failed",
            "error": "Uploaded document is 0 bytes (empty file)"
        }

    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".pdf":
        result = extract_text_from_pdf(file_path)
    elif ext in [".docx", ".doc"]:
        result = extract_text_from_docx(file_path)
    else:
        return {
            "success": False,
            "status": "failed",
            "error": f"Unsupported file extension: {ext}. Permitted formats are PDF and DOCX."
        }

    if not result.get("success"):
        return {
            "success": False,
            "status": "failed",
            "error": result.get("error", "Failed to extract text from document")
        }

    raw_text = result.get("raw_text", "").strip()
    word_count = len(raw_text.split())

    # Detect unreadable, scanned, or empty documents
    if word_count < 15:
        return {
            "success": True,
            "status": "manual_review_required",
            "message": "Document contains insufficient readable text (< 15 words). Likely a scanned image, non-searchable PDF, or unformatted file.",
            "file_path": file_path,
            "filename": os.path.basename(file_path),
            "raw_text": raw_text,
            "word_count": word_count,
            "page_count": result.get("page_count", 1),
            "uncertain_fields": ["name", "email", "phone", "skills", "experience", "education"],
            "parsed_data": {
                "name": {"value": "", "confidence": 0.0},
                "email": {"value": "", "confidence": 0.0},
                "phone": {"value": "", "confidence": 0.0},
                "location": {"value": "", "confidence": 0.0},
                "skills": [],
                "experience": [],
                "education": [],
                "projects": [],
                "certifications": [],
                "links": {"linkedIn": "", "gitHub": "", "portfolio": ""}
            }
        }

    author_meta = result.get("metadata", {}).get("author", "")
    contact_data, uncertain_contact = extract_contact_info(raw_text, author_meta)
    sections = extract_sections(raw_text)
    skills = extract_skills(raw_text)
    education = extract_education(raw_text, sections.get("education", ""))
    experience = extract_experience(raw_text, sections.get("experience", ""))
    projects = extract_projects(sections.get("projects", ""))
    certifications = extract_certifications(sections.get("certifications", ""), raw_text)

    uncertain_fields = list(uncertain_contact)
    if not skills:
        uncertain_fields.append("skills")
    if not education:
        uncertain_fields.append("education")
    if not experience:
        uncertain_fields.append("experience")

    parsed_data = {
        "name": contact_data["name"],
        "email": contact_data["email"],
        "phone": contact_data["phone"],
        "location": contact_data["location"],
        "skills": skills,
        "experience": experience,
        "education": education,
        "projects": projects,
        "certifications": certifications,
        "links": contact_data["links"]
    }

    status = "completed"
    if len(uncertain_fields) >= 3 or not contact_data["name"]["value"] or not contact_data["email"]["value"]:
        status = "manual_review_required"

    return {
        "success": True,
        "status": status,
        "file_path": file_path,
        "filename": os.path.basename(file_path),
        "page_count": result.get("page_count", 1),
        "word_count": word_count,
        "char_count": len(raw_text),
        "uncertain_fields": uncertain_fields,
        "raw_text": raw_text,
        "parsed_data": parsed_data
    }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({
            "service": "Hire Flow AI Resume Parsing Engine",
            "version": "2.0.0",
            "status": "active",
            "supported": [".pdf", ".docx"]
        }))
        sys.exit(0)

    target_file = sys.argv[1]
    res = parse_document(target_file)
    print(json.dumps(res, indent=2))
