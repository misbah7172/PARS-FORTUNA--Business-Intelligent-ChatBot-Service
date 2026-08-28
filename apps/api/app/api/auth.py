"""Tenant authentication & API Key resolution dependency."""

from __future__ import annotations
import uuid
import logging
from typing import Optional

from fastapi import Depends, HTTPException, Header, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import Tenant
from app.api.v1.constants import DEFAULT_TENANT_UUID

logger = logging.getLogger("pars_fortuna.auth")

security_bearer = HTTPBearer(auto_error=False)


async def get_authenticated_tenant(
    request: Request,
    auth_creds: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    db: AsyncSession = Depends(get_db),
) -> Tenant:
    """
    Authenticate tenant via Bearer token or X-API-Key header.

    Priority:
      1. Bearer <API_KEY>
      2. X-API-Key: <API_KEY>
      3. Fallback to default development tenant if no key is supplied
    """
    api_key = None
    if auth_creds and auth_creds.credentials:
        api_key = auth_creds.credentials.strip()
    elif x_api_key:
        api_key = x_api_key.strip()

    if api_key:
        # Resolve tenant by API key
        result = await db.execute(
            select(Tenant).where(Tenant.api_key == api_key, Tenant.is_active == True)
        )
        tenant = result.scalar_one_or_none()
        if not tenant:
            logger.warning(f"Failed API key authentication attempt: key_prefix={api_key[:8]}...")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or inactive business API key",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return tenant

    # Fallback to default tenant (for local portal / dev playground)
    result = await db.execute(
        select(Tenant).where(Tenant.id == DEFAULT_TENANT_UUID)
    )
    tenant = result.scalar_one_or_none()
    if not tenant:
        # Create default tenant if not present
        tenant = Tenant(
            id=DEFAULT_TENANT_UUID,
            name="Pars Fortuna Development",
            slug="default",
            is_active=True,
            api_key="pf_live_default_dev_key",
        )
        db.add(tenant)
        await db.flush()

    return tenant
