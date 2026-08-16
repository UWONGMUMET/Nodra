from fastapi import FastAPI
from app.api.health import router as health_router
from app.api.analysis import router as analysis_router

app = FastAPI(
    title="Nodra AI",
    version="0.1.0",
)

app.include_router(health_router)
app.include_router(analysis_router)

@app.get("/health")
async def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "nodra-ai"
    }