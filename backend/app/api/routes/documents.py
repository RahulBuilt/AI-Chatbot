import os
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from app.models.schemas import UploadResponse, DocumentMeta
from app.services.rag_service import ingest_pdf
from app.core.config import get_settings
from app.core.database import get_async_db

router = APIRouter(prefix="/documents", tags=["documents"])
settings = get_settings()

@router.post("/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are supported")

    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > settings.max_file_size_mb:
        raise HTTPException(413, f"File exceeds {settings.max_file_size_mb}MB limit")

    doc_id = str(uuid.uuid4())
    os.makedirs(settings.upload_dir, exist_ok=True)
    file_path = os.path.join(settings.upload_dir, f"{doc_id}.pdf")

    with open(file_path, "wb") as f:
        f.write(content)

    result = await ingest_pdf(file_path, doc_id, file.filename)

    # Save metadata to MongoDB
    db = get_async_db()
    await db["document_meta"].insert_one({
        "doc_id": doc_id,
        "filename": file.filename,
        "size_bytes": len(content),
        "chunk_count": result["chunk_count"],
        "page_count": result["page_count"]
    })

    return UploadResponse(
        doc_id=doc_id,
        filename=file.filename,
        chunk_count=result["chunk_count"],
        message=f"Successfully processed {result['page_count']} pages into {result['chunk_count']} chunks"
    )

@router.get("/list")
async def list_documents():
    db = get_async_db()
    docs = await db["document_meta"].find({}, {"_id": 0}).to_list(100)
    return docs

@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    db = get_async_db()
    await db["document_meta"].delete_one({"doc_id": doc_id})
    await db[settings.mongodb_collection_vectors].delete_many(
        {"metadata.doc_id": doc_id}
    )
    return {"message": f"Document {doc_id} deleted"}