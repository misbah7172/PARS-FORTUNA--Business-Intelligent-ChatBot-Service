"""Tests for Document Loaders and High-Fidelity Table Extraction."""

import io
import pytest
from app.services.loaders import (
    _format_table_as_markdown,
    load_html,
    load_docx,
    load_csv,
    load_txt,
    load_pdf,
    parse_document,
)


def test_format_table_as_markdown():
    """Verify 2D table grid converts to clean GitHub-Flavored Markdown table."""
    raw_table = [
        ["Plan", "Price", "Features"],
        ["Starter", "$29", "5 Chatbots\n100MB Docs"],
        ["Enterprise", "$499", "Custom | Dedicated SLA"],
    ]

    md = _format_table_as_markdown(raw_table)

    assert "| Plan | Price | Features |" in md
    assert "| --- | --- | --- |" in md
    assert "| Starter | $29 | 5 Chatbots 100MB Docs |" in md
    assert "| Enterprise | $499 | Custom \\| Dedicated SLA |" in md


def test_format_empty_table():
    """Verify empty or None table returns empty string."""
    assert _format_table_as_markdown([]) == ""
    assert _format_table_as_markdown([[None, None], [None, None]]) == ""
    assert _format_table_as_markdown([["", " "]]) == ""


def test_load_html_with_table():
    """Verify HTML table elements are converted to Markdown tables in reading order."""
    html_content = b"""
    <html>
      <body>
        <h1>Employee Benefits Guide</h1>
        <p>Review the standard corporate packages below:</p>
        <table>
          <thead>
            <tr><th>Tier</th><th>Annual Days</th><th>Allowance</th></tr>
          </thead>
          <tbody>
            <tr><td>Standard</td><td>20</td><td>$500</td></tr>
            <tr><td>Executive</td><td>30</td><td>$1500</td></tr>
          </tbody>
        </table>
        <p>Contact HR for additional inquiries.</p>
      </body>
    </html>
    """

    parsed = load_html(html_content)

    assert "Employee Benefits Guide" in parsed
    assert "| Tier | Annual Days | Allowance |" in parsed
    assert "| --- | --- | --- |" in parsed
    assert "| Standard | 20 | $500 |" in parsed
    assert "| Executive | 30 | $1500 |" in parsed
    assert "Contact HR for additional inquiries." in parsed


def test_load_docx_with_table():
    """Verify DOCX document paragraphs and tables are extracted in reading order."""
    from docx import Document

    doc = Document()
    doc.add_heading("Project Deliverables", level=1)
    doc.add_paragraph("The technical breakdown is summarized below:")

    # Add 2x2 table
    table = doc.add_table(rows=2, cols=2)
    table.cell(0, 0).text = "Milestone"
    table.cell(0, 1).text = "Delivery Date"
    table.cell(1, 0).text = "MVP Release"
    table.cell(1, 1).text = "Q4 2026"

    doc.add_paragraph("Sign-off required by project owner.")

    buf = io.BytesIO()
    doc.save(buf)
    docx_bytes = buf.getvalue()

    parsed = load_docx(docx_bytes)

    assert "Project Deliverables" in parsed
    assert "The technical breakdown is summarized below:" in parsed
    assert "| Milestone | Delivery Date |" in parsed
    assert "| MVP Release | Q4 2026 |" in parsed
    assert "Sign-off required by project owner." in parsed


def test_load_csv_to_structured_text():
    """Verify CSV rows are converted to key-value row representations."""
    csv_bytes = b"Service,Region,Status\nPostgreSQL,US-East,Active\nQdrant,US-East,Active\n"
    parsed = load_csv(csv_bytes)

    assert "Service: PostgreSQL | Region: US-East | Status: Active" in parsed
    assert "Service: Qdrant | Region: US-East | Status: Active" in parsed


def test_load_txt_encoding():
    """Verify plain text loading handles utf-8 encoding."""
    txt_bytes = "Welcome to PARS FORTUNA AI Service".encode("utf-8")
    assert load_txt(txt_bytes) == "Welcome to PARS FORTUNA AI Service"


def test_load_pdf_corrupt_fallback():
    """Verify corrupted PDF bytes trigger graceful fallback without crashing."""
    corrupt_bytes = b"%PDF-1.4 Corrupted Binary Stream Here"
    result = load_pdf(corrupt_bytes)
    assert isinstance(result, str)  # Should return empty string without raising exception


def test_parse_document_dispatcher():
    """Verify dispatcher routes file types correctly and raises on invalid extension."""
    txt_bytes = b"Hello world"
    assert parse_document(txt_bytes, "txt") == "Hello world"
    assert parse_document(txt_bytes, ".txt") == "Hello world"

    with pytest.raises(ValueError):
        parse_document(txt_bytes, "unsupported_exe")
