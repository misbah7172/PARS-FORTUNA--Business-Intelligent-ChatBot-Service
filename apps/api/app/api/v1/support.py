"""Support and communications router — client portal inquiries and admin live desk with WebSocket support."""

import uuid
import logging
from collections import defaultdict
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel, Field
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db, async_session
from app.domain.models import SupportThread, SupportMessage, Tenant

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/support", tags=["Support & Communications"])


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# WebSocket Connection Manager
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class SupportWSManager:
    def __init__(self):
        self.thread_connections: dict[str, set[WebSocket]] = defaultdict(set)
        self.global_connections: set[WebSocket] = set()

    async def connect_thread(self, websocket: WebSocket, thread_id: str):
        await websocket.accept()
        self.thread_connections[thread_id].add(websocket)
        logger.info(f"WebSocket connected to thread {thread_id}. Total: {len(self.thread_connections[thread_id])}")

    def disconnect_thread(self, websocket: WebSocket, thread_id: str):
        if thread_id in self.thread_connections:
            self.thread_connections[thread_id].discard(websocket)
            if not self.thread_connections[thread_id]:
                del self.thread_connections[thread_id]
        logger.info(f"WebSocket disconnected from thread {thread_id}")

    async def connect_global(self, websocket: WebSocket):
        await websocket.accept()
        self.global_connections.add(websocket)
        logger.info(f"WebSocket connected to global support stream. Total: {len(self.global_connections)}")

    def disconnect_global(self, websocket: WebSocket):
        self.global_connections.discard(websocket)
        logger.info("WebSocket disconnected from global support stream")

    async def broadcast_thread(self, thread_id: str, message: dict):
        if thread_id in self.thread_connections:
            dead = set()
            for ws in list(self.thread_connections[thread_id]):
                try:
                    await ws.send_json(message)
                except Exception as e:
                    logger.debug(f"Failed to send to thread socket: {e}")
                    dead.add(ws)
            for ws in dead:
                self.thread_connections[thread_id].discard(ws)

    async def broadcast_global(self, message: dict):
        dead = set()
        for ws in list(self.global_connections):
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.debug(f"Failed to send to global socket: {e}")
                dead.add(ws)
        for ws in dead:
            self.global_connections.discard(ws)


ws_manager = SupportWSManager()


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Schemas
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class SupportMessageCreate(BaseModel):
    sender_type: str = Field(..., description="'client' | 'admin'")
    sender_name: str = Field(..., description="Name of sender")
    content: str = Field(..., min_length=1, description="Message content text")


class SupportThreadCreate(BaseModel):
    tenant_id: uuid.UUID
    subject: str = Field(..., min_length=2, max_length=255)
    category: str = Field("technical", description="technical | billing | integration | general")
    priority: str = Field("medium", description="low | medium | high | urgent")
    initial_message: str = Field(..., min_length=1)
    sender_name: str = Field("Client Representative")


class StatusUpdate(BaseModel):
    status: str = Field(..., description="open | in_progress | resolved")


class SupportMessageResponse(BaseModel):
    id: str
    threadId: str
    senderType: str
    senderName: str
    content: str
    createdAt: str


class SupportThreadResponse(BaseModel):
    id: str
    tenantId: str
    tenantName: Optional[str] = None
    subject: str
    category: str
    status: str
    priority: str
    createdAt: str
    updatedAt: str
    messageCount: int = 0
    lastMessage: Optional[str] = None


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Endpoints
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@router.get("/threads", response_model=List[SupportThreadResponse])
async def list_support_threads(
    tenant_id: Optional[uuid.UUID] = Query(None, description="Filter threads by tenant"),
    db: AsyncSession = Depends(get_db),
):
    """List all support threads (filtered by tenant for client portal, or all for admin)."""
    stmt = (
        select(SupportThread)
        .options(selectinload(SupportThread.tenant), selectinload(SupportThread.messages))
        .order_by(desc(SupportThread.updated_at))
    )
    if tenant_id:
        stmt = stmt.where(SupportThread.tenant_id == tenant_id)

    result = await db.execute(stmt)
    threads = result.scalars().all()

    out = []
    for t in threads:
        last_msg = t.messages[-1].content if t.messages else None
        out.append(
            SupportThreadResponse(
                id=str(t.id),
                tenantId=str(t.tenant_id),
                tenantName=t.tenant.name if t.tenant else None,
                subject=t.subject,
                category=t.category,
                status=t.status,
                priority=t.priority,
                createdAt=t.created_at.isoformat(),
                updatedAt=t.updated_at.isoformat(),
                messageCount=len(t.messages),
                lastMessage=last_msg,
            )
        )
    return out


