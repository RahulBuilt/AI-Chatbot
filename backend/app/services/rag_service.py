import os
import uuid
from typing import AsyncGenerator, List, Optional
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_mongodb import MongoDBAtlasVectorSearch
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from langchain.callbacks.streaming_stdout import StreamingStdOutCallbackHandler
from langchain_core.callbacks import CallbackManagerForLLMRun
from app.core.config import get_settings
from app.core.database import get_sync_db
import tiktoken

settings = get_settings()

SYSTEM_PROMPT = """You are Qapita's AI assistant, an expert in equity management, 
cap tables, ESOPs, and startup finance. Answer questions based on the provided 
document context with source-grounded citations.

Context from documents:
{context}

Instructions:
- Answer precisely using only the provided context
- Cite the page number or section when possible
- If the answer is not in the context, say "I couldn't find this in the uploaded documents"
- Format numbers clearly (percentages, share counts, valuations)

Question: {question}

Answer:"""

def count_tokens(text: str, model: str = "gpt-4o") -> int:
    try:
        enc = tiktoken.encoding_for_model(model)
        return len(enc.encode(text))
    except Exception:
        return len(text) // 4  # fallback estimate

def calculate_cost(input_tokens: int, output_tokens: int, model: str) -> float:
    # GPT-4o pricing (per 1M tokens as of 2025)
    pricing = {
        "gpt-4o": {"input": 5.0, "output": 15.0},
        "gpt-4o-mini": {"input": 0.15, "output": 0.60},
    }
    rates = pricing.get(model, pricing["gpt-4o"])
    return (input_tokens * rates["input"] + output_tokens * rates["output"]) / 1_000_000

def get_embeddings():
    return OpenAIEmbeddings(
        model=settings.embedding_model,
        openai_api_key=settings.openai_api_key,
        dimensions=1536
    )

def get_vector_store(collection_name: Optional[str] = None):
    db = get_sync_db()
    collection = db[collection_name or settings.mongodb_collection_vectors]
    return MongoDBAtlasVectorSearch(
        collection=collection,
        embedding=get_embeddings(),
        index_name=settings.mongodb_vector_index,
        text_key="text",
        embedding_key="embedding"
    )

async def ingest_pdf(file_path: str, doc_id: str, filename: str) -> dict:
    """Load PDF, chunk it, embed it, store in MongoDB Atlas Vector Search."""
    loader = PyPDFLoader(file_path)
    pages = loader.load()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", ".", " ", ""]
    )
    chunks = splitter.split_documents(pages)

    # Enrich metadata
    for i, chunk in enumerate(chunks):
        chunk.metadata.update({
            "doc_id": doc_id,
            "filename": filename,
            "chunk_index": i,
            "total_chunks": len(chunks)
        })

    # Embed and store
    vector_store = get_vector_store()
    vector_store.add_documents(chunks)

    return {
        "doc_id": doc_id,
        "chunk_count": len(chunks),
        "page_count": len(pages)
    }

async def stream_rag_answer(
    question: str,
    session_id: str,
    doc_ids: Optional[List[str]] = None
) -> AsyncGenerator[str, None]:
    """Stream a RAG answer token by token using SSE."""
    vector_store = get_vector_store()

    # Optional: filter by specific uploaded docs
    search_kwargs = {"k": 5}
    if doc_ids:
        search_kwargs["pre_filter"] = {"doc_id": {"$in": doc_ids}}

    retriever = vector_store.as_retriever(search_kwargs=search_kwargs)

    # Retrieve relevant chunks
    docs = retriever.invoke(question)
    context = "\n\n---\n\n".join([
        f"[{d.metadata.get('filename','doc')} p.{d.metadata.get('page','')}]\n{d.page_content}"
        for d in docs
    ])

    prompt = PromptTemplate(
        input_variables=["context", "question"],
        template=SYSTEM_PROMPT
    )
    full_prompt = prompt.format(context=context, question=question)
    input_tokens = count_tokens(full_prompt)

    # Streaming LLM
    llm = ChatOpenAI(
        model=settings.llm_model,
        openai_api_key=settings.openai_api_key,
        streaming=True,
        temperature=0.1,
    )

    full_answer = ""
    async for chunk in llm.astream(full_prompt):
        token = chunk.content
        full_answer += token
        yield f"data: {token}\n\n"

    output_tokens = count_tokens(full_answer)
    cost = calculate_cost(input_tokens, output_tokens, settings.llm_model)

    sources = [
        {
            "filename": d.metadata.get("filename", ""),
            "page": d.metadata.get("page", ""),
            "snippet": d.page_content[:200]
        }
        for d in docs
    ]

    # Send metadata as final SSE event
    import json
    meta = json.dumps({
        "event": "done",
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "cost_usd": round(cost, 6),
        "sources": sources
    })
    yield f"data: {meta}\n\n"

    # Persist to MongoDB
    db = get_sync_db()
    db[settings.mongodb_collection_chats].insert_one({
        "session_id": session_id,
        "question": question,
        "answer": full_answer,
        "sources": sources,
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "cost_usd": cost
    })