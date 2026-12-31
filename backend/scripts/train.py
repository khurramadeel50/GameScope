from pathlib import Path
import json, joblib
import numpy as np, pandas as pd
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

BASE = Path(__file__).resolve().parents[1]
df = pd.read_csv(BASE / "data/games_clean.csv").dropna(subset=["Year_of_Release"])
cat = ["Platform", "Genre", "Publisher", "Rating"]
num = ["Year_of_Release", "Critic_Score"]
train, test = df[df.Year_of_Release <= 2012], df[df.Year_of_Release > 2012]

prep = ColumnTransformer([
    ("cat", OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=20), cat),
    ("num", SimpleImputer(strategy="median", add_indicator=True), num),
])
forest = Pipeline([("prep", prep), ("rf", RandomForestRegressor(
    n_estimators=150, min_samples_leaf=5, random_state=42, n_jobs=1))])
model = TransformedTargetRegressor(forest, func=np.log1p, inverse_func=np.expm1)

results = {}
for name, m in [("baseline", DummyRegressor(strategy="median")), ("random_forest", model)]:
    m.fit(train[cat + num], train.Global_Sales)
    p = m.predict(test[cat + num])
    results[name] = {
        "MAE": mean_absolute_error(test.Global_Sales, p),
        "RMSE": root_mean_squared_error(test.Global_Sales, p),
        "R2": r2_score(test.Global_Sales, p)}
print(results)
joblib.dump(model, BASE / "models/model.joblib", compress=3)
(BASE / "models/metrics.json").write_text(json.dumps(results, indent=2))