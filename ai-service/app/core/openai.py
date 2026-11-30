
import os

from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()


class OpenAIService:
    def __init__(self):
        api_key = os.getenv("OPENAI_API_KEY")

        if not api_key:
            raise RuntimeError(
                "OPENAI_API_KEY is missing. Check ai-service/.env"
            )

        self.client = AsyncOpenAI(api_key=api_key)

        # Chat model
        self.chat_model = os.getenv(
            "OPENAI_CHAT_MODEL",
            "gpt-4o-mini"
        )

        # Embedding model
        self.embedding_model = os.getenv(
            "OPENAI_EMBEDDING_MODEL",
            "text-embedding-3-small"
        )

        self.embedding_dimensions = int(
            os.getenv("OPENAI_EMBEDDING_DIMENSIONS", "768")
        )

        # Audio transcription model
        self.transcription_model = os.getenv(
            "OPENAI_TRANSCRIPTION_MODEL",
            "gpt-4o-mini-transcribe"
        )

    async def generate_embeddings(
        self,
        texts: list[str]
    ) -> list[list[float]]:

        response = await self.client.embeddings.create(
            model=self.embedding_model,
            input=texts,
            dimensions=self.embedding_dimensions
        )

        return [
            item.embedding
            for item in response.data
        ]

    async def generate_response(
        self,
        messages: list[dict[str, str]],
        max_tokens: int = 1200,
        response_format=None
    ) -> str:

        kwargs = {
            "model": self.chat_model,
            "messages": messages,
            "max_tokens": max_tokens,
        }

        if response_format:
            if response_format.get("type") == "json_schema":
                schema = response_format.get("json_schema", {})

                if "properties" in schema:
                    json_schema = {
                        "name": "generated_output",
                        "strict": False,
                        "schema": schema,
                    }
                else:
                    json_schema = schema

                kwargs["response_format"] = {
                    "type": "json_schema",
                    "json_schema": json_schema,
                }
            else:
                kwargs["response_format"] = response_format

        response = await self.client.chat.completions.create(
            **kwargs
        )

        message = response.choices[0].message

        if message.refusal:
            raise RuntimeError(
                f"OpenAI refused the request: {message.refusal}"
            )

        return message.content or ""

    async def transcribe_audio(
        self,
        audio_path: str
    ) -> str:

        with open(audio_path, "rb") as audio_file:
            response = await self.client.audio.transcriptions.create(
                model=self.transcription_model,
                file=audio_file,
                response_format="text",
            )

        transcript = (
            response
            if isinstance(response, str)
            else response.text
        )

        if not transcript or not transcript.strip():
            raise ValueError(
                "OpenAI returned an empty transcription"
            )

        return transcript.strip()


openai_ai = OpenAIService()
