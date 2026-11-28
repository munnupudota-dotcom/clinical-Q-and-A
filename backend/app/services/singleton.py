"""Shared singleton instances for services."""
from app.services.vector_store import VectorStore

# Single shared instance across the entire app
vector_store = VectorStore()
