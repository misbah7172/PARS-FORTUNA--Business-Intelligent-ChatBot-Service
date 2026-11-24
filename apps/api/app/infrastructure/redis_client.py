"""Redis async client singleton."""

import redis.asyncio as aioredis

from app.config import settings

# Singleton
_pool: aioredis.Redis | None = None


def get_redis_client() -> aioredis.Redis:
    """Return the async Redis client singleton (supports local Redis and Upstash TLS rediss://)."""
    global _pool
    if _pool is None:
        url = settings.redis_url
        kwargs = {
            "decode_responses": True,
            "max_connections": 20,
            "socket_timeout": 5.0,
            "socket_connect_timeout": 5.0,
            "retry_on_timeout": True,
        }
        # Handle custom SSL cert requirements if specified (e.g. 'none' for testing or self-signed)
        if url.startswith("rediss://") and getattr(settings, "redis_ssl_cert_reqs", None) == "none":
            kwargs["ssl_cert_reqs"] = None

        _pool = aioredis.from_url(url, **kwargs)
    return _pool


async def check_redis_connection() -> bool:
    """Health check: verify Redis is reachable."""
    try:
        client = get_redis_client()
        return await client.ping()
    except Exception:
        return False


async def close_redis_client():
    """Gracefully close the Redis connection pool."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None
