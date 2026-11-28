
import numpy as np
from sentence_transformers import SentenceTransformer


class EmbeddingService:
    def __init__(self):
        print("[embedding] Loading local SentenceTransformer model on CPU...")

        self.model = SentenceTransformer(
            "sentence-transformers/all-MiniLM-L6-v2",
            device="cpu"
        )

        print("[embedding] Model loaded successfully on CPU.")

    def embed(self, texts):
        if not texts:
            return np.zeros((0, 384), dtype="float32")

        embeddings = self.model.encode(
            texts,
            convert_to_numpy=True,
            show_progress_bar=False
        )

        return embeddings.astype("float32")
