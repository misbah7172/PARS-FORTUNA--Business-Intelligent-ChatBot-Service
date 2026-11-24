"""FastAPI application entry point with lifespan events and production middleware."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.api.v1.router import v1_router, v1_direct_router
from app.infrastructure.qdrant_client import close_qdrant_client
from app.infrastructure.redis_client import close_redis_client
from app.infrastructure.minio_client import ensure_bucket_exists
from app.middleware import (
    RateLimitMiddleware,
    RequestLoggingMiddleware,
    SecurityHeadersMiddleware,
)

# ── Logging Configuration ──
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("pars_fortuna")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle events."""
    # ── Startup ──
    logger.info("=" * 60)
    logger.info("  PARS FORTUNA -- FORTUNA v1.0 PUBLICA")
    logger.info("  AI Business Intelligence Chatbot Service")
    logger.info("=" * 60)
    logger.info(f"  Database : {'NeonDB (cloud)' if 'neon.tech' in settings.database_url else 'local'}")
    logger.info(f"  Qdrant   : {settings.qdrant_host}:{settings.qdrant_port}")
    logger.info(f"  Redis    : {settings.redis_url}")
    logger.info(f"  MinIO    : {settings.minio_endpoint}")
    logger.info(f"  LLM      : {settings.llm_provider} ({settings.llm_model})")
    logger.info(f"  Embedding: {settings.embedding_provider} ({settings.embedding_model})")

    # Ensure Database Tables Exist
    try:
        await init_db()
        logger.info("  PostgreSQL schema & tables ready")
    except Exception as e:
        logger.warning(f"  Database table sync skipped: {e}")

    # Ensure MinIO bucket exists
    try:
        await ensure_bucket_exists()
        logger.info(f"  MinIO bucket '{settings.minio_bucket}' ready")
    except Exception as e:
        logger.warning(f"  MinIO bucket creation skipped: {e}")

    logger.info("  Status: READY")
    logger.info("=" * 60)

    yield

    # ── Shutdown ──
    logger.info("Shutting down PARS FORTUNA API...")
    await close_qdrant_client()
    await close_redis_client()


# ── App ──
app = FastAPI(
    title="PARS FORTUNA API",
    description="AI Business Intelligence Chatbot Service — Configurable RAG Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── Middleware Stack (order matters: outermost first) ──

# Security headers on all responses
app.add_middleware(SecurityHeadersMiddleware)

# Request logging with timing
app.add_middleware(RequestLoggingMiddleware)

# Rate limiting (100 requests per minute per IP)
app.add_middleware(RateLimitMiddleware, max_requests=100, window_seconds=60)

# CORS (allow desktop client, client portal, chat widget, Render cloud origins, and WebSockets)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:1420",
        "http://127.0.0.1:1420",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "tauri://localhost",
        "https://tauri.localhost",
    ],
    allow_origin_regex=r"^https?://([a-zA-Z0-9-]+\.)*(onrender\.com|localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|172\.\d+\.\d+\.\d+)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ──
app.include_router(v1_router)
app.include_router(v1_direct_router)


@app.get("/health")
async def root_health():
    """Liveness probe for Docker container healthchecks and cloud orchestrators."""
    return {"status": "ok"}


@app.get("/")
async def root():
    """Root endpoint — basic API info."""
    return {
        "name": "PARS FORTUNA",
        "version": "1.0.0",
        "codename": "FORTUNA v1.0 PUBLICA",
        "description": "AI Business Intelligence Chatbot Service",
        "docs": "/docs",
        "health": "/health",
    }

