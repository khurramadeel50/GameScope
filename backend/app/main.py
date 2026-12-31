import json, os
from pathlib import Path
import joblib, pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE = Path(__file__).resolve().parents[1]
df = pd.read_csv(BASE / "data/games_clean.csv")
model = joblib.load(BASE / "models/model.joblib")
app = FastAPI(title="GameScope API")
app.add_middleware(CORSMiddleware,
    allow_origins=os.getenv("FRONTEND_URL", "http://localhost:5173").split(","),
    allow_methods=["*"], allow_headers=["*"])

def records(d):
    return json.loads(d.to_json(orient="records"))

def subset(genre="", platform="", publisher="", year=0):
    d = df
    if genre: d = d[d.Genre == genre]
    if platform: d = d[d.Platform == platform]
    if publisher: d = d[d.Publisher == publisher]
    if year: d = d[d.Year_of_Release == year]
    return d

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/filters")
def filters():
    cols = ["Genre", "Platform", "Publisher", "Year_of_Release"]
    return {c: sorted(df[c].dropna().unique().tolist()) for c in cols}

@app.get("/dashboard")
def dashboard(genre: str = "", platform: str = "", publisher: str = "", year: int = 0):
    d = subset(genre, platform, publisher, year)
    def total(col, n=10):
        return records(d.groupby(col).Global_Sales.sum().nlargest(n).reset_index())
    trend = d.groupby("Year_of_Release").agg(
        sales=("Global_Sales", "sum"), releases=("Name", "count")).reset_index()
    regions = d[["NA_Sales", "EU_Sales", "JP_Sales", "Other_Sales"]].sum()
    return {
        "kpis": {"games": int(d.Name.nunique()), "sales": round(float(d.Global_Sales.sum()), 2),
                 "platforms": int(d.Platform.nunique()), "genres": int(d.Genre.nunique())},
        "by_genre": total("Genre", 15), "publishers": total("Publisher"),
        "trend": records(trend),
        "regions": [{"region": k, "sales": round(float(v), 2)} for k, v in regions.items()],
        "top_games": records(d.nlargest(10, "Global_Sales"))}

@app.get("/games")
def games(search: str = "", sort: str = "Global_Sales", asc: bool = False, page: int = 1):
    d = df[df.Name.str.contains(search, case=False, regex=False)]
    if sort in d.columns: d = d.sort_values(sort, ascending=asc)
    start = (max(page, 1) - 1) * 20
    return {"total": len(d), "rows": records(d.iloc[start:start + 20])}

class Game(BaseModel):
    Platform: str
    Genre: str
    Publisher: str
    Rating: str = "Unknown"
    Year_of_Release: int = Field(ge=1980, le=2016)
    Critic_Score: float | None = Field(default=None, ge=0, le=100)

@app.post("/predict")
def predict(game: Game):
    X = pd.DataFrame([game.model_dump()]).astype({"Critic_Score": float})
    return {"global_sales_millions": round(float(model.predict(X)[0]), 3),
            "note": "Estimate from 1980-2016 data, not a guarantee."}

@app.get("/metrics")
def metrics():
    return json.loads((BASE / "models/metrics.json").read_text())


from dotenv import load_dotenv
from .rag import answer
load_dotenv(BASE / ".env")

class Question(BaseModel):
    question: str = Field(min_length=3, max_length=500)

@app.post("/chat")
def chat(q: Question):
    text = q.question.lower()
    genre = next((g for g in df.Genre.unique() if g.lower() in text), "")
    d = subset(genre=genre)
    facts = (f"Scope: {genre or 'all genres'}. Total sales: {d.Global_Sales.sum():.1f} million. "
             f"Top games: {d.groupby('Name').Global_Sales.sum().nlargest(5).round(2).to_dict()}")
    return answer(q.question, facts)