"""SQLAlchemy ORM models — full schema matching the build guide Section 8."""

import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Helper
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

def gen_uuid():
    return uuid.uuid4()


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Tenants & Users
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class Tenant(Base):
    __tablename__ = "tenants"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    slug = Column(String(100), unique=True, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    api_key = Column(String(255), unique=True, nullable=True)
    industry = Column(String(255), nullable=True, default="")
    contact_email = Column(String(320), nullable=True, default="")
    subscription_tier = Column(String(50), nullable=False, default="pro")  # starter | pro | enterprise
    subscription_status = Column(String(50), nullable=False, default="active")  # active | past_due | trialing
    monthly_spend = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    users = relationship("User", back_populates="tenant", cascade="all, delete-orphan")
    chatbots = relationship("Chatbot", back_populates="tenant", cascade="all, delete-orphan")
    knowledge_bases = relationship("KnowledgeBase", back_populates="tenant", cascade="all, delete-orphan")
    support_threads = relationship("SupportThread", back_populates="tenant", cascade="all, delete-orphan")


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    email = Column(String(320), nullable=False)
    display_name = Column(String(255), nullable=False)
    role = Column(String(50), default="admin", nullable=False)  # admin | editor | viewer
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("tenant_id", "email", name="uq_user_tenant_email"),)

    tenant = relationship("Tenant", back_populates="users")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Chatbots & Configurations
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class Chatbot(Base):
    __tablename__ = "chatbots"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, default="")
    avatar = Column(String(10), default="🤖")
    status = Column(String(20), default="draft", nullable=False)  # draft | active | archived
    active_config_version = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    tenant = relationship("Tenant", back_populates="chatbots")
    configs = relationship("ChatbotConfig", back_populates="chatbot", cascade="all, delete-orphan")
    conversations = relationship("Conversation", back_populates="chatbot", cascade="all, delete-orphan")


class ChatbotConfig(Base):
    __tablename__ = "chatbot_configs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    chatbot_id = Column(UUID(as_uuid=True), ForeignKey("chatbots.id", ondelete="CASCADE"), nullable=False)
    version = Column(Integer, nullable=False)

    # System prompt
    system_prompt = Column(Text, default="You are a helpful assistant.")

    # LLM
    llm_provider = Column(String(50), default="openai")
    llm_model = Column(String(100), default="gpt-4o-mini")
    llm_api_key = Column(String(500), nullable=True)  # Per-chatbot provider API key override
    temperature = Column(Float, default=0.7)
    max_tokens = Column(Integer, default=1024)
    top_p = Column(Float, default=1.0)

    # Embedding
    embedding_provider = Column(String(50), default="local")
    embedding_model = Column(String(100), default="bge-m3")
    embedding_api_key = Column(String(500), nullable=True)  # Per-chatbot embedding provider API key

    # Retrieval
    retrieval_strategy = Column(String(20), default="hybrid")  # vector | keyword | hybrid
    top_k = Column(Integer, default=10)
    rrf_weight = Column(Float, default=0.5)

    # Reranking
    reranking_enabled = Column(Boolean, default=False)
    reranking_provider = Column(String(50), default="local")
    reranking_top_n = Column(Integer, default=5)

    # Cache
    exact_cache_enabled = Column(Boolean, default=True)
    exact_cache_ttl = Column(Integer, default=3600)
    semantic_cache_enabled = Column(Boolean, default=True)
    semantic_cache_ttl = Column(Integer, default=3600)
    semantic_cache_threshold = Column(Float, default=0.92)
    embedding_cache_enabled = Column(Boolean, default=True)
    embedding_cache_ttl = Column(Integer, default=86400)

    # Memory
    memory_strategy = Column(String(30), default="short-term")  # none | short-term | summarized | long-term
    memory_window_size = Column(Integer, default=10)

    # Knowledge base bindings (list of KB IDs)
    knowledge_base_ids = Column(JSON, default=list)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("chatbot_id", "version", name="uq_chatbot_config_version"),)

    chatbot = relationship("Chatbot", back_populates="configs")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Knowledge Bases & Documents
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class KnowledgeBase(Base):
    __tablename__ = "knowledge_bases"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, default="")
    status = Column(String(20), default="ready", nullable=False)  # ready | processing | error
    chunking_strategy = Column(String(30), default="recursive")
    chunk_size = Column(Integer, default=512)
    chunk_overlap = Column(Integer, default=50)
    document_count = Column(Integer, default=0)
    total_chunks = Column(Integer, default=0)
    version = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    tenant = relationship("Tenant", back_populates="knowledge_bases")
    documents = relationship("Document", back_populates="knowledge_base", cascade="all, delete-orphan")


