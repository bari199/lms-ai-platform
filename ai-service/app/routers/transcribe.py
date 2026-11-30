
import asyncio
import subprocess
import os
import tempfile
from pathlib import Path
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import AnyHttpUrl, BaseModel

from app.core.openai import openai_ai
from app.core.security import verify_internal_token


router = APIRouter(
    prefix="/internal",
    tags=["Transcription"],
    dependencies=[Depends(verify_internal_token)],
)

MAX_VIDEO_SIZE = 2 * 1024 * 1024 * 1024  # 2 GB
AUDIO_SEGMENT_SECONDS = 600


class TranscriptionRequest(BaseModel):
    video_url: AnyHttpUrl


async def download_video(video_url: str, destination: Path) -> None:
    parsed_url = urlparse(video_url)

    if parsed_url.scheme != "https" or not parsed_url.hostname:
        raise HTTPException(
            status_code=400,
            detail="A valid HTTPS video URL is required",
        )

    downloaded_size = 0

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(120.0, connect=20.0),
            follow_redirects=False,
        ) as client:
            async with client.stream("GET", video_url) as response:
                response.raise_for_status()

                content_length = response.headers.get("content-length")
                if content_length and int(content_length) > MAX_VIDEO_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Video exceeds the 2 GB limit",
                    )

                with destination.open("wb") as video_file:
                    async for chunk in response.aiter_bytes(1024 * 1024):
                        downloaded_size += len(chunk)

                        if downloaded_size > MAX_VIDEO_SIZE:
                            raise HTTPException(
                                status_code=413,
                                detail="Video exceeds the 2 GB limit",
                            )

                        video_file.write(chunk)

    except HTTPException:
        raise
    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Video download failed: {str(error)}",
        ) from error



async def extract_audio_chunks(
    video_path: Path,
    output_pattern: Path,
) -> None:
    command = [
        "ffmpeg",
        "-y",
        "-i", str(video_path),
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-b:a", "64k",
        "-f", "segment",
        "-segment_time", str(AUDIO_SEGMENT_SECONDS),
        "-reset_timestamps", "1",
        str(output_pattern),
    ]

    try:
        # Run FFmpeg in a background thread.
        # This avoids Windows asyncio subprocess limitations.
        process = await asyncio.to_thread(
            subprocess.run,
            command,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            timeout=1800,
            check=False,
        )

    except FileNotFoundError as error:
        raise RuntimeError(
            "FFMPEG_NOT_INSTALLED: FFmpeg executable was not found"
        ) from error

    except subprocess.TimeoutExpired as error:
        raise RuntimeError("AUDIO_EXTRACTION_TIMEOUT") from error

    if process.returncode != 0:
        error_message = process.stderr.decode(errors="replace")[-2000:]
        raise RuntimeError(
            f"AUDIO_EXTRACTION_FAILED: {error_message}"
        )



@router.post("/lectures/{lecture_id}/transcribe")
async def transcribe_lecture(
    lecture_id: str,
    payload: TranscriptionRequest,
    request: Request,
):
    pool = request.app.state.db_pool

    async with pool.acquire() as connection:
        lecture = await connection.fetchrow(
            """
            SELECT id, transcript
            FROM lectures
            WHERE id = $1
            """,
            lecture_id,
        )

    if not lecture:
        raise HTTPException(
            status_code=404,
            detail="LECTURE_NOT_FOUND",
        )

    existing_transcript = lecture["transcript"]

    if existing_transcript and existing_transcript.strip():
        return {
            "lecture_id": lecture_id,
            "transcript": existing_transcript,
            "status": "already_exists",
        }

    with tempfile.TemporaryDirectory(prefix="lecture-transcription-") as temp:
        temp_dir = Path(temp)
        video_path = temp_dir / "lecture-video"
        output_pattern = temp_dir / "audio-%03d.mp3"

        await download_video(
            str(payload.video_url),
            video_path,
        )

        await extract_audio_chunks(
            video_path,
            output_pattern,
        )

        audio_chunks = sorted(temp_dir.glob("audio-*.mp3"))

        if not audio_chunks:
            raise HTTPException(
                status_code=422,
                detail="No audio could be extracted from this video",
            )

        transcript_parts = []

        for audio_path in audio_chunks:
            transcript_part = await openai_ai.transcribe_audio(
                str(audio_path)
            )
            transcript_parts.append(transcript_part)

        transcript = "\n\n".join(transcript_parts).strip()

    if not transcript:
        raise HTTPException(
            status_code=422,
            detail="TRANSCRIPTION_EMPTY",
        )

    async with pool.acquire() as connection:
        async with connection.transaction():
            updated = await connection.fetchrow(
                """
                UPDATE lectures
                SET transcript = $2
                WHERE id = $1
                  AND (
                    transcript IS NULL
                    OR BTRIM(transcript) = ''
                  )
                RETURNING id, transcript
                """,
                lecture_id,
                transcript,
            )

            if updated:
                saved_transcript = updated["transcript"]
                status = "completed"
            else:
                saved_transcript = await connection.fetchval(
                    """
                    SELECT transcript
                    FROM lectures
                    WHERE id = $1
                    """,
                    lecture_id,
                )
                status = "already_exists"

    if not saved_transcript:
        raise HTTPException(
            status_code=404,
            detail="LECTURE_NOT_FOUND",
        )

    return {
        "lecture_id": lecture_id,
        "transcript": saved_transcript,
        "status": status,
    }
