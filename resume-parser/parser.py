#!/usr/bin/env python3
"""
Hire Flow AI - Resume Parser Service
Extracts text and structural metadata from PDF and DOCX resume documents.
Uses PyMuPDF (fitz) for PDF and python-docx for DOCX files.
Outputs standardized JSON with clean raw text, section boundaries, and metadata.
"""

import os
import sys
import json
import re
from typing import Dict, Any, List

def extract_text_from_pdf(file_path: str) -> Dict[str, Any]:
    try:
        import fitz  # PyMuPDF
    except ImportError:
        raise ImportError("PyMuPDF is not installed. Run `pip install pymupdf`")

    doc = fitz.open(file_path)
    full_text = []
    pages_data = []

    for page_idx, page in enumerate(doc):
        page_text = page.get_text("text")
        full_text.append(page_text)
        pages_data.append({
            "page": page_idx + 1,
            "text": page_text.strip(),
            "word_count": len(page_text.split())
        })

    raw_text = "\n\n".join(full_text).strip()
    return {
        "format": "pdf",
        "page_count": len(doc),
        "pages": pages_data,
        "raw_text": raw_text,
        "metadata": doc.metadata
    }

def extract_text_from_docx(file_path: str) -> Dict[str, Any]:
    try:
        import docx
    except ImportError:
        raise ImportError("python-docx is not installed. Run `pip install python-docx`")

    doc = docx.Document(file_path)
    paragraphs = []
    for p in doc.paragraphs:
        if p.text.strip():
            paragraphs.append(p.text.strip())

    raw_text = "\n".join(paragraphs).strip()
    return {
        "format": "docx",
        "paragraphs_count": len(paragraphs),
        "raw_text": raw_text,
        "metadata": {
            "title": doc.core_properties.title or "",
            "author": doc.core_properties.author or ""
        }
    }

def parse_resume(file_path: str) -> Dict[str, Any]:
    if not os.path.exists(file_path):
        return {
            "success": False,
            "error": f"File not found: {file_path}"
        }

    ext = os.path.splitext(file_path)[1].lower()
    try:
        if ext == ".pdf":
            extracted = extract_text_from_pdf(file_path)
        elif ext in [".docx", ".doc"]:
            extracted = extract_text_from_docx(file_path)
        else:
            return {
                "success": False,
                "error": f"Unsupported file extension: {ext}. Expected .pdf or .docx"
            }

        raw_text = extracted.get("raw_text", "")
        # Basic email and phone pattern discovery for sanity check
        email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
        phone_pattern = r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'

        emails = list(set(re.findall(email_pattern, raw_text)))
        phones = list(set(re.findall(phone_pattern, raw_text)))

        return {
            "success": True,
            "file_path": file_path,
            "filename": os.path.basename(file_path),
            "detected_emails": emails,
            "detected_phones": phones,
            "char_count": len(raw_text),
            "word_count": len(raw_text.split()),
            "details": extracted
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({
            "service": "Hire Flow AI Resume Parser",
            "version": "1.0.0",
            "status": "ready",
            "supported_formats": [".pdf", ".docx"]
        }, indent=2))
        sys.exit(0)

    target_file = sys.argv[1]
    result = parse_resume(target_file)
    print(json.dumps(result, indent=2))
