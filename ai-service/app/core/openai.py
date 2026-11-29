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

        self.chat_model = os.getenv(
            "OPENAI_CHAT_MODEL",
            "gpt-4o-mini"
        )

        self.embedding_model = os.getenv(
            "OPENAI_EMBEDDING_MODEL",
            "text-embedding-3-small"
        )

        self.embedding_dimensions = int(
            os.getenv("OPENAI_EMBEDDING_DIMENSIONS", "768")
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

                # Support existing Existing schema format.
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



openai_ai = OpenAIService()