@router.post("/threads", response_model=SupportThreadResponse, status_code=status.HTTP_201_CREATED)
async def create_support_thread(
    payload: SupportThreadCreate,
    db: AsyncSession = Depends(get_db),
):
    """Create a new support ticket / inquiry thread from client portal."""
    tenant_res = await db.execute(select(Tenant).where(Tenant.id == payload.tenant_id))
    tenant = tenant_res.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    thread = SupportThread(
        tenant_id=payload.tenant_id,
        subject=payload.subject,
        category=payload.category,
        priority=payload.priority,
        status="open",
    )
    db.add(thread)
    await db.flush()

    # Add initial message
    msg = SupportMessage(
        thread_id=thread.id,
        sender_type="client",
        sender_name=payload.sender_name,
        content=payload.initial_message,
    )
    db.add(msg)
    await db.commit()
    await db.refresh(thread)

    resp = SupportThreadResponse(
        id=str(thread.id),
        tenantId=str(thread.tenant_id),
        tenantName=tenant.name,
        subject=thread.subject,
        category=thread.category,
        status=thread.status,
        priority=thread.priority,
        createdAt=thread.created_at.isoformat(),
        updatedAt=thread.updated_at.isoformat(),
        messageCount=1,
        lastMessage=payload.initial_message,
    )

    # Broadcast thread creation event globally
    await ws_manager.broadcast_global({
        "type": "thread_created",
        "thread": resp.model_dump(),
    })

    return resp