class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    knowledge_base_id = Column(UUID(as_uuid=True), ForeignKey("knowledge_bases.id", ondelete="CASCADE"), nullable=False)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    name = Column(String(500), nullable=False)
    type = Column(String(20), nullable=False)  # pdf | docx | txt | md | html | csv
    size = Column(Integer, default=0)
    status = Column(String(20), default="uploaded", nullable=False)  # uploaded | queued | processing | ready | failed
    object_key = Column(String(1000))  # MinIO object key
    chunk_count = Column(Integer, default=0)
    error_message = Column(Text)
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    processed_at = Column(DateTime)

    knowledge_base = relationship("KnowledgeBase", back_populates="documents")
    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    knowledge_base_id = Column(UUID(as_uuid=True), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    chunk_metadata = Column("metadata", JSON, default=dict)  # page, section, source, etc.
    token_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    document = relationship("Document", back_populates="chunks")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Conversations & Messages
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    chatbot_id = Column(UUID(as_uuid=True), ForeignKey("chatbots.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), default="New Conversation")
    message_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    chatbot = relationship("Chatbot", back_populates="conversations")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    conversation_id = Column(UUID(as_uuid=True), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    role = Column(String(20), nullable=False)  # user | assistant | system
    content = Column(Text, nullable=False)
    citations = Column(JSON, default=list)  # [{document_name, chunk_text, relevance_score, page}]
    message_metadata = Column("metadata", JSON, default=dict)  # {latency_ms, tokens_used, model, cache_hit, ...}
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    conversation = relationship("Conversation", back_populates="messages")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Evaluation
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class EvaluationDataset(Base):
    __tablename__ = "evaluation_datasets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, default="")
    question_count = Column(Integer, default=0)
    questions = Column(JSON, default=list)  # [{question, expected_answer, expected_chunks}]
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class EvaluationRun(Base):
    __tablename__ = "evaluation_runs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    dataset_id = Column(UUID(as_uuid=True), ForeignKey("evaluation_datasets.id"), nullable=False)
    chatbot_id = Column(UUID(as_uuid=True), ForeignKey("chatbots.id"), nullable=False)
    config_version = Column(Integer, nullable=False)
    status = Column(String(20), default="pending", nullable=False)  # pending | running | completed | failed
    metrics = Column(JSON, default=dict)  # All computed metrics
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime)


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Support & Communications
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class SupportThread(Base):
    __tablename__ = "support_threads"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    subject = Column(String(255), nullable=False)
    category = Column(String(50), default="technical", nullable=False)  # technical | billing | integration | general
    status = Column(String(20), default="open", nullable=False)  # open | in_progress | resolved
    priority = Column(String(20), default="medium", nullable=False)  # low | medium | high | urgent
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    tenant = relationship("Tenant", back_populates="support_threads")
    messages = relationship("SupportMessage", back_populates="thread", cascade="all, delete-orphan", order_by="SupportMessage.created_at")


class SupportMessage(Base):
    __tablename__ = "support_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    thread_id = Column(UUID(as_uuid=True), ForeignKey("support_threads.id", ondelete="CASCADE"), nullable=False)
    sender_type = Column(String(20), nullable=False)  # client | admin
    sender_name = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    thread = relationship("SupportThread", back_populates="messages")


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# LLM Gateway Telemetry & Cost Ledger
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class LLMRequestLog(Base):
    __tablename__ = "llm_requests"

    id = Column(UUID(as_uuid=True), primary_key=True, default=gen_uuid)
    tenant_id = Column(UUID(as_uuid=True), nullable=False)
    request_id = Column(String(64), nullable=False, index=True)
    conversation_id = Column(String(64), nullable=True)
    provider = Column(String(50), nullable=False)
    model = Column(String(100), nullable=False)
    routing_policy = Column(String(50), default="balanced", nullable=False)
    routing_reason = Column(String(255), default="")
    query_complexity = Column(String(20), default="normal", nullable=False)
    input_tokens = Column(Integer, default=0)
    output_tokens = Column(Integer, default=0)
    total_tokens = Column(Integer, default=0)
    estimated_cost = Column(Float, default=0.0)
    latency_ms = Column(Float, default=0.0)
    ttft_ms = Column(Float, default=0.0)
    retry_count = Column(Integer, default=0)
    fallback_used = Column(Boolean, default=False)
    cache_hit = Column(Boolean, default=False)
    cache_type = Column(String(20), nullable=True)  # exact | semantic | None
    status = Column(String(20), default="success", nullable=False)  # success | error | interrupted
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
