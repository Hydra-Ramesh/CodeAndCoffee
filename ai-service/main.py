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

class ChatRequest(BaseModel):
    courseId: str
    query: str

@app.post("/chat")
async def chat_with_tutor(req: ChatRequest):
    if not req.query or not req.courseId:
        raise HTTPException(status_code=400, detail="courseId and query are required")
    
    # Generate embedding for the query
    query_vector = model.encode(req.query).tolist()
    
    # Search Qdrant for relevant context
    search_results = qdrant.search(
        collection_name=COLLECTION_NAME,
        query_vector=query_vector,
        query_filter=models.Filter(
            must=[
                models.FieldCondition(
                    key="courseId",
                    match=models.MatchValue(value=req.courseId)
                )
            ]
        ),
        limit=3
    )
    
    context_chunks = [hit.payload["text"] for hit in search_results if hit.payload]
    context_text = "\n\n".join(context_chunks)
    
    if not context_text:
        return {"answer": "I don't have any specific information from this course to answer your question."}
    
    # Import inside function to avoid startup crash if API key is missing until it's actually used
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain.prompts import PromptTemplate
        from langchain.schema.runnable import RunnableSequence
        
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash")
        
        prompt_template = """
        You are an expert AI tutor for a course. Answer the student's question based strictly on the provided course context.
        If the answer cannot be found in the context, politely state that you do not have enough information from the course materials.
        
        Context:
        {context}
        
        Question:
        {question}
        
        Answer:
        """
        
        prompt = PromptTemplate(
            input_variables=["context", "question"],
            template=prompt_template
        )
        
        chain = prompt | llm
        
        response = chain.invoke({"context": context_text, "question": req.query})
        return {"answer": response.content}
        
    except Exception as e:
        print(f"Error calling LLM: {e}")
        # Fallback if LLM fails (e.g., no API key)
        return {
            "answer": f"Found relevant context, but LLM generation failed. Here is the raw context:\n\n{context_text}"
        }

class GradeRequest(BaseModel):
    assignment_description: str
    student_answer: str

@app.post("/grade")
async def grade_assignment(req: GradeRequest):
    if not req.assignment_description or not req.student_answer:
        raise HTTPException(status_code=400, detail="assignment_description and student_answer are required")
        
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain.prompts import PromptTemplate
        
        llm = ChatGoogleGenerativeAI(model="gemini-1.5-flash")
        
        prompt_template = """
        You are an expert AI grader for a course. 
        You have been given the assignment description and the student's answer.
        Evaluate the student's answer based on the assignment description.
        Provide constructive feedback and a score from 0 to 100.
        
        Format your response EXACTLY like this (including the exactly 3 dashes between score and feedback):
        [Score: XX]
        ---
        [Your Feedback Here]
        
        Assignment:
        {assignment}
        
        Student's Answer:
        {answer}
        """
        
        prompt = PromptTemplate(
            input_variables=["assignment", "answer"],
            template=prompt_template
        )
        
        chain = prompt | llm
        
        response = chain.invoke({"assignment": req.assignment_description, "answer": req.student_answer})
        content = response.content
        
        # Parse score and feedback
        score = 0
        feedback = content
        
        if "---" in content:
            parts = content.split("---", 1)
            score_part = parts[0].strip()
            feedback = parts[1].strip()
            
            # Extract number from score_part e.g. [Score: 85]
            import re
            match = re.search(r'\d+', score_part)
            if match:
                score = int(match.group())
                
        return {"score": score, "feedback": feedback}
        
    except Exception as e:
        print(f"Error calling LLM for grading: {e}")
        return {
            "score": 0,
            "feedback": "Grading failed due to an internal error."
        }

@app.get("/health")
def health_check():
    return {"status": "OK", "service": "AI Service"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
