"""Seed endpoint — creates the default tenant and admin user on first call."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import Tenant, User
from app.config import settings
from app.api.v1.constants import DEFAULT_TENANT_UUID, DEFAULT_USER_UUID

router = APIRouter(tags=["system"])


@router.post("/seed")
async def seed_default_tenant(db: AsyncSession = Depends(get_db)):
    """
    Seed the default tenant and admin user.
    Idempotent — safe to call multiple times.
    """
    import uuid

    tenant_id = uuid.UUID(DEFAULT_TENANT_UUID)

    # Check if tenant exists
    result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
    tenant = result.scalar_one_or_none()

    if tenant:
        return {
            "status": "already_seeded",
            "tenant_id": str(tenant.id),
            "tenant_name": tenant.name,
        }

    # Create default tenant
    tenant = Tenant(
        id=tenant_id,
        name=settings.default_tenant_name,
        slug="default",
    )
    db.add(tenant)

    # Create default admin user
    user = User(
        id=uuid.UUID(DEFAULT_USER_UUID),
        tenant_id=tenant_id,
        email="admin@localhost",
        display_name="Admin",
        role="admin",
    )
    db.add(user)

    await db.flush()
    return {
        "status": "seeded",
        "tenant_id": str(tenant.id),
        "tenant_name": tenant.name,
        "user_id": str(user.id),
        "user_email": user.email,
    }
