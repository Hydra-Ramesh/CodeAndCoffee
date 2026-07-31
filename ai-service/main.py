from fastapi import FastAPI, HTTPException, BackgroundTasks
from pydantic import BaseModel
from dotenv import load_dotenv
import os
import requests
import io
from PyPDF2 import PdfReader
from qdrant_client import QdrantClient
from qdrant_client.http import models
from sentence_transformers import SentenceTransformer
import uuid

load_dotenv()

app = FastAPI(title="Code & Coffee AI Service", version="1.0.0")

# Initialize Qdrant Client (In-memory for development/demo, can connect to real cluster)
# Using memory because user said "everything for free and no use docker".
qdrant = QdrantClient(":memory:")

COLLECTION_NAME = "ai_knowledge_base"

# Initialize SentenceTransformer
# all-MiniLM-L6-v2 is fast and small, perfect for this.
model = SentenceTransformer('all-MiniLM-L6-v2')

# Create Qdrant collection if not exists
try:
    qdrant.get_collection(collection_name=COLLECTION_NAME)
except Exception:
    qdrant.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=models.VectorParams(
            size=384, # all-MiniLM-L6-v2 output dimension
            distance=models.Distance.COSINE
        )
    )

class IngestRequest(BaseModel):
    courseId: str
    lessonId: str
    pdfUrl: str

def process_and_ingest_pdf(req: IngestRequest):
    try:
        print(f"Downloading PDF from {req.pdfUrl}")
        response = requests.get(req.pdfUrl)
        response.raise_for_status()

        pdf_file = io.BytesIO(response.content)
        reader = PdfReader(pdf_file)
        
        text_chunks = []
        # Basic chunking: page by page for simplicity
        for page_num, page in enumerate(reader.pages):
            text = page.extract_text()
            if text and text.strip():
                text_chunks.append({
                    "text": text.strip(),
                    "page": page_num + 1,
                    "courseId": req.courseId,
                    "lessonId": req.lessonId
                })
        
        if not text_chunks:
            print("No text found in PDF.")
            return

        print(f"Extracted {len(text_chunks)} pages/chunks. Generating embeddings...")
        
        points = []
        for chunk in text_chunks:
            embedding = model.encode(chunk["text"]).tolist()
            point = models.PointStruct(
                id=str(uuid.uuid4()),
                vector=embedding,
                payload=chunk
            )
            points.append(point)

        print(f"Upserting {len(points)} points into Qdrant...")
        qdrant.upsert(
            collection_name=COLLECTION_NAME,
            points=points
        )
        print("Ingestion complete!")

    except Exception as e:
        print(f"Error during ingestion: {e}")

@app.post("/ingest")
async def ingest_document(req: IngestRequest, background_tasks: BackgroundTasks):
    if not req.pdfUrl:
        raise HTTPException(status_code=400, detail="pdfUrl is required")
    
    # Process in background so we don't block the Node.js caller
    background_tasks.add_task(process_and_ingest_pdf, req)
    
    return {"status": "Accepted", "message": "Document ingestion started in background"}

@app.get("/health")
def health_check():
    return {"status": "OK", "service": "AI Service"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
