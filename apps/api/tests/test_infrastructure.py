"""Tests for cloud infrastructure client singletons and configuration fallbacks."""

import pytest
from unittest.mock import patch, MagicMock
from minio.error import S3Error

import app.infrastructure.qdrant_client as qdrant_mod
import app.infrastructure.redis_client as redis_mod
import app.infrastructure.minio_client as minio_mod
from app.config import settings


@pytest.fixture(autouse=True)
def reset_singletons():
    """Reset infrastructure client singletons between tests."""
    qdrant_mod._client = None
    redis_mod._pool = None
    minio_mod._client = None
    yield
    qdrant_mod._client = None
    redis_mod._pool = None
    minio_mod._client = None


def test_qdrant_client_local_fallback():
    """Verify Qdrant client falls back to host and port when qdrant_url is None."""
    with patch.object(settings, "qdrant_url", None), \
         patch.object(settings, "qdrant_host", "localhost"), \
         patch.object(settings, "qdrant_port", 6333), \
         patch("app.infrastructure.qdrant_client.QdrantClient") as mock_qdrant:
        
        client = qdrant_mod.get_qdrant_client()
        mock_qdrant.assert_called_once_with(
            host="localhost",
            port=6333,
            grpc_port=settings.qdrant_grpc_port,
            prefer_grpc=False,
            timeout=settings.qdrant_timeout,
        )
        assert client == mock_qdrant.return_value


def test_qdrant_client_cloud_config():
    """Verify Qdrant client connects via cloud URL and API key when configured."""
    cloud_url = "https://xyz-test.cloud.qdrant.io:6333"
    api_key = "test-secret-cloud-key"

    with patch.object(settings, "qdrant_url", cloud_url), \
         patch.object(settings, "qdrant_api_key", api_key), \
         patch("app.infrastructure.qdrant_client.QdrantClient") as mock_qdrant:
        
        client = qdrant_mod.get_qdrant_client()
        mock_qdrant.assert_called_once_with(
            url=cloud_url,
            api_key=api_key,
            timeout=settings.qdrant_timeout,
        )
        assert client == mock_qdrant.return_value


def test_redis_client_standard_config():
    """Verify Redis client uses standard configuration for local Redis."""
    with patch.object(settings, "redis_url", "redis://localhost:6379/0"), \
         patch("redis.asyncio.from_url") as mock_from_url:
        
        client = redis_mod.get_redis_client()
        mock_from_url.assert_called_once()
        call_kwargs = mock_from_url.call_args[1]
        assert call_kwargs["decode_responses"] is True
        assert call_kwargs["socket_timeout"] == 5.0
        assert call_kwargs["retry_on_timeout"] is True
        assert "ssl_cert_reqs" not in call_kwargs
        assert client == mock_from_url.return_value


def test_redis_client_upstash_tls():
    """Verify Redis client handles TLS and custom ssl_cert_reqs for Upstash."""
    upstash_url = "rediss://default:token@my-cluster.upstash.io:6379"

    with patch.object(settings, "redis_url", upstash_url), \
         patch.object(settings, "redis_ssl_cert_reqs", "none"), \
         patch("redis.asyncio.from_url") as mock_from_url:
        
        client = redis_mod.get_redis_client()
        mock_from_url.assert_called_once()
        call_kwargs = mock_from_url.call_args[1]
        assert call_kwargs["ssl_cert_reqs"] is None
        assert client == mock_from_url.return_value


def test_minio_client_cloud_s3_config():
    """Verify MinIO client factory configures AWS S3 / R2 HTTPS and region."""
    with patch.object(settings, "minio_endpoint", "s3.us-east-1.amazonaws.com"), \
         patch.object(settings, "minio_access_key", "AKIATEST"), \
         patch.object(settings, "minio_secret_key", "SECRETTEST"), \
         patch.object(settings, "minio_secure", True), \
         patch.object(settings, "minio_region", "us-east-1"), \
         patch("app.infrastructure.minio_client.Minio") as mock_minio:
        
        client = minio_mod.get_minio_client()
        mock_minio.assert_called_once_with(
            endpoint="s3.us-east-1.amazonaws.com",
            access_key="AKIATEST",
            secret_key="SECRETTEST",
            secure=True,
            region="us-east-1",
        )
        assert client == mock_minio.return_value


@pytest.mark.asyncio
async def test_ensure_bucket_exists_handles_s3_error():
    """Verify ensure_bucket_exists handles S3Error gracefully on restrictive cloud policies."""
    mock_client = MagicMock()
    mock_s3_error = S3Error(
        code="AccessDenied",
        message="Access Denied",
        resource="/rag-documents",
        request_id="tx-123",
        host_id="host-123",
        response=MagicMock(status=403),
    )
    mock_client.bucket_exists.side_effect = mock_s3_error

    with patch("app.infrastructure.minio_client.get_minio_client", return_value=mock_client):
        # Should not raise an exception
        await minio_mod.ensure_bucket_exists()
        mock_client.bucket_exists.assert_called_once_with(settings.minio_bucket)


@pytest.mark.asyncio
async def test_root_health_liveness_probe():
    """Verify that the root /health liveness probe returns status ok for orchestrators."""
    from httpx import ASGITransport, AsyncClient
    from app.main import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


@pytest.mark.asyncio
async def test_deep_health_check_endpoint():
    """Verify that /api/v1/health runs deep connectivity checks across infrastructure."""
    from httpx import ASGITransport, AsyncClient
    from app.main import app

    with patch("app.api.v1.health.check_database_connection", return_value=True), \
         patch("app.api.v1.health.check_qdrant_connection", return_value=True), \
         patch("app.api.v1.health.check_redis_connection", return_value=True), \
         patch("app.api.v1.health.check_minio_connection", return_value=True):

        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/v1/health")
            assert response.status_code == 200
            data = response.json()
            assert data["status"] == "ok"
            assert data["services"]["database"] == "connected"
            assert data["services"]["qdrant"] == "connected"
            assert data["services"]["redis"] == "connected"
            assert data["services"]["minio"] == "connected"

