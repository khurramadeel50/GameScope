import os
from functools import lru_cache
from pathlib import Path
from langchain_community.vectorstores import FAISS
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings

BASE = Path(__file__).resolve().parents[1]

@lru_cache
def load():
    emb = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")
    # Safe only because you created this index yourself
    store = FAISS.load_local(str(BASE / "index"), emb, allow_dangerous_deserialization=True)
    llm = ChatGoogleGenerativeAI(model=os.getenv("LLM_MODEL", "gemini-3.8-flash"))
    return store, llm

def answer(question, facts=""):
    store, llm = load()
    found = store.similarity_search(question, k=4)
    context = "\n\n".join(f"[{i+1}] {d.page_content}" for i, d in enumerate(found))
    prompt = ("Answer using only the context and dataset facts. Cite context as [1], [2]. "
              "If they are not enough, say you do not have enough evidence.\n\n"
              f"Dataset facts: {facts}\n\nContext:\n{context}\n\nQuestion: {question}")
    sources = [{"id": i+1, "file": Path(d.metadata["source"]).name,
                "snippet": d.page_content[:200]} for i, d in enumerate(found)]
    return {"answer": llm.invoke(prompt).text, "sources": sources}