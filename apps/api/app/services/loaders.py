"""Document loaders — parse various file formats into text with structured Markdown tables."""

from __future__ import annotations
import io
import csv
import logging
import chardet
from typing import Optional, List

logger = logging.getLogger("pars_fortuna.loaders")


def _format_table_as_markdown(table: list[list[Optional[str]]]) -> str:
    """Format a 2D table grid into a clean, LLM-optimized Markdown table.

    Handles:
      - Empty or None cells (converted to empty strings)
      - Embedded newlines inside cells (collapsed into single spaces)
      - Literal pipe symbols '|' (escaped as '\\|')
      - Non-uniform row lengths (padded to maximum column count)
    """
    if not table or not any(table):
        return ""

    cleaned_rows: list[list[str]] = []
    for row in table:
        cleaned_row = [
            (str(cell).strip().replace("\n", " ").replace("|", "\\|") if cell is not None else "")
            for cell in row
        ]
        # Ignore completely empty rows
        if any(cell for cell in cleaned_row):
            cleaned_rows.append(cleaned_row)

    if not cleaned_rows:
        return ""

    num_cols = max(len(row) for row in cleaned_rows)
    # Pad all rows to uniform column length
    padded_rows = [row + [""] * (num_cols - len(row)) for row in cleaned_rows]

    headers = padded_rows[0]
    separators = ["---"] * num_cols

    lines = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join(separators) + " |",
    ]

    for row in padded_rows[1:]:
        lines.append("| " + " | ".join(row) + " |")

    return "\n".join(lines)


def load_pdf(content: bytes) -> str:
    """Extract text from PDF bytes using pdfplumber with intelligent table extraction.

    Preserves structured data (pricing grids, financial tables, schedules) as Markdown tables
    embedded in true reading order. Falls back to PyPDF2 if pdfplumber fails.
    """
    try:
        import pdfplumber

        pages_text: list[str] = []
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            for page in pdf.pages:
                tables = page.find_tables()
                if not tables:
                    text = page.extract_text()
                    if text and text.strip():
                        pages_text.append(text.strip())
                    continue

                # Sort tables top-to-bottom by vertical position
                sorted_tables = sorted(tables, key=lambda t: t.bbox[1])
                page_parts: list[str] = []
                y_cursor = 0.0

                for t in sorted_tables:
                    top_y = t.bbox[1]
                    bottom_y = t.bbox[3]

                    # Extract text slice above this table
                    if top_y > y_cursor:
                        try:
                            crop = page.crop((0, y_cursor, page.width, min(top_y, page.height)))
                            slice_text = crop.extract_text()
                            if slice_text and slice_text.strip():
                                page_parts.append(slice_text.strip())
                        except Exception as e:
                            logger.debug(f"Slice crop above table skipped: {e}")

                    # Extract and format the table grid into Markdown
                    try:
                        raw_table = t.extract()
                        md_table = _format_table_as_markdown(raw_table)
                        if md_table:
                            page_parts.append(md_table)
                    except Exception as e:
                        logger.warning(f"Table formatting error: {e}")

                    y_cursor = max(y_cursor, bottom_y)

                # Extract any remaining text slice below the last table
                if y_cursor < page.height:
                    try:
                        crop = page.crop((0, y_cursor, page.width, page.height))
                        remaining_text = crop.extract_text()
                        if remaining_text and remaining_text.strip():
                            page_parts.append(remaining_text.strip())
                    except Exception as e:
                        logger.debug(f"Slice crop below table skipped: {e}")

                if page_parts:
                    pages_text.append("\n\n".join(page_parts))

        if pages_text:
            return "\n\n".join(pages_text)

    except Exception as e:
        logger.warning(f"pdfplumber extraction encountered error ({e}), falling back to PyPDF2")

    return _fallback_pypdf2(content)


def _fallback_pypdf2(content: bytes) -> str:
    """Fallback text extractor using PyPDF2."""
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader(io.BytesIO(content))
        pages = []
        for page in reader.pages:
            text = page.extract_text()
            if text and text.strip():
                pages.append(text.strip())
        return "\n\n".join(pages)
    except Exception as e:
        logger.error(f"PyPDF2 fallback also failed: {e}")
        return ""


def load_docx(content: bytes) -> str:
    """Extract text and structured tables from DOCX bytes in reading order."""
    from docx import Document as DocxDocument
    from docx.table import Table as DocxTable
    from docx.text.paragraph import Paragraph as DocxParagraph

    doc = DocxDocument(io.BytesIO(content))
    parts: list[str] = []

    try:
        # Traverse body elements in document order
        for element in doc.element.body:
            tag = element.tag.lower()
            if tag.endswith("p"):
                p = DocxParagraph(element, doc)
                if p.text and p.text.strip():
                    parts.append(p.text.strip())
            elif tag.endswith("tbl"):
                tbl = DocxTable(element, doc)
                table_grid = []
                for row in tbl.rows:
                    table_grid.append([cell.text.strip() for cell in row.cells])
                md_table = _format_table_as_markdown(table_grid)
                if md_table:
                    parts.append(md_table)
    except Exception as e:
        logger.warning(f"DOCX element traversal encountered error: {e}")

    # Fallback if body iteration produced no content
    if not parts:
        for p in doc.paragraphs:
            if p.text and p.text.strip():
                parts.append(p.text.strip())
        for tbl in doc.tables:
            table_grid = [[cell.text.strip() for cell in row.cells] for row in tbl.rows]
            md_table = _format_table_as_markdown(table_grid)
            if md_table:
                parts.append(md_table)

    return "\n\n".join(parts)


def load_txt(content: bytes) -> str:
    """Decode and return plain text with automatic encoding detection."""
    detected = chardet.detect(content)
    encoding = detected.get("encoding", "utf-8") or "utf-8"
    return content.decode(encoding, errors="replace")


def load_markdown(content: bytes) -> str:
    """Load markdown as plain text (preserves structure)."""
    return load_txt(content)


def load_html(content: bytes) -> str:
    """Extract text from HTML, converting <table> tags into Markdown tables."""
    from bs4 import BeautifulSoup
    detected = chardet.detect(content)
    encoding = detected.get("encoding", "utf-8") or "utf-8"
    html_str = content.decode(encoding, errors="replace")
    soup = BeautifulSoup(html_str, "lxml")

    # Remove non-content tags
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        tag.decompose()

    # Convert HTML tables to Markdown tables in place
    for table in soup.find_all("table"):
        table_rows = []
        for tr in table.find_all("tr"):
            cells = [td.get_text(strip=True) for td in tr.find_all(["th", "td"])]
            if any(cells):
                table_rows.append(cells)
        if table_rows:
            md_table = _format_table_as_markdown(table_rows)
            table.replace_with(f"\n\n{md_table}\n\n")

    text = soup.get_text(separator="\n", strip=True)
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
    """Parse document bytes into clean text.
    
    Args:
        content: Raw file bytes
        file_type: File extension (pdf, docx, txt, md, html, csv)
        
    Returns:
        Extracted plain text with structured Markdown tables
    """
    clean_type = file_type.lower().lstrip(".")
    loader = LOADERS.get(clean_type)
    if not loader:
        raise ValueError(f"No document loader registered for file type: {file_type}")
    return loader(content)
