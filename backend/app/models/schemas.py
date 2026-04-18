from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    token_count: Optional[int] = None

class ChatRequest(BaseModel):
    session_id: str
    message: str
    document_ids: Optional[List[str]] = None

class ChatResponse(BaseModel):
    session_id: str
    answer: str
    sources: List[dict] = []
    input_tokens: int = 0
    output_tokens: int = 0
    estimated_cost_usd: float = 0.0

class DocumentMeta(BaseModel):
    doc_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    page_count: int
    chunk_count: int
    upload_time: datetime = Field(default_factory=datetime.utcnow)
    size_bytes: int

class UploadResponse(BaseModel):
    doc_id: str
    filename: str
    chunk_count: int
    message: str