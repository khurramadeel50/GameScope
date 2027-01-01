# GameScope: Video Game Market Intelligence

A web application for exploring historical video game sales, estimating a game's global sales and asking gaming-market questions with source references. Built as an Introduction to Data Science semester project.

- **Live dashboard:** https://gamescope-web.onrender.com
- **Backend API:** https://gamescope-api-yko5.onrender.com ([API docs](https://gamescope-api-yko5.onrender.com/docs))

> The free backend sleeps when unused, so the first request can take about a minute.

## Features

- KPI cards, key findings and interactive Recharts graphs
- Filters by genre, platform, publisher and year
- Searchable, sortable, paged game table
- Side-by-side game comparison
- Global sales prediction with model limitations
- RAG assistant with source snippets

## Dataset

[Video Game Sales with Ratings](https://www.kaggle.com/datasets/rush4ratio/video-game-sales-with-ratings) from Kaggle, with data up to December 2016. Sales are in millions of copies.

**Cleaning:** removed rows without a name or genre and duplicates of name, platform and year; converted `User_Score` text such as "tbd" to missing values; treated years after 2016 as missing; labelled missing publishers and ratings "Unknown". Missing scores were not filled in.

## Key findings

| Measure | Result |
|---|---|
| Unique game names | 11,562 |
| Total sales | 8,917.87 million copies |
| Best-selling genre | Action (1,745.27 million) |
| Leading publisher | Nintendo (1,788.81 million) |
| Largest region | North America (4,400.84 million) |

The full analysis is in `notebooks/eda.ipynb`.

## Machine learning

A Random Forest Regressor trained on releases up to 2012 and tested on later releases.
Inputs: platform, genre, publisher, age rating, release year and critic score. Regional sales are excluded to prevent data leakage.

| Model | MAE | RMSE | R² |
|---|---|---|---|
| Baseline (median) | 0.452 | 1.273 | -0.062 |
| Random Forest | 0.399 | 1.050 | 0.277 |

The model beats the baseline, but its accuracy is modest.

## RAG assistant

Documents in `backend/docs` are split into chunks, embedded with `gemini-embedding-001` and stored in a FAISS index. The four closest chunks are given to a Gemini model, which answers with references. Dataset totals are calculated with Pandas.

## Architecture

```
Kaggle CSV -> Pandas cleaning -> FastAPI -> React + Recharts
                             -> Random Forest -> /predict
Documents  -> chunks -> embeddings -> FAISS  -> /chat
```

**Technologies:** Python, Pandas, NumPy, Matplotlib, Seaborn, scikit-learn, LangChain, FAISS, Gemini API, FastAPI, React, Vite, Recharts, Docker, Render.

## Run locally

Requires Python 3.12, Node.js and a Google AI Studio API key.

**Backend** (Windows PowerShell, from the project folder):

```powershell
py -3.12 -m venv .venv
.venv\Scripts\activate
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app
```

Create `backend/.env` first:

```
GOOGLE_API_KEY=your_key_here
LLM_MODEL=gemini-3.1-flash-lite
```

**Frontend** (second terminal):

```powershell
cd frontend
npm install
npm run dev
```

Create `frontend/.env` with `VITE_API_URL=http://localhost:8000`.

**Docker** (from `backend`):

```powershell
docker build -t gamescope-api .
docker run --rm -p 8000:8000 --env-file .env gamescope-api
```

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service check |
| GET | `/filters` | Filter options |
| GET | `/dashboard` | KPIs and chart data |
| GET | `/games` | Search, sort and pages |
| POST | `/predict` | Sales estimate |
| GET | `/metrics` | Model results |
| POST | `/chat` | RAG assistant |

## Screenshots

![Overview](screenshots/overview.png)
![Insights](screenshots/insights.png)
![Prediction](screenshots/predict.png)
![Assistant](screenshots/assistant.png)

## Limitations

- The data ends in 2016 and many games have no review scores.
- Marketing budget and brand strength are not included.
- The assistant depends on free-tier API quotas.
