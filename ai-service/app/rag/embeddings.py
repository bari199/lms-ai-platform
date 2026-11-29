from app.core.openai import openai_ai

EMBEDDING_DIMENSIONS = 768


async def generate_embeddings(
    texts: list[str]
) -> list[list[float]]:

    if not texts:
        return []

    if any(not text.strip() for text in texts):
        raise ValueError("Embedding input cannot contain empty text.")

    embeddings = await openai_ai.generate_embeddings(texts)

    if len(embeddings) != len(texts):
        raise RuntimeError(
            "OpenAI returned an unexpected number of embeddings."
        )

    for embedding in embeddings:
        if len(embedding) != EMBEDDING_DIMENSIONS:
            raise RuntimeError(
                f"Expected {EMBEDDING_DIMENSIONS} dimensions, "
                f"got {len(embedding)}."
            )

    return embeddings