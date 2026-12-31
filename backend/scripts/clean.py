from pathlib import Path
import numpy as np
import pandas as pd

BASE = Path(__file__).resolve().parents[1]
df = pd.read_csv(next((BASE / "data/raw").glob("*.csv")))
print(df.info(), df.isna().sum(), sep="\n")
start = len(df)

df = df.dropna(subset=["Name", "Genre"])
# The same game on two platforms is NOT a duplicate
df = df.drop_duplicates(subset=["Name", "Platform", "Year_of_Release"])

# User_Score holds text such as 'tbd'
df["User_Score"] = pd.to_numeric(df["User_Score"], errors="coerce")
df["Year_of_Release"] = pd.to_numeric(df["Year_of_Release"], errors="coerce")
df.loc[df["Year_of_Release"] > 2016, "Year_of_Release"] = np.nan
df["Publisher"] = df["Publisher"].fillna("Unknown")
df["Rating"] = df["Rating"].fillna("Unknown")

df.to_csv(BASE / "data/games_clean.csv", index=False)
print(f"Rows: {start} -> {len(df)}")