from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    openai_api_key: str
    mongodb_uri: str
    mongodb_db_name: str = "qapita_rag"
    mongodb_collection_vectors: str = "document_vectors"
    mongodb_collection_chats: str = "chat_history"
    mongodb_vector_index: str = "vector_index"
    upload_dir: str = "./uploads"
    max_file_size_mb: int = 20
    chunk_size: int = 1000
    chunk_overlap: int = 200
    embedding_model: str = "text-embedding-3-large"
    llm_model: str = "gpt-4o"

    class Config:
        env_file = ".env"

@lru_cache()
def get_settings() -> Settings:
    return Settings()