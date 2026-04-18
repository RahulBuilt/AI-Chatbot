from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
from app.core.config import get_settings

settings = get_settings()

# Async client for FastAPI endpoints
async_client = AsyncIOMotorClient(settings.mongodb_uri)
async_db = async_client[settings.mongodb_db_name]

# Sync client for LangChain (required by langchain-mongodb)
sync_client = MongoClient(settings.mongodb_uri)
sync_db = sync_client[settings.mongodb_db_name]

def get_async_db():
    return async_db

def get_sync_db():
    return sync_db