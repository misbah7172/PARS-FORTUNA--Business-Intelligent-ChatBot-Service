"""Conversation & Message CRUD endpoints."""

from uuid import UUID
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import Conversation, Message, Chatbot
from app.api.v1.constants import DEFAULT_TENANT_UUID

router = APIRouter(prefix="/conversations", tags=["conversations"])


# ── Schemas ──

class ConversationCreate(BaseModel):
    chatbot_id: UUID
    title: str = "New Conversation"


class ConversationUpdate(BaseModel):
    title: Optional[str] = None


class MessageCreate(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str
    citations: list = []
    metadata: dict = {}


# ── Endpoints ──

@router.get("")
async def list_conversations(
    chatbot_id: Optional[UUID] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List conversations, optionally filtered by chatbot_id."""
    query = select(Conversation).where(Conversation.tenant_id == DEFAULT_TENANT_UUID)
    if chatbot_id:
        query = query.where(Conversation.chatbot_id == chatbot_id)
    query = query.order_by(Conversation.updated_at.desc())

    result = await db.execute(query)
    conversations = result.scalars().all()

    # Get last message preview for each conversation
    response = []
    for conv in conversations:
        last_msg_res = await db.execute(
            select(Message)
            .where(Message.conversation_id == conv.id)
            .order_by(Message.created_at.desc())
            .limit(1)
        )
        last_msg = last_msg_res.scalar_one_or_none()
        last_text = last_msg.content[:80] + "..." if last_msg and len(last_msg.content) > 80 else (last_msg.content if last_msg else "")

        response.append({
            "id": str(conv.id),
            "chatbotId": str(conv.chatbot_id),
            "title": conv.title,
            "lastMessage": last_text,
            "messageCount": conv.message_count,
            "createdAt": conv.created_at.isoformat(),
            "updatedAt": conv.updated_at.isoformat(),
        })

    return response


@router.post("", status_code=201)
async def create_conversation(body: ConversationCreate, db: AsyncSession = Depends(get_db)):
    """Create a new conversation session for a chatbot."""
    import uuid

    # Verify chatbot exists
    cb_res = await db.execute(select(Chatbot).where(Chatbot.id == body.chatbot_id))
    if not cb_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Chatbot not found")

    conv_id = uuid.uuid4()
    conv = Conversation(
        id=conv_id,
        tenant_id=DEFAULT_TENANT_UUID,
        chatbot_id=body.chatbot_id,
        title=body.title,
        message_count=0,
    )
    db.add(conv)
    await db.flush()

    return {
        "id": str(conv.id),
        "chatbotId": str(conv.chatbot_id),
        "title": conv.title,
        "lastMessage": "",
        "messageCount": 0,
        "createdAt": conv.created_at.isoformat(),
        "updatedAt": conv.updated_at.isoformat(),
    }


@router.get("/{conversation_id}")
async def get_conversation(conversation_id: UUID, db: AsyncSession = Depends(get_db)):
    """Get conversation details."""
    result = await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return {
        "id": str(conv.id),
        "chatbotId": str(conv.chatbot_id),
        "title": conv.title,
        "messageCount": conv.message_count,
        "createdAt": conv.created_at.isoformat(),
        "updatedAt": conv.updated_at.isoformat(),
    }


@router.delete("/{conversation_id}", status_code=204)
async def delete_conversation(conversation_id: UUID, db: AsyncSession = Depends(get_db)):
    """Delete a conversation and all its messages."""
    result = await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await db.delete(conv)


@router.get("/{conversation_id}/messages")
async def list_messages(conversation_id: UUID, db: AsyncSession = Depends(get_db)):
    """List all messages in a conversation in chronological order."""
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
    )
    messages = result.scalars().all()

    return [
        {
            "id": str(msg.id),
            "conversationId": str(msg.conversation_id),
            "role": msg.role,
            "content": msg.content,
            "citations": msg.citations,
            "metadata": msg.message_metadata,
            "createdAt": msg.created_at.isoformat(),
        }
        for msg in messages
    ]


@router.post("/{conversation_id}/messages", status_code=201)
async def add_message(
    conversation_id: UUID, body: MessageCreate, db: AsyncSession = Depends(get_db)
):
    """Add a message to a conversation."""
    import uuid

    conv_res = await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    conv = conv_res.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    msg = Message(
        id=uuid.uuid4(),
        conversation_id=conversation_id,
        tenant_id=DEFAULT_TENANT_UUID,
        role=body.role,
        content=body.content,
        citations=body.citations,
        message_metadata=body.metadata,
    )
    db.add(msg)

    # Update conversation message count and timestamp
    conv.message_count += 1
    conv.updated_at = datetime.utcnow()
    await db.flush()

    return {
        "id": str(msg.id),
        "conversationId": str(msg.conversation_id),
        "role": msg.role,
        "content": msg.content,
        "citations": msg.citations,
        "metadata": msg.message_metadata,
        "createdAt": msg.created_at.isoformat(),
    }
