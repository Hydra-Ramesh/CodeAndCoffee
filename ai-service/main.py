from fastapi import FastAPI
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI(title="Code & Coffee AI Service", version="1.0.0")

@app.get("/health")
def health_check():
    return {"status": "OK", "service": "AI Service"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
