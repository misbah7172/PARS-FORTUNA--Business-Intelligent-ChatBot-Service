"""Chatbot CRUD endpoints."""

from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import Chatbot, ChatbotConfig
from app.api.v1.constants import DEFAULT_TENANT_UUID
from app.services.security import encrypt_secret, decrypt_secret, mask_secret, is_masked_secret

router = APIRouter(prefix="/chatbots", tags=["chatbots"])


# ── Schemas ──

class ChatbotCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: str = ""
    avatar: str = "🤖"
    tenant_id: Optional[str] = None


class ChatbotUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    avatar: Optional[str] = None
    status: Optional[str] = None


class ChatbotConfigCreate(BaseModel):
    system_prompt: str = "You are a helpful assistant."
    llm_provider: str = "openai"
    llm_model: str = "gpt-4o-mini"
    llm_api_key: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 1024
    embedding_provider: str = "local"
    embedding_model: str = "bge-m3"
    embedding_api_key: Optional[str] = None
    retrieval_strategy: str = "hybrid"
    top_k: int = 10
    reranking_enabled: bool = False
    exact_cache_enabled: bool = True
    semantic_cache_enabled: bool = True
    semantic_cache_threshold: float = 0.92
    embedding_cache_enabled: bool = True
    memory_strategy: str = "short-term"
    memory_window_size: int = 10
    knowledge_base_ids: list[str] = []


class ChatbotResponse(BaseModel):
    id: str
    name: str
    description: str
    avatar: str
    status: str
    active_config_version: int
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


# ── Endpoints ──

@router.get("")
async def list_chatbots(tenant_id: Optional[str] = Query(None), db: AsyncSession = Depends(get_db)):
    """List chatbots, optionally filtered by tenant ID."""
    stmt = select(Chatbot).order_by(Chatbot.created_at.desc())
    if tenant_id:
        stmt = stmt.where(Chatbot.tenant_id == tenant_id)
    result = await db.execute(stmt)
    chatbots = result.scalars().all()
    
    response = []
    for cb in chatbots:
        # Load active config
        cfg_res = await db.execute(
            select(ChatbotConfig)
            .where(ChatbotConfig.chatbot_id == cb.id, ChatbotConfig.version == cb.active_config_version)
        )
        cfg = cfg_res.scalar_one_or_none()
        
        config_data = {}
        if cfg:
            config_data = {
                "systemPrompt": cfg.system_prompt,
                "llmProvider": cfg.llm_provider,
                "llmModel": cfg.llm_model,
                "llmApiKey": mask_secret(cfg.llm_api_key),
                "temperature": cfg.temperature,
                "maxTokens": cfg.max_tokens,
                "topP": cfg.top_p,
                "embeddingProvider": cfg.embedding_provider,
                "embeddingModel": cfg.embedding_model,
                "embeddingApiKey": mask_secret(cfg.embedding_api_key),
                "retrievalStrategy": cfg.retrieval_strategy,
                "topK": cfg.top_k,
                "rrfWeight": cfg.rrf_weight,
                "rerankingEnabled": cfg.reranking_enabled,
                "rerankingProvider": cfg.reranking_provider,
                "rerankingTopN": cfg.reranking_top_n,
                "exactCacheEnabled": cfg.exact_cache_enabled,
                "exactCacheTTL": cfg.exact_cache_ttl,
                "semanticCacheEnabled": cfg.semantic_cache_enabled,
                "semanticCacheTTL": cfg.semantic_cache_ttl,
                "semanticCacheThreshold": cfg.semantic_cache_threshold,
                "embeddingCacheEnabled": cfg.embedding_cache_enabled,
                "embeddingCacheTTL": cfg.embedding_cache_ttl,
                "memoryStrategy": cfg.memory_strategy,
                "memoryWindowSize": cfg.memory_window_size,
            }

        response.append({
            "id": str(cb.id),
            "tenantId": str(cb.tenant_id),
            "tenant_id": str(cb.tenant_id),
            "name": cb.name,
            "description": cb.description,
            "avatar": cb.avatar,
            "status": cb.status,
            "active_config_version": cb.active_config_version,
            "knowledge_base_ids": cfg.knowledge_base_ids if cfg else [],
            "config": config_data,
            "created_at": cb.created_at.isoformat(),
            "updated_at": cb.updated_at.isoformat(),
        })
    return response


@router.post("", status_code=201)
async def create_chatbot(body: ChatbotCreate, db: AsyncSession = Depends(get_db)):
    """Create a new chatbot with a default v1 configuration."""
    import uuid

    tenant_id = body.tenant_id or DEFAULT_TENANT_UUID
    chatbot_id = uuid.uuid4()

    chatbot = Chatbot(
        id=chatbot_id,
        tenant_id=tenant_id,
        name=body.name,
        description=body.description,
        avatar=body.avatar,
    )
    db.add(chatbot)

    # Create default v1 config
    config = ChatbotConfig(
        id=uuid.uuid4(),
        chatbot_id=chatbot_id,
        version=1,
    )
    db.add(config)

    await db.flush()
    return {
        "id": str(chatbot.id),
        "tenantId": str(chatbot.tenant_id),
        "name": chatbot.name,
        "description": chatbot.description,
        "avatar": chatbot.avatar,
        "status": chatbot.status,
        "active_config_version": chatbot.active_config_version,
        "created_at": chatbot.created_at.isoformat(),
        "updated_at": chatbot.updated_at.isoformat(),
    }


@router.get("/{chatbot_id}")
async def get_chatbot(chatbot_id: UUID, db: AsyncSession = Depends(get_db)):
    """Get a single chatbot by ID with active config."""
    result = await db.execute(select(Chatbot).where(Chatbot.id == chatbot_id))
    chatbot = result.scalar_one_or_none()
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")

    cfg_res = await db.execute(
        select(ChatbotConfig)
        .where(ChatbotConfig.chatbot_id == chatbot.id, ChatbotConfig.version == chatbot.active_config_version)
    )
    cfg = cfg_res.scalar_one_or_none()

    config_data = {}
    if cfg:
        config_data = {
            "systemPrompt": cfg.system_prompt,
            "llmProvider": cfg.llm_provider,
            "llmModel": cfg.llm_model,
            "llmApiKey": mask_secret(cfg.llm_api_key),
            "temperature": cfg.temperature,
            "maxTokens": cfg.max_tokens,
            "topP": cfg.top_p,
            "embeddingProvider": cfg.embedding_provider,
            "embeddingModel": cfg.embedding_model,
            "embeddingApiKey": mask_secret(cfg.embedding_api_key),
            "retrievalStrategy": cfg.retrieval_strategy,
            "topK": cfg.top_k,
            "rrfWeight": cfg.rrf_weight,
            "rerankingEnabled": cfg.reranking_enabled,
            "rerankingProvider": cfg.reranking_provider,
            "rerankingTopN": cfg.reranking_top_n,
            "exactCacheEnabled": cfg.exact_cache_enabled,
            "exactCacheTTL": cfg.exact_cache_ttl,
            "semanticCacheEnabled": cfg.semantic_cache_enabled,
            "semanticCacheTTL": cfg.semantic_cache_ttl,
            "semanticCacheThreshold": cfg.semantic_cache_threshold,
            "embeddingCacheEnabled": cfg.embedding_cache_enabled,
            "embeddingCacheTTL": cfg.embedding_cache_ttl,
            "memoryStrategy": cfg.memory_strategy,
            "memoryWindowSize": cfg.memory_window_size,
        }

    return {
        "id": str(chatbot.id),
        "name": chatbot.name,
        "description": chatbot.description,
        "avatar": chatbot.avatar,
        "status": chatbot.status,
        "active_config_version": chatbot.active_config_version,
        "knowledge_base_ids": cfg.knowledge_base_ids if cfg else [],
        "config": config_data,
        "created_at": chatbot.created_at.isoformat(),
        "updated_at": chatbot.updated_at.isoformat(),
    }


@router.patch("/{chatbot_id}")
async def update_chatbot(chatbot_id: UUID, body: ChatbotUpdate, db: AsyncSession = Depends(get_db)):
    """Update chatbot metadata."""
    result = await db.execute(select(Chatbot).where(Chatbot.id == chatbot_id))
    chatbot = result.scalar_one_or_none()
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")

    if body.name is not None:
        chatbot.name = body.name
    if body.description is not None:
        chatbot.description = body.description
    if body.avatar is not None:
        chatbot.avatar = body.avatar
    if body.status is not None:
        chatbot.status = body.status

    await db.flush()
    return {"id": str(chatbot.id), "name": chatbot.name, "status": chatbot.status}


@router.get("/{chatbot_id}/configs")
async def list_chatbot_configs(chatbot_id: UUID, db: AsyncSession = Depends(get_db)):
    """List all versioned configurations for a chatbot."""
    result = await db.execute(
        select(ChatbotConfig)
        .where(ChatbotConfig.chatbot_id == chatbot_id)
        .order_by(ChatbotConfig.version.desc())
    )
    configs = result.scalars().all()
    return [
        {
            "version": cfg.version,
            "system_prompt": cfg.system_prompt,
            "llm_provider": cfg.llm_provider,
            "llm_model": cfg.llm_model,
            "temperature": cfg.temperature,
            "max_tokens": cfg.max_tokens,
            "embedding_provider": cfg.embedding_provider,
            "embedding_model": cfg.embedding_model,
            "retrieval_strategy": cfg.retrieval_strategy,
            "top_k": cfg.top_k,
            "reranking_enabled": cfg.reranking_enabled,
            "exact_cache_enabled": cfg.exact_cache_enabled,
            "semantic_cache_enabled": cfg.semantic_cache_enabled,
            "memory_strategy": cfg.memory_strategy,
            "knowledge_base_ids": cfg.knowledge_base_ids,
            "created_at": cfg.created_at.isoformat(),
        }
        for cfg in configs
    ]


@router.post("/{chatbot_id}/configs", status_code=201)
async def create_chatbot_config_version(
    chatbot_id: UUID, body: ChatbotConfigCreate, db: AsyncSession = Depends(get_db)
):
    """Save a new version of chatbot configuration and set it as active."""
    import uuid

    cb_res = await db.execute(select(Chatbot).where(Chatbot.id == chatbot_id))
    chatbot = cb_res.scalar_one_or_none()
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")

    new_version = chatbot.active_config_version + 1

    # Resolve API keys with encryption and mask preservation
    prev_cfg_res = await db.execute(
        select(ChatbotConfig)
        .where(ChatbotConfig.chatbot_id == chatbot_id, ChatbotConfig.version == chatbot.active_config_version)
    )
    prev_cfg = prev_cfg_res.scalar_one_or_none()

    llm_key = body.llm_api_key
    if prev_cfg and (is_masked_secret(llm_key) or llm_key is None):
        final_llm_key = prev_cfg.llm_api_key
    else:
        final_llm_key = encrypt_secret(llm_key)

    emb_key = body.embedding_api_key
    if prev_cfg and (is_masked_secret(emb_key) or emb_key is None):
        final_emb_key = prev_cfg.embedding_api_key
    else:
        final_emb_key = encrypt_secret(emb_key)

    new_config = ChatbotConfig(
        id=uuid.uuid4(),
        chatbot_id=chatbot_id,
        version=new_version,
        system_prompt=body.system_prompt,
        llm_provider=body.llm_provider,
        llm_model=body.llm_model,
        llm_api_key=final_llm_key,
        temperature=body.temperature,
        max_tokens=body.max_tokens,
        embedding_provider=body.embedding_provider,
        embedding_model=body.embedding_model,
        embedding_api_key=final_emb_key,
        retrieval_strategy=body.retrieval_strategy,
        top_k=body.top_k,
        reranking_enabled=body.reranking_enabled,
        exact_cache_enabled=body.exact_cache_enabled,
        semantic_cache_enabled=body.semantic_cache_enabled,
        semantic_cache_threshold=body.semantic_cache_threshold,
        embedding_cache_enabled=body.embedding_cache_enabled,
        memory_strategy=body.memory_strategy,
        memory_window_size=body.memory_window_size,
        knowledge_base_ids=body.knowledge_base_ids,
    )
    db.add(new_config)

    chatbot.active_config_version = new_version
    await db.flush()

    return {
        "chatbot_id": str(chatbot_id),
        "version": new_version,
        "message": f"Config version {new_version} created and activated",
    }


@router.delete("/{chatbot_id}", status_code=204)
async def delete_chatbot(chatbot_id: UUID, db: AsyncSession = Depends(get_db)):
    """Delete a chatbot and all its configurations, conversations, etc."""
    result = await db.execute(select(Chatbot).where(Chatbot.id == chatbot_id))
    chatbot = result.scalar_one_or_none()
    if not chatbot:
        raise HTTPException(status_code=404, detail="Chatbot not found")
    await db.delete(chatbot)
