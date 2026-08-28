"""V1 API router — aggregates all v1 sub-routers for both /api/v1 and /v1 prefixes."""

from fastapi import APIRouter

from app.api.v1.health import router as health_router
from app.api.v1.chatbots import router as chatbots_router
from app.api.v1.knowledge_bases import router as kb_router
from app.api.v1.conversations import router as conversations_router
from app.api.v1.documents import router as documents_router
from app.api.v1.embeddings import router as embeddings_router
from app.api.v1.retrieval import router as retrieval_router
from app.api.v1.chat import router as chat_router
from app.api.v1.cache import router as cache_router
from app.api.v1.evaluations import router as evaluations_router
from app.api.v1.seed import router as seed_router
from app.api.v1.tenants import router as tenants_router
from app.api.v1.support import router as support_router

# ── Primary Router: /api/v1 ──
v1_router = APIRouter(prefix="/api/v1")

v1_router.include_router(health_router)
v1_router.include_router(tenants_router)
v1_router.include_router(support_router)
v1_router.include_router(chatbots_router)
v1_router.include_router(kb_router)
v1_router.include_router(conversations_router)
v1_router.include_router(documents_router)
v1_router.include_router(embeddings_router)
v1_router.include_router(retrieval_router)
v1_router.include_router(chat_router)
v1_router.include_router(cache_router)
v1_router.include_router(evaluations_router)
v1_router.include_router(seed_router)

# ── Root Alias Router: /v1 (for direct developer integration e.g. POST /v1/chat/stream) ──
v1_direct_router = APIRouter(prefix="/v1")
v1_direct_router.include_router(health_router)
v1_direct_router.include_router(chat_router)
v1_direct_router.include_router(conversations_router)
v1_direct_router.include_router(chatbots_router)
v1_direct_router.include_router(kb_router)
v1_direct_router.include_router(documents_router)
