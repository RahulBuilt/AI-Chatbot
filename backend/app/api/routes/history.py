from fastapi import APIRouter
from app.core.database import get_async_db

router = APIRouter(prefix="/history", tags=["history"])

@router.get("/{session_id}")
async def get_history(session_id: str):
    db = get_async_db()
    chats = await db["chat_history"].find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("_id", 1).to_list(100)
    return chats