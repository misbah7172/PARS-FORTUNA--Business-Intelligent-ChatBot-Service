"""Tenant / Business Client management endpoints."""

import secrets
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import Tenant, Chatbot, KnowledgeBase

router = APIRouter(prefix="/tenants", tags=["tenants"])


# ── Schemas ──

class TenantCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    slug: str = Field(..., min_length=1, max_length=100, pattern=r"^[a-z0-9\-]+$")
    industry: Optional[str] = None
    contact_email: Optional[str] = None


class TenantUpdate(BaseModel):
    name: Optional[str] = None
    industry: Optional[str] = None
    contact_email: Optional[str] = None
    is_active: Optional[bool] = None


class TenantResponse(BaseModel):
    id: str
    name: str
    slug: str
    api_key: str
    is_active: bool
    industry: str
    contact_email: str
    chatbot_count: int
    knowledge_base_count: int
    created_at: str
    updated_at: str


# ── Helper: generate API key ──

def generate_api_key(slug: str) -> str:
    """Generate a unique, prefixed API key for a business client."""
    random_part = secrets.token_hex(20)
    return f"pf_live_{slug}_{random_part}"


# ── Routes ──

@router.get("", response_model=list[TenantResponse])
async def list_tenants(db: AsyncSession = Depends(get_db)):
    """List all business client tenants with aggregate counts."""
    result = await db.execute(select(Tenant).order_by(Tenant.created_at.desc()))
    tenants = result.scalars().all()

    responses = []
    for t in tenants:
        # Count chatbots
        cb_result = await db.execute(
            select(func.count()).select_from(Chatbot).where(Chatbot.tenant_id == t.id)
        )
        cb_count = cb_result.scalar() or 0

        # Count knowledge bases
        kb_result = await db.execute(
            select(func.count()).select_from(KnowledgeBase).where(KnowledgeBase.tenant_id == t.id)
        )
        kb_count = kb_result.scalar() or 0

        responses.append(TenantResponse(
            id=str(t.id),
            name=t.name,
            slug=t.slug,
            api_key=getattr(t, "api_key", "") or generate_api_key(t.slug),
            is_active=t.is_active,
            industry=getattr(t, "industry", "") or "",
            contact_email=getattr(t, "contact_email", "") or "",
            chatbot_count=cb_count,
            knowledge_base_count=kb_count,
            created_at=t.created_at.isoformat() if t.created_at else "",
            updated_at=t.updated_at.isoformat() if t.updated_at else "",
        ))

    return responses


@router.post("", response_model=TenantResponse, status_code=201)
async def create_tenant(payload: TenantCreate, db: AsyncSession = Depends(get_db)):
    """Onboard a new business client tenant."""
    # Check slug uniqueness
    existing = await db.execute(select(Tenant).where(Tenant.slug == payload.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail=f"Slug '{payload.slug}' already exists")

    api_key = generate_api_key(payload.slug)

    tenant = Tenant(
        id=uuid.uuid4(),
        name=payload.name,
        slug=payload.slug,
        is_active=True,
    )

    # Set optional columns if the model supports them
    if hasattr(tenant, "api_key"):
        tenant.api_key = api_key
    if hasattr(tenant, "industry") and payload.industry:
        tenant.industry = payload.industry
    if hasattr(tenant, "contact_email") and payload.contact_email:
        tenant.contact_email = payload.contact_email

    db.add(tenant)
    await db.commit()
    await db.refresh(tenant)

    return TenantResponse(
        id=str(tenant.id),
        name=tenant.name,
        slug=tenant.slug,
        api_key=api_key,
        is_active=tenant.is_active,
        industry=getattr(tenant, "industry", "") or "",
        contact_email=getattr(tenant, "contact_email", "") or "",
        chatbot_count=0,
        knowledge_base_count=0,
        created_at=tenant.created_at.isoformat() if tenant.created_at else "",
        updated_at=tenant.updated_at.isoformat() if tenant.updated_at else "",
    )


@router.get("/{tenant_id}", response_model=TenantResponse)
async def get_tenant(tenant_id: str, db: AsyncSession = Depends(get_db)):
    """Get a specific business client tenant."""
    result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    cb_result = await db.execute(
        select(func.count()).select_from(Chatbot).where(Chatbot.tenant_id == tenant.id)
    )
    cb_count = cb_result.scalar() or 0

    kb_result = await db.execute(
        select(func.count()).select_from(KnowledgeBase).where(KnowledgeBase.tenant_id == tenant.id)
    )
    kb_count = kb_result.scalar() or 0

    return TenantResponse(
        id=str(tenant.id),
        name=tenant.name,
        slug=tenant.slug,
        api_key=getattr(tenant, "api_key", "") or generate_api_key(tenant.slug),
        is_active=tenant.is_active,
        industry=getattr(tenant, "industry", "") or "",
        contact_email=getattr(tenant, "contact_email", "") or "",
        chatbot_count=cb_count,
        knowledge_base_count=kb_count,
        created_at=tenant.created_at.isoformat() if tenant.created_at else "",
        updated_at=tenant.updated_at.isoformat() if tenant.updated_at else "",
    )


@router.put("/{tenant_id}", response_model=TenantResponse)
async def update_tenant(tenant_id: str, payload: TenantUpdate, db: AsyncSession = Depends(get_db)):
    """Update a business client tenant."""
    result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    if payload.name is not None:
        tenant.name = payload.name
    if payload.is_active is not None:
        tenant.is_active = payload.is_active
    if payload.industry is not None and hasattr(tenant, "industry"):
        tenant.industry = payload.industry
    if payload.contact_email is not None and hasattr(tenant, "contact_email"):
        tenant.contact_email = payload.contact_email

    await db.commit()
    await db.refresh(tenant)

    cb_result = await db.execute(
        select(func.count()).select_from(Chatbot).where(Chatbot.tenant_id == tenant.id)
    )
    cb_count = cb_result.scalar() or 0

    kb_result = await db.execute(
        select(func.count()).select_from(KnowledgeBase).where(KnowledgeBase.tenant_id == tenant.id)
    )
    kb_count = kb_result.scalar() or 0

    return TenantResponse(
        id=str(tenant.id),
        name=tenant.name,
        slug=tenant.slug,
        api_key=getattr(tenant, "api_key", "") or generate_api_key(tenant.slug),
        is_active=tenant.is_active,
        industry=getattr(tenant, "industry", "") or "",
        contact_email=getattr(tenant, "contact_email", "") or "",
        chatbot_count=cb_count,
        knowledge_base_count=kb_count,
        created_at=tenant.created_at.isoformat() if tenant.created_at else "",
        updated_at=tenant.updated_at.isoformat() if tenant.updated_at else "",
    )


@router.delete("/{tenant_id}", status_code=204)
async def delete_tenant(tenant_id: str, db: AsyncSession = Depends(get_db)):
    """Remove a business client tenant and all associated resources."""
    result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    await db.delete(tenant)
    await db.commit()


@router.post("/{tenant_id}/regenerate-key", response_model=TenantResponse)
async def regenerate_api_key(tenant_id: str, db: AsyncSession = Depends(get_db)):
    """Regenerate the API key for a business client tenant."""
    result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    new_key = generate_api_key(tenant.slug)
    if hasattr(tenant, "api_key"):
        tenant.api_key = new_key
        await db.commit()
        await db.refresh(tenant)

    cb_result = await db.execute(
        select(func.count()).select_from(Chatbot).where(Chatbot.tenant_id == tenant.id)
    )
    cb_count = cb_result.scalar() or 0

    kb_result = await db.execute(
        select(func.count()).select_from(KnowledgeBase).where(KnowledgeBase.tenant_id == tenant.id)
    )
    kb_count = kb_result.scalar() or 0

    return TenantResponse(
        id=str(tenant.id),
        name=tenant.name,
        slug=tenant.slug,
        api_key=new_key,
        is_active=tenant.is_active,
        industry=getattr(tenant, "industry", "") or "",
        contact_email=getattr(tenant, "contact_email", "") or "",
        chatbot_count=cb_count,
        knowledge_base_count=kb_count,
        created_at=tenant.created_at.isoformat() if tenant.created_at else "",
        updated_at=tenant.updated_at.isoformat() if tenant.updated_at else "",
    )