@router.get("/threads/{thread_id}/messages", response_model=List[SupportMessageResponse])
async def get_thread_messages(
    thread_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get chronological message conversation for a support thread."""
    stmt = (
        select(SupportMessage)
        .where(SupportMessage.thread_id == thread_id)
        .order_by(SupportMessage.created_at)
    )
    result = await db.execute(stmt)
    messages = result.scalars().all()
    return [
        SupportMessageResponse(
            id=str(m.id),
            threadId=str(m.thread_id),
            senderType=m.sender_type,
            senderName=m.sender_name,
            content=m.content,
            createdAt=m.created_at.isoformat(),
        )
        for m in messages
    ]


@router.post("/threads/{thread_id}/messages", response_model=SupportMessageResponse, status_code=status.HTTP_201_CREATED)
async def post_thread_message(
    thread_id: uuid.UUID,
    payload: SupportMessageCreate,
    db: AsyncSession = Depends(get_db),
):
    """Send a message into an existing support thread (from client or admin)."""
    thread_res = await db.execute(select(SupportThread).where(SupportThread.id == thread_id))
    thread = thread_res.scalar_one_or_none()
    if not thread:
        raise HTTPException(status_code=404, detail="Support thread not found")

    msg = SupportMessage(
        thread_id=thread_id,
        sender_type=payload.sender_type,
        sender_name=payload.sender_name,
        content=payload.content,
    )
    db.add(msg)
    thread.updated_at = datetime.utcnow()
    # Re-open thread if client responds to a resolved thread
    if payload.sender_type == "client" and thread.status == "resolved":
        thread.status = "open"

    await db.commit()
    await db.refresh(msg)

    resp = SupportMessageResponse(
        id=str(msg.id),
        threadId=str(msg.thread_id),
        senderType=msg.sender_type,
        senderName=msg.sender_name,
        content=msg.content,
        createdAt=msg.created_at.isoformat(),
    )

    # Broadcast message via WebSocket
    await ws_manager.broadcast_thread(str(thread_id), {
        "type": "new_message",
        "message": resp.model_dump(),
    })
    await ws_manager.broadcast_global({
        "type": "thread_updated",
        "thread_id": str(thread_id),
        "last_message": payload.content,
        "updated_at": resp.createdAt,
    })

    return resp


@router.patch("/threads/{thread_id}/status", response_model=SupportThreadResponse)
async def update_thread_status(
    thread_id: uuid.UUID,
    payload: StatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    """Change support thread status (e.g. mark resolved)."""
    stmt = (
        select(SupportThread)
        .options(selectinload(SupportThread.tenant), selectinload(SupportThread.messages))
        .where(SupportThread.id == thread_id)
    )
    result = await db.execute(stmt)
    thread = result.scalar_one_or_none()
    if not thread:
        raise HTTPException(status_code=404, detail="Support thread not found")

    thread.status = payload.status
    thread.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(thread)

    last_msg = thread.messages[-1].content if thread.messages else None
    resp = SupportThreadResponse(
        id=str(thread.id),
        tenantId=str(thread.tenant_id),
        tenantName=thread.tenant.name if thread.tenant else None,
        subject=thread.subject,
        category=thread.category,
        status=thread.status,
        priority=thread.priority,
        createdAt=thread.created_at.isoformat(),
        updatedAt=thread.updated_at.isoformat(),
        messageCount=len(thread.messages),
        lastMessage=last_msg,
    )

    await ws_manager.broadcast_global({
        "type": "thread_status_changed",
        "thread_id": str(thread_id),
        "status": payload.status,
    })

    return resp


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# WebSocket Endpoints
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@router.websocket("/ws/threads/{thread_id}")
async def websocket_thread_chat(websocket: WebSocket, thread_id: str):
    """Real-time bi-directional chat socket for a support inquiry thread."""
    await ws_manager.connect_thread(websocket, thread_id)
    try:
        while True:
            data = await websocket.receive_json()
            sender_type = data.get("sender_type", "client")
            sender_name = data.get("sender_name", "User")
            content = data.get("content", "").strip()

            if content:
                async with async_session() as db:
                    t_uuid = uuid.UUID(thread_id)
                    msg = SupportMessage(
                        thread_id=t_uuid,
                        sender_type=sender_type,
                        sender_name=sender_name,
                        content=content,
                    )
                    db.add(msg)

                    thread_res = await db.execute(select(SupportThread).where(SupportThread.id == t_uuid))
                    thread = thread_res.scalar_one_or_none()
                    if thread:
                        thread.updated_at = datetime.utcnow()
                        if sender_type == "client" and thread.status == "resolved":
                            thread.status = "open"

                    await db.commit()
                    await db.refresh(msg)

                    msg_resp = {
                        "type": "new_message",
                        "message": {
                            "id": str(msg.id),
                            "threadId": str(msg.thread_id),
                            "senderType": msg.sender_type,
                            "senderName": msg.sender_name,
                            "content": msg.content,
                            "createdAt": msg.created_at.isoformat(),
                        }
                    }
                    await ws_manager.broadcast_thread(thread_id, msg_resp)
                    await ws_manager.broadcast_global({
                        "type": "thread_updated",
                        "thread_id": thread_id,
                        "last_message": content,
                        "updated_at": msg.created_at.isoformat(),
                    })
    except WebSocketDisconnect:
        ws_manager.disconnect_thread(websocket, thread_id)
    except Exception as e:
        logger.error(f"WebSocket error in thread {thread_id}: {e}")
        ws_manager.disconnect_thread(websocket, thread_id)


@router.websocket("/ws/global")
async def websocket_global_inquiries(websocket: WebSocket):
    """Global WebSocket feed for real-time thread creation and inquiry updates."""
    await ws_manager.connect_global(websocket)
    try:
        while True:
            # Heartbeat ping/pong
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_global(websocket)
    except Exception as e:
        logger.debug(f"Global websocket closed: {e}")
        ws_manager.disconnect_global(websocket)
