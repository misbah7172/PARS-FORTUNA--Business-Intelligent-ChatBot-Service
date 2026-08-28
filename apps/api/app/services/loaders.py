"""Document loaders — parse various file formats into plain text."""

from __future__ import annotations
import io
import csv
import chardet
from pathlib import Path


def load_pdf(content: bytes) -> str:
    """Extract text from PDF bytes."""
    from PyPDF2 import PdfReader
    reader = PdfReader(io.BytesIO(content))
    pages = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            pages.append(text.strip())
    return "\n\n".join(pages)


def load_docx(content: bytes) -> str:
    """Extract text from DOCX bytes."""
    from docx import Document as DocxDocument
    doc = DocxDocument(io.BytesIO(content))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n\n".join(paragraphs)


def load_txt(content: bytes) -> str:
    """Decode and return plain text."""
    detected = chardet.detect(content)
    encoding = detected.get("encoding", "utf-8") or "utf-8"
    return content.decode(encoding, errors="replace")


def load_markdown(content: bytes) -> str:
    """Load markdown as plain text (preserves structure)."""
    return load_txt(content)


def load_html(content: bytes) -> str:
    """Extract text from HTML, stripping tags."""
    from bs4 import BeautifulSoup
    detected = chardet.detect(content)
    encoding = detected.get("encoding", "utf-8") or "utf-8"
    html_str = content.decode(encoding, errors="replace")
    soup = BeautifulSoup(html_str, "lxml")
    # Remove script/style tags
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    text = soup.get_text(separator="\n", strip=True)
    # Collapse multiple blank lines
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return "\n\n".join(lines)


def load_csv(content: bytes) -> str:
    """Convert CSV to readable text rows."""
    detected = chardet.detect(content)
    encoding = detected.get("encoding", "utf-8") or "utf-8"
    text = content.decode(encoding, errors="replace")
    reader = csv.reader(io.StringIO(text))
    rows = list(reader)
    if not rows:
        return ""
    header = rows[0]
    lines = []
    for row in rows[1:]:
        pairs = [f"{h}: {v}" for h, v in zip(header, row) if v.strip()]
        lines.append(" | ".join(pairs))
    return "\n".join(lines)


# ── Dispatcher ──

LOADERS = {
    "pdf": load_pdf,
    "docx": load_docx,
    "txt": load_txt,
    "md": load_markdown,
    "markdown": load_markdown,
    "html": load_html,
    "htm": load_html,
    "csv": load_csv,
}


def parse_document(content: bytes, file_type: str) -> str:
    """
    Parse document bytes into plain text.
    
    Args:
        content: Raw file bytes
        file_type: File extension (pdf, docx, txt, md, html, csv)
        
    Returns:
        Extracted plain text
        
    Raises:
        ValueError: If file type is unsupported
    """
    loader = LOADERS.get(file_type.lower())
    if not loader:
        raise ValueError(f"Unsupported file type: {file_type}. Supported: {list(LOADERS.keys())}")
    return loader(content)
