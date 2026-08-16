from typing import Literal
from pydantic import BaseModel

LogLevel = Literal[
    "TRACE",
    "DEBUG",
    "INFO",
    "WARN",
    "ERROR",
    "FATAL",
    "UNKNOWN"
]

class AnomalyEvent(BaseModel):
    line_number: int
    timestamp: str | None
    level: LogLevel
    service: str | None
    message: str

class AnalysisResult(BaseModel):
    total_lines: int
    blank_lines: int
    parsed_lines: int
    unparsed_lines: int
    level_counts: dict[LogLevel, int]
    anomaly_count: int
    anomalies_truncated: bool
    anomalies: list[AnomalyEvent]