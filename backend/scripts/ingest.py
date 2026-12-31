import time
from pathlib import Path
from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_community.vectorstores import FAISS
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

BASE = Path(__file__).resolve().parents[1]
load_dotenv(BASE / ".env")

docs = []
for f in (BASE / "docs").iterdir():
    if f.suffix == ".pdf":
        docs += PyPDFLoader(str(f)).load()
    elif f.suffix == ".txt":
        docs += TextLoader(str(f), encoding="utf-8").load()

splitter = RecursiveCharacterTextSplitter(chunk_size=1500, chunk_overlap=150)
chunks = splitter.split_documents(docs)
print("Total chunks:", len(chunks))

emb = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")
store = None
for i in range(0, len(chunks), 40):
    batch = chunks[i:i + 40]
    for attempt in range(5):
        try:
            if store is None:
                store = FAISS.from_documents(batch, emb)
            else:
                store.add_documents(batch)
            break
        except Exception as e:
            if "429" not in str(e) or attempt == 4:
                raise
            print("Rate limit reached, waiting...")
            time.sleep(65)
    print(f"Embedded {i + len(batch)} of {len(chunks)}")
    if i + 40 < len(chunks):
        time.sleep(65)

store.save_local(str(BASE / "index"))
print("Index saved")