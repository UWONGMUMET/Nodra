from typing import Annotated
from fastapi import (
    APIRouter,
    File,
    HTTPException,
    UploadFile,
    status
)

from app.schemas.analysis import AnalysisResult
from app.services.log_analyzer import analyze_log_text

router = APIRouter(tags=["analysis"])
@router.post("/analysis", response_model=AnalysisResult)
async def analyze_log(
    file: Annotated[
        UploadFile,
        File(description="Log file to analyze")
    ]  
)-> AnalysisResult:
    content = await file.read()
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise HTTPException(
            status_code = status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail = "Log file must use UTF-8 encoding"
        ) from error
    return analyze_log_text(text)
