"""MinIO S3-compatible object storage client."""

from minio import Minio
from minio.error import S3Error

from app.config import settings

import logging

logger = logging.getLogger("pars_fortuna.storage")

# Singleton
_client: Minio | None = None


def get_minio_client() -> Minio:
    """Return the MinIO / S3 object storage client singleton."""
    global _client
    if _client is None:
        kwargs = {
            "endpoint": settings.minio_endpoint,
            "access_key": settings.minio_access_key,
            "secret_key": settings.minio_secret_key,
            "secure": settings.minio_secure,
        }
        if getattr(settings, "minio_region", None):
            kwargs["region"] = settings.minio_region

        _client = Minio(**kwargs)
    return _client


async def ensure_bucket_exists():
    """Create the default bucket if it doesn't exist."""
    client = get_minio_client()
    try:
        if not client.bucket_exists(settings.minio_bucket):
            client.make_bucket(settings.minio_bucket)
    except S3Error as e:
        # Bucket might already exist or cloud IAM policies might prohibit bucket listing
        if "BucketAlreadyOwnedByYou" not in str(e) and "BucketAlreadyExists" not in str(e):
            logger.warning(f"Could not verify or create bucket '{settings.minio_bucket}': {e}")
    except Exception as e:
        logger.warning(f"Storage bucket verification skipped: {e}")


async def check_minio_connection() -> bool:
    """Health check: verify MinIO is reachable."""
    try:
        client = get_minio_client()
        client.list_buckets()
        return True
    except Exception:
        return False
