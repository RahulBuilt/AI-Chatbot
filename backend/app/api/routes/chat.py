from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.models.schemas import ChatRequest
from app.services.rag_service import stream_rag_answer

router = APIRouter(prefix="/chat", tags=["chat"])

@router.post("/stream")
async def chat_stream(req: ChatRequest):
    """Stream a RAG answer via Server-Sent Events."""
    return StreamingResponse(
        stream_rag_answer(req.message, req.session_id, req.document_ids),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )