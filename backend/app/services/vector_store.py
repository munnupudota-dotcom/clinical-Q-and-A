import os
import pickle
import numpy as np

from app.services.embedding import EmbeddingService

import faiss
class VectorStore:
    """Dual-store: patient records + medical knowledge base."""

    def __init__(self, dim: int = 384, base_path: str = "./data/vectors"):
        self.dim = dim
        self.base_path = base_path
        self.embedder = EmbeddingService()
        os.makedirs(base_path, exist_ok=True)

        self.patient_index = None
        self.patient_texts = []
        self.patient_metadata = []

        self.kb_index = None
        self.kb_texts = []
        self.kb_metadata = []

        self._load("patient")
        self._load("kb")

    def _index_path(self, kind):
        return os.path.join(self.base_path, f"{kind}.index")

    def _meta_path(self, kind):
        return os.path.join(self.base_path, f"{kind}.pkl")

    def _load(self, kind):
        index_path = self._index_path(kind)
        meta_path = self._meta_path(kind)

        if os.path.exists(index_path) and os.path.exists(meta_path):
            try:
                idx = faiss.read_index(index_path)
                with open(meta_path, "rb") as f:
                    data = pickle.load(f)
                texts = data["texts"]
                metadata = data["metadata"]
                print(f"[vector_store] Loaded {idx.ntotal} vectors from {kind}")
            except Exception as e:
                print(f"[vector_store] Failed to load {kind}: {e} - starting fresh")
                idx = faiss.IndexFlatL2(self.dim)
                texts, metadata = [], []
        else:
            idx = faiss.IndexFlatL2(self.dim)
            texts, metadata = [], []
            print(f"[vector_store] Created new index: {kind}")

        if kind == "patient":
            self.patient_index = idx
            self.patient_texts = texts
            self.patient_metadata = metadata
        else:
            self.kb_index = idx
            self.kb_texts = texts
            self.kb_metadata = metadata

    def _save(self, kind):
        if kind == "patient":
            idx, texts, metadata = self.patient_index, self.patient_texts, self.patient_metadata
        else:
            idx, texts, metadata = self.kb_index, self.kb_texts, self.kb_metadata

        faiss.write_index(idx, self._index_path(kind))
        with open(self._meta_path(kind), "wb") as f:
            pickle.dump({"texts": texts, "metadata": metadata}, f)
        print(f"[vector_store] Saved {idx.ntotal} vectors to {kind}")

    def add_patient(self, texts, metadata, patient_id=None):
        """Index patient chunks with mandatory ownership metadata."""
        if not texts:
            return
        if patient_id is None:
            raise ValueError("patient_id is required when indexing patient records")
        if len(texts) != len(metadata):
            raise ValueError("texts and metadata must have the same length")

        embeddings = self.embedder.embed(texts)
        if embeddings.size == 0:
            return
        safe_metadata = []
        for item in metadata:
            meta = dict(item)
            meta["patient_id"] = patient_id
            safe_metadata.append(meta)

        self.patient_index.add(embeddings)
        self.patient_texts.extend(texts)
        self.patient_metadata.extend(safe_metadata)
        self._save("patient")

    def search_patient(self, query, patient_id=None, k=5):
        """Search only one patient's records; fail closed without an owner ID."""
        if patient_id is None or self.patient_index.ntotal == 0:
            return []
        q = self.embedder.embed([query])
        if q.size == 0:
            return []

        # Search the complete index before filtering. Searching only k*4 first
        # can miss relevant chunks when another patient's records dominate.
        distances, indices = self.patient_index.search(q, self.patient_index.ntotal)
        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx < 0 or idx >= len(self.patient_texts):
                continue
            meta = self.patient_metadata[idx]
            if str(meta.get("patient_id")) != str(patient_id):
                continue
            results.append({
                "text": self.patient_texts[idx],
                "metadata": meta,
                "score": float(1 / (1 + dist)),
            })
            if len(results) >= k:
                break
        return results

    def add_kb(self, texts, metadata):
        if not texts:
            return
        embeddings = self.embedder.embed(texts)
        if embeddings.size == 0:
            return
        self.kb_index.add(embeddings)
        self.kb_texts.extend(texts)
        self.kb_metadata.extend(metadata)
        self._save("kb")

    def search_kb(self, query, k=3):
        if self.kb_index.ntotal == 0:
            return []
        q = self.embedder.embed([query])
        if q.size == 0:
            return []
        distances, indices = self.kb_index.search(q, min(k, self.kb_index.ntotal))
        results = []
        for dist, idx in zip(distances[0], indices[0]):
            if idx < len(self.kb_texts):
                results.append({
                    "text": self.kb_texts[idx],
                    "metadata": self.kb_metadata[idx],
                    "score": float(1 / (1 + dist)),
                })
        return results

    def add(self, texts, metadata, patient_id=None):
        self.add_patient(texts, metadata, patient_id=patient_id)

    def search(self, query, patient_id=None, k=5):
        return self.search_patient(query, patient_id=patient_id, k=k)
