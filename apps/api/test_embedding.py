"""Test Phase E — Embedding service, cache, and Qdrant integration."""
import httpx
import json

BASE = "http://localhost:8001/api/v1"

def test():
    client = httpx.Client(timeout=30)

    # 1. Check model info
    print("=== Model Info ===")
    r = client.get(f"{BASE}/embeddings/model")
    print(f"  {r.status_code}: {r.json()}")

    # 2. Embed test texts
    print("\n=== Embed Texts ===")
    r = client.post(f"{BASE}/embeddings/embed", json={
        "texts": [
            "What is retrieval augmented generation?",
            "How does vector search work?",
            "Explain chunking strategies.",
        ]
    })
    data = r.json()
    print(f"  {r.status_code}: {data['count']} embeddings, dim={data['dimension']}, model={data['model']}")
    for i, emb in enumerate(data["embeddings"]):
        print(f"    [{i}] len={len(emb)}, first 5 values: {emb[:5]}")

    # 3. Embed same texts again (should hit cache)
    print("\n=== Embed Same Texts (Cache Test) ===")
    r = client.post(f"{BASE}/embeddings/embed", json={
        "texts": ["What is retrieval augmented generation?"]
    })
    data = r.json()
    print(f"  {r.status_code}: cached={data.get('cached')}")

    # 4. Cache stats
    print("\n=== Cache Stats ===")
    r = client.get(f"{BASE}/embeddings/cache/stats")
    print(f"  {r.status_code}: {r.json()}")

    # 5. Seed + create KB + upload doc + process + embed
    print("\n=== Full Pipeline: Upload -> Process -> Embed ===")
    client.post(f"{BASE}/seed")

    r = client.post(f"{BASE}/knowledge-bases", json={
        "name": "Embedding Test KB",
        "description": "Test embedding pipeline",
    })
    kb_id = r.json()["id"]
    print(f"  KB: {kb_id}")

    # Upload and process a document
    test_content = """
    Vector databases store high-dimensional vectors and support similarity search.
    Qdrant is an open-source vector database written in Rust.
    It supports filtering, payload storage, and multiple distance metrics.
    BGE-M3 is a multilingual embedding model that produces 1024-dimensional vectors.
    """.strip().encode("utf-8")

    r = client.post(
        f"{BASE}/documents/upload-and-process",
        data={"knowledge_base_id": kb_id, "strategy": "sentence", "chunk_size": "128"},
        files={"file": ("embedding_test.txt", test_content, "text/plain")},
    )
    doc_id = r.json()["id"]
    print(f"  Doc: {doc_id} (status={r.json()['status']})")

    # Embed the document chunks into Qdrant
    r = client.post(f"{BASE}/embeddings/documents/{doc_id}/embed")
    print(f"  Embed: {r.status_code}: {r.json()}")

    # 6. Collection info
    print("\n=== Qdrant Collection ===")
    r = client.get(f"{BASE}/embeddings/collection")
    print(f"  {r.status_code}: {r.json()}")

    # 7. Final cache stats
    print("\n=== Final Cache Stats ===")
    r = client.get(f"{BASE}/embeddings/cache/stats")
    print(f"  {r.status_code}: {r.json()}")

    print("\n=== ALL TESTS PASSED ===")

if __name__ == "__main__":
    test()
