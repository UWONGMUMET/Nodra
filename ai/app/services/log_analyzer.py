import json
import re 
from dataclasses import dataclass
from typing import Any
from app.schemas.analysis import (
    AnalysisResult,
    AnomalyEvent,
    LogLevel
)

LOG_LEVELS: tuple[LogLevel, ...] = (
    "TRACE",
    "DEBUG",
    "INFO",
    "WARN",
    "ERROR",
    "FATAL",
    "UNKNOWN",
)

ANOMALY_LEVELS: set[LogLevel] = {
    "ERROR",
    "FATAL",
}

MAX_RETURNED_ANOMALIES = 100

LEVEL_ALIASES: dict[str, LogLevel] = {
    "WARNING": "WARN",
    "ERR": "ERROR",
    "CRITICAL": "FATAL",
    "NOTICE": "INFO",
}

TEXT_LOG_PATTERN = re.compile(
    r"^(?:(?P<timestamp>"
    r"\d{4}-\d{2}-\d{2}[T ]"
    r"\d{2}:\d{2}:\d{2}"
    r"(?:[.,]\d{1,9})?"
    r"(?:Z|[+-]\d{2}:?\d{2})?"
    r")\s+)?"
    r"\[?(?P<level>"
    r"TRACE|DEBUG|INFO|NOTICE|WARN|WARNING|"
    r"ERROR|ERR|FATAL|CRITICAL"
    r")\]?"
    r"(?:\s+|:\s*|-\s*)"
    r"(?:\[(?P<service>[^\]]+)\]\s*)?"
    r"(?P<message>.*)$",
    re.IGNORECASE,
)

@dataclass(frozen=True)
class ParsedLogLine:
    line_number: int
    timestamp: str | None
    level: LogLevel
    service: str | None
    message: str
    parsed: bool

def normalize_level(value: Any) -> LogLevel:
    if not isinstance(value, str):
        return "UNKNOWN"
    normalized = value.strip().upper()
    if normalized in LEVEL_ALIASES:
        return LEVEL_ALIASES[normalized]
    if normalized in LOG_LEVELS:
        return normalized
    return "UNKNOWN"

def optional_text(value: Any) -> str | None:
    if value is None:
        return None
    normalized = str(value).strip()
    return normalized if normalized else None

def first_scalar(
    payload: dict[str, Any],
    keys: tuple[str, ...],
) -> str | None:
    for key in keys:
        value = payload.get(key)
        if isinstance(value, (str, int, float, bool)):
            return str(value)
    return None

def parse_json_log(
    line_number: int,
    raw: str,
) -> ParsedLogLine | None:
    if not raw.startswith("{") or not raw.endswith("}"):
        return None

    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        return None

    if not isinstance(payload, dict):
        return None

    timestamp = first_scalar(
        payload,
        (
            "timestamp",
            "@timestamp",
            "time",
            "datetime",
            "date",
        ),
    )

    level = first_scalar(
        payload,
        (
            "level",
            "severity",
            "log_level",
            "logLevel",
        ),
    )

    service = first_scalar(
        payload,
        (
            "service",
            "service_name",
            "serviceName",
            "component",
            "logger",
            "source",
        ),
    )

    message = first_scalar(
        payload,
        (
            "message",
            "msg",
            "event",
            "description",
        ),
    )

    return ParsedLogLine(
        line_number=line_number,
        timestamp=optional_text(timestamp),
        level=normalize_level(level),
        service=optional_text(service),
        message=(message or raw).strip(),
        parsed=True,
    )

def parse_text_log(
    line_number: int,
    raw: str,
) -> ParsedLogLine:
    match = TEXT_LOG_PATTERN.match(raw)
    if match is None:
        return ParsedLogLine(
            line_number=line_number,
            timestamp=None,
            level="UNKNOWN",
            service=None,
            message=raw,
            parsed=False,
        )

    return ParsedLogLine(
        line_number=line_number,
        timestamp=optional_text(match.group("timestamp")),
        level=normalize_level(match.group("level")),
        service=optional_text(match.group("service")),
        message=match.group("message").strip(),
        parsed=True,
    )

def parse_log_line(
    line_number: int,
    raw: str,
) -> ParsedLogLine:
    normalized = raw.strip()

    json_log = parse_json_log(
        line_number,
        normalized,
    )
    if json_log is not None:
        return json_log

    return parse_text_log(
        line_number,
        normalized
    )

def create_empty_level_counts(
) -> dict[LogLevel, int]:
    return {
        level: 0
        for level in LOG_LEVELS
    }

def analyze_log_text(
    text: str,
) -> AnalysisResult:
    lines = text.splitlines()
    level_counts = create_empty_level_counts()

    anomalies: list[AnomalyEvent] = []

    blank_lines = 0
    parsed_lines = 0
    unparsed_lines = 0
    anomaly_count = 0

    for line_number, raw in enumerate(
        lines,
        start=1,
    ):
        if not raw.strip():
            blank_lines += 1
            continue

        event = parse_log_line(
            line_number,
            raw,
        )
        if event.parsed:
            parsed_lines += 1
        else:
            unparsed_lines += 1

        level_counts[event.level] += 1
        if event.level not in ANOMALY_LEVELS:
            continue

        anomaly_count += 1

        if len(anomalies) >= MAX_RETURNED_ANOMALIES:
            continue

        anomalies.append(
            AnomalyEvent(
                line_number=(
                    event.line_number
                ),
                timestamp=event.timestamp,
                level=event.level,
                service=event.service,
                message=event.message,
            )
        )

    return AnalysisResult(
        total_lines=len(lines),
        blank_lines=blank_lines,
        parsed_lines=parsed_lines,
        unparsed_lines=unparsed_lines,
        level_counts=level_counts,
        anomaly_count=anomaly_count,
        anomalies_truncated=anomaly_count > len(anomalies),
        anomalies=anomalies,
    )