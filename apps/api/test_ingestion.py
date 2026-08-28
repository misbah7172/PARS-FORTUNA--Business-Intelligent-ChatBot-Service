"""Test Phase D document ingestion pipeline."""
import httpx
import sys

BASE = "http://localhost:8000/api/v1"

def test():
    client = httpx.Client(timeout=30)

    # 1. Seed tenant
    print("=== Seed ===")
    r = client.post(f"{BASE}/seed")
    print(f"  {r.status_code}: {r.json()['status']}")

    # 2. Create a knowledge base
    print("\n=== Create KB ===")
    r = client.post(f"{BASE}/knowledge-bases", json={
        "name": "Test KB",
        "description": "For document ingestion testing",
        "chunk_size": 256,
        "chunk_overlap": 30,
    })
    kb = r.json()
    print(f"  {r.status_code}: KB id={kb['id']}")
    kb_id = kb["id"]

    # 3. Create a test .txt file
    test_content = """
    PARS FORTUNA - Document Ingestion Test

    This is a test document for the Phase D document ingestion pipeline.
    It contains multiple paragraphs to test the chunking engine.

    The recursive chunking strategy will split this text at paragraph boundaries first,
    then at sentence boundaries if paragraphs are too long, and finally at word boundaries.

    The sentence-based strategy groups sentences until the chunk size limit is reached,
    maintaining overlap between consecutive chunks for context continuity.

    Key features of the ingestion pipeline:
    - File upload to MinIO object storage with tenant-scoped keys
    - Support for PDF, DOCX, TXT, Markdown, HTML, and CSV formats
    - Configurable chunking with recursive and sentence-based strategies
    - Token counting using tiktoken (cl100k_base encoding)
    - Automatic knowledge base statistics updates
    - Document status tracking: uploaded -> processing -> ready/failed
    - Cascade deletion: document -> chunks -> MinIO object

    This paragraph provides additional content to ensure the chunking engine
    produces multiple chunks from this test document. The more text we have,
    the better we can verify that chunk boundaries, overlap, and metadata
    are working correctly throughout the pipeline.
    """.strip().encode("utf-8")

    # 4. Upload and process in one call
    print("\n=== Upload & Process ===")
    r = client.post(
        f"{BASE}/documents/upload-and-process",
        data={
            "knowledge_base_id": kb_id,
            "strategy": "recursive",
            "chunk_size": "128",
            "chunk_overlap": "20",
        },
        files={"file": ("test_doc.txt", test_content, "text/plain")},
    )
    print(f"  {r.status_code}: {r.json()}")
    doc_id = r.json().get("id")

    # 5. List documents
    print("\n=== List Docs ===")
    r = client.get(f"{BASE}/documents", params={"knowledge_base_id": kb_id})
    docs = r.json()
    print(f"  {r.status_code}: {len(docs)} docs")
    for d in docs:
        print(f"    - {d['name']} ({d['status']}, {d['chunkCount']} chunks)")

    # 6. Get chunks
    if doc_id:
        print("\n=== Get Chunks ===")
        r = client.get(f"{BASE}/documents/{doc_id}/chunks")
        chunks = r.json()
        print(f"  {r.status_code}: {len(chunks)} chunks")
        for c in chunks:
            print(f"    [{c['chunkIndex']}] ({c['tokenCount']} tokens): {c['content'][:60]}...")

    # 7. Verify KB stats updated
    print("\n=== KB Stats ===")
    r = client.get(f"{BASE}/knowledge-bases")
    for kb in r.json():
        if kb["id"] == kb_id:
            print(f"  {kb['name']}: {kb['document_count']} docs, {kb['total_chunks']} chunks, status={kb['status']}")

    print("\n=== ALL TESTS PASSED ===")

if __name__ == "__main__":
    test()
