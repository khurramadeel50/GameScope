import { useEffect, useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { api } from "./api";
import "./compare.css";
import "./assistant.css";
import "./explore.css";

// Loads data from the backend whenever the path changes
function useApi(path) {
  const [state, setState] = useState({});
  useEffect(() => {
    let active = true;
    api(path)
      .then(data => active && setState({ data }))
      .catch(e => active && setState({ error: e.message }));
    return () => { active = false; };
  }, [path]);
  return state;
}

function Status({ error }) {
  return <p className="notice">{error ? `${error}. Check that the backend is running.` : "⏳ Waking the server, this can take a minute..."}</p>;
}

function Chart({ title, data, x, y, line }) {
  const Box = line ? LineChart : BarChart;
  return (
    <section>
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={300}>
        <Box data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey={x} {...(line ? {} : { interval: 0, angle: -35, textAnchor: "end", height: 150 })} />
          <YAxis />
          <Tooltip />
          {line ? <Line dataKey={y} stroke="#4f46e5" dot={false} /> : <Bar dataKey={y} fill="#4f46e5" />}
        </Box>
      </ResponsiveContainer>
    </section>
  );
}

function Table({ rows }) {
  const cols = ["Name", "Platform", "Year_of_Release", "Genre", "Publisher", "Global_Sales"];
  return (
    <div className="scroll">
      <table>
        <thead><tr>{cols.map(c => <th key={c}>{c.replaceAll("_", " ")}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={i}>{cols.map(c => <td key={c}>{r[c] ?? "-"}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function Overview() {
  const { data, error } = useApi("/dashboard");
  if (!data) return <Status error={error} />;
  const topRegion = [...data.regions].sort((a, b) => b.sales - a.sales)[0];
  const labels = { games: "Games", sales: "Sales (million copies)", platforms: "Platforms", genres: "Genres" };
  const icons = { games: "🎮", sales: "💿", platforms: "🕹️", genres: "🏷️" };
  return (
    <>
      <h1>Video game market overview</h1>
      <div className="cards">
        {Object.entries(data.kpis).map(([k, v]) => (
          <div key={k}><span>{icons[k]} {labels[k]}</span><strong>{v.toLocaleString()}</strong></div>
        ))}
      </div>
      <h2>Key findings</h2>
      <ul>
        <li>Best-selling genre: {data.by_genre[0].Genre}</li>
        <li>Leading publisher: {data.publishers[0].Publisher}</li>
        <li>Largest sales region: {topRegion.region.replace("_Sales", "")}</li>
      </ul>
      <Chart title="Top publishers" data={data.publishers} x="Publisher" y="Global_Sales" />
    </>
  );
}

const genreIcons = { Action: "⚔️", Adventure: "🗺️", Fighting: "🥊", Misc: "🎲", Platform: "🍄", Puzzle: "🧩", Racing: "🏎️", "Role-Playing": "🧙", Shooter: "🎯", Simulation: "🛠️", Sports: "⚽", Strategy: "♟️" };

function GameCards({ rows, start = 0 }) {
  const top = Math.max(...rows.map(r => r.Global_Sales), 0.01);
  return (
    <div className="ex-grid">
      {rows.map((r, i) => (
        <div className="ex-card" key={i}>
          <span className="ex-rank">#{start + i + 1}</span>
          <div className="ex-icon">{genreIcons[r.Genre] ?? "🎮"}</div>
          <b>{r.Name}</b>
          <small>{r.Platform} · {r.Year_of_Release ?? "?"} · {r.Publisher}</small>
          <div className="ex-bar"><i style={{ width: `${(r.Global_Sales / top) * 100}%` }} /></div>
          <small>💿 {r.Global_Sales}M sold · ⭐ {r.Critic_Score ?? "-"}</small>
        </div>
      ))}
    </div>
  );
}

const noFilters = { genre: "", platform: "", publisher: "", year: "" };

export function Explore() {
  const options = useApi("/filters").data;
  const [filters, setFilters] = useState(noFilters);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Global_Sales");
  const [page, setPage] = useState(1);
  const [lucky, setLucky] = useState(null);
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { data: summary, error } = useApi(`/dashboard?${query}`);
  const list = useApi(`/games?search=${encodeURIComponent(search)}&sort=${sort}&page=${page}`);
  if (!options || !summary) return <Status error={error || list.error} />;

  const change = (key, value) => { setFilters({ ...filters, [key]: value }); setLucky(null); };
  const select = (key, column, label) => (
    <select value={filters[key]} onChange={e => change(key, e.target.value)}>
      <option value="">{label}</option>
      {options[column].map(o => <option key={o}>{o}</option>)}
    </select>
  );
  const surprise = () => setLucky(summary.top_games[Math.floor(Math.random() * summary.top_games.length)]);

  return (
    <>
      <div className="ex-hero">
        <h1>🗺️ Game Library</h1>
        <p>Pick a vibe, filter the loot and find your next favourite.</p>
        <div className="ex-stats">
          <div><b>{summary.kpis.games.toLocaleString()}</b>games</div>
          <div><b>{summary.kpis.sales.toLocaleString()}M</b>copies sold</div>
          <div><b>{summary.kpis.platforms}</b>platforms</div>
        </div>
      </div>
      <div className="ex-genres">
        {["", ...options.Genre].map(g => (
          <button key={g} className={filters.genre === g ? "on" : ""} onClick={() => change("genre", g)}>
            {g ? `${genreIcons[g] ?? "🎮"} ${g}` : "🌟 All"}
          </button>
        ))}
      </div>
      <div className="row">
        {select("platform", "Platform", "All platforms")}
        {select("publisher", "Publisher", "All publishers")}
        {select("year", "Year_of_Release", "All years")}
        <button onClick={() => { setFilters(noFilters); setLucky(null); }}>Reset 🔄</button>
        <button disabled={!summary.top_games.length} onClick={surprise}>Surprise me 🎲</button>
      </div>
      {lucky && <div className="ex-lucky">🎁 Your pick: <b>{lucky.Name}</b> ({lucky.Platform})</div>}
      <h2>🏆 Top games for these filters</h2>
      {summary.top_games.length ? <GameCards rows={summary.top_games} /> : <p>No games match. Try another filter.</p>}
      <h2>🔍 Search all games</h2>
      <div className="row">
        <input className="wide" placeholder="Type a game name..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
          <option value="Global_Sales">Sort by sales</option>
          <option value="Year_of_Release">Sort by year</option>
          <option value="Critic_Score">Sort by critic score</option>
        </select>
      </div>
      <p>The filters above don’t apply to this search.</p>
      {list.data && (
        <>
          <GameCards rows={list.data.rows} start={(page - 1) * 20} />
          <div className="row">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>⬅ Previous</button>
            <span>Page {page} of {Math.max(1, Math.ceil(list.data.total / 20))}</span>
            <button disabled={page * 20 >= list.data.total} onClick={() => setPage(page + 1)}>Next ➡</button>
          </div>
        </>
      )}
    </>
  );
}

export function Insights() {
  const { data, error } = useApi("/dashboard");
  if (!data) return <Status error={error} />;
  return (
    <>
      <h1>Insights</h1>
      <Chart title="Sales by release year" data={data.trend} x="Year_of_Release" y="sales" line />
      <p>The dataset ends in 2016, so the latest years are incomplete.</p>
      <Chart title="Releases by year" data={data.trend} x="Year_of_Release" y="releases" line />
      <Chart title="Sales by genre" data={data.by_genre} x="Genre" y="Global_Sales" />
      <Chart title="Sales by region" data={data.regions} x="region" y="sales" />
    </>
  );
}

export function Predict() {
  const options = useApi("/filters").data;
  const metrics = useApi("/metrics").data;
  const [game, setGame] = useState({ Platform: "PS4", Genre: "Action", Publisher: "Ubisoft", Rating: "M", Year_of_Release: 2015, Critic_Score: "80" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  if (!options) return <Status />;
  const change = key => e => { setGame({ ...game, [key]: e.target.value }); setResult(null); };
  const select = (key, list) => (
    <label>{key.replaceAll("_", " ")}
      <select value={game[key]} onChange={change(key)}>{list.map(o => <option key={o}>{o}</option>)}</select>
    </label>
  );
  async function run() {
    setError("");
    try {
      setResult(await api("/predict", {
        ...game,
        Year_of_Release: Number(game.Year_of_Release),
        Critic_Score: game.Critic_Score === "" ? null : Number(game.Critic_Score),
      }));
    } catch (e) { setError(e.message); }
  }
  return (
    <>
      <h1>Estimate global sales</h1>
      <div className="row">
        {select("Platform", options.Platform)}
        {select("Genre", options.Genre)}
        {select("Publisher", options.Publisher)}
        {select("Rating", ["E", "E10+", "T", "M", "Unknown"])}
        {select("Year_of_Release", options.Year_of_Release)}
        <label>Critic score (0 to 100, optional)
          <input type="number" min="0" max="100" value={game.Critic_Score} onChange={change("Critic_Score")} />
        </label>
      </div>
      <button onClick={run}>Predict sales</button>
      {error && <p>{error}</p>}
      {result && <p><strong>{result.global_sales_millions} million copies</strong><br />{result.note}</p>}
      {metrics && (
        <>
          <h2>How accurate is the model?</h2>
          <table>
            <thead><tr><th>Model</th><th>MAE</th><th>RMSE</th><th>R²</th></tr></thead>
            <tbody>
              {Object.entries(metrics).map(([name, m]) => (
                <tr key={name}><td>{name}</td><td>{m.MAE.toFixed(3)}</td><td>{m.RMSE.toFixed(3)}</td><td>{m.R2.toFixed(3)}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}

const topics = [
  ["📈", "Sales factors", "What factors matter to players when choosing a game?"],
  ["⚽", "Genre numbers", "What are the total sales for the Sports genre?"],
  ["🔞", "Age ratings", "What do ESRB age ratings mean?"],
  ["🕹️", "Consoles", "What is a video game console?"],
  ["🧩", "Genres", "How are video games grouped into genres?"],
  ["🏭", "Industry", "How does the video game industry work?"],
];

export function Assistant() {
  const [question, setQuestion] = useState("");
  const [chats, setChats] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask() {
    const q = question.trim();
    if (q.length < 3 || busy) return;
    setBusy(true);
    setError("");
    try {
      const reply = await api("/chat", { question: q });
      setChats(old => [{ question: q, ...reply }, ...old]); // newest first
      setQuestion("");
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  return (
    <>
      <div className="bot-hero">
        <div className="bot">🤖</div>
        <h1>Ask GameBot</h1>
        <p>Your gaming-market sidekick. Answers come with sources.</p>
      </div>
      <div className="row">
        <input className="wide" value={question} placeholder="Ask anything about the game market..."
          onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === "Enter" && ask()} />
        <button disabled={busy || question.trim().length < 3} onClick={ask}>{busy ? "Thinking..." : "Ask 🚀"}</button>
      </div>
      {error && <p className="notice">{error}</p>}
      {chats.map((c, i) => (
        <div key={chats.length - i}>
          <p className="asked">🧑‍💻 {c.question}</p>
          <div className="answer">🤖 {c.answer}
            <details><summary>Sources ({c.sources.length})</summary>
              <ul>{c.sources.map(x => <li key={x.id}>[{x.id}] {x.file}: {x.snippet}</li>)}</ul>
            </details>
          </div>
        </div>
      ))}
      <h2>Not sure what to ask? Tap a topic</h2>
      <div className="topics">
        {topics.map(([icon, title, q]) => (
          <button key={title} className="chip" onClick={() => setQuestion(q)}>
            <i>{icon}</i><b>{title}</b><small>{q}</small>
          </button>
        ))}
      </div>
      <h2>How GameBot works</h2>
      <div className="steps">
        <div>1️⃣ You ask a question</div>
        <div>2️⃣ FAISS finds matching document parts</div>
        <div>3️⃣ Gemini answers using them</div>
      </div>
    </>
  );
}

const ageRatings = { E: "Everyone", "E10+": "Everyone 10+", T: "Teen", M: "Mature 17+", AO: "Adults only", EC: "Early childhood", RP: "Rating pending" };

// Short description built only from values in the dataset
function GameSummary({ game }) {
  const { Critic_Score: critic, User_Score: user } = game;
  const vibe = critic == null ? "No critic score on record." :
    critic >= 90 ? "Critics called it a masterpiece tier game 🔥" :
    critic >= 75 ? "Critics were mostly positive 👍" :
    critic >= 50 ? "Critics had mixed feelings 😐" : "Critics were not impressed 👎";
  return (
    <div className="about-game">
      <p>{game.Name} is a {game.Genre} game published by {game.Publisher}{game.Developer ? ` and developed by ${game.Developer}` : ""}. It sold {game.Global_Sales} million copies on {game.Platform}.</p>
      <p>🔞 Age rating: {ageRatings[game.Rating] ?? "Not listed"}</p>
      <p>📝 Critics: {critic == null ? "no data" : `${critic}/100 from ${game.Critic_Count ?? "?"} reviews`}</p>
      <p>👥 Players: {user == null ? "no data" : `${user}/10 from ${game.User_Count ?? "?"} ratings`}</p>
      <p><b>{vibe}</b></p>
    </div>
  );
}

function Pick({ label, game, setGame }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ rows: [], total: 0, loading: true });
  const itemStyle = { display: "block", width: "100%", textAlign: "left", background: "#fff", color: "#111", border: 0, borderBottom: "1px solid #ddd", borderRadius: 0 };

  // Fetch 20 matches at a time; page 2 onwards is added to the list
  useEffect(() => {
    let active = true;
    setList(old => ({ ...old, loading: true }));
    api(`/games?search=${encodeURIComponent(text)}&page=${page}`)
      .then(d => active && setList(old => ({ rows: page === 1 ? d.rows : [...old.rows, ...d.rows], total: d.total, loading: false })))
      .catch(() => active && setList({ rows: [], total: 0, loading: false }));
    return () => { active = false; };
  }, [text, page]);

  return (
    <section onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <input className="wide" style={{ width: "100%", boxSizing: "border-box" }} placeholder={label} value={text}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={e => { setText(e.target.value); setPage(1); setOpen(true); }} />
      {open && (
        <div onMouseDown={e => e.preventDefault()}
          style={{ maxHeight: 280, overflowY: "auto", background: "#fff", border: "1px solid #999" }}>
          {list.rows.map((r, i) => (
            <button key={i} style={itemStyle} onClick={() => { setGame(r); setOpen(false); }}>
              {r.Name} ({r.Platform}, {r.Year_of_Release ?? "year unknown"})
            </button>
          ))}
          {list.loading && <p style={{ padding: 8 }}>Loading...</p>}
          {!list.loading && list.total === 0 && <p style={{ padding: 8 }}>No games found.</p>}
          {!list.loading && list.rows.length < list.total && (
            <button style={{ ...itemStyle, fontWeight: 700 }} onClick={() => setPage(page + 1)}>
              Show more ({list.rows.length} of {list.total})
            </button>
          )}
        </div>
      )}
      {game ? (
        <div className="fighter">
          <h2>{game.Name}</h2>
          <span>{game.Platform}</span><span>{game.Year_of_Release ?? "?"}</span>
          <span>{game.Genre}</span><span>{game.Publisher}</span>
          <GameSummary game={game} />
        </div>
      ) : <div className="fighter empty">❓<br />Waiting for your pick...</div>}
    </section>
  );
}

const matchups = [
  ["🔥 GTA vs COD", "Grand Theft Auto V", "Call of Duty: Black Ops"],
  ["🍄 Mario vs Pokemon", "Mario Kart Wii", "Pokemon Red"],
  ["⚽ FIFA 15 vs FIFA 16", "FIFA 15", "FIFA 16"],
  ["🧱 Minecraft vs Tetris", "Minecraft", "Tetris"],
];

const stats = [
  ["🌍 Global sales (M)", "Global_Sales"],
  ["🗽 North America (M)", "NA_Sales"],
  ["🏰 Europe (M)", "EU_Sales"],
  ["🗾 Japan (M)", "JP_Sales"],
  ["⭐ Critic score", "Critic_Score"],
];

export function Compare() {
  const [first, setFirst] = useState(null);
  const [second, setSecond] = useState(null);

  // Load both games of a ready-made matchup (best-selling version of each)
  async function quick(a, b) {
    const find = async name => (await api(`/games?search=${encodeURIComponent(name)}`)).rows[0];
    try {
      const [x, y] = await Promise.all([find(a), find(b)]);
      setFirst(x); setSecond(y);
    } catch { /* backend asleep: try again */ }
  }

  const winner = first && second && first.Global_Sales !== second.Global_Sales
    ? (first.Global_Sales > second.Global_Sales ? first : second) : null;

  return (
    <>
      <h1>Game Battle ⚔️</h1>
      <p>Pick two games and see who ate. No cap, just sales data.</p>
      <div className="row">
        {matchups.map(([label, a, b]) => <button key={label} onClick={() => quick(a, b)}>{label}</button>)}
      </div>
      <div className="two">
        <Pick label="🎮 Player 1: choose a game" game={first} setGame={setFirst} />
        <div className="vs">VS</div>
        <Pick label="🕹️ Player 2: choose a game" game={second} setGame={setSecond} />
      </div>
      {first && second && (
        <>
          <div className="winner">
            {winner ? `👑 ${winner.Name} (${winner.Platform}) takes the W on global sales` : "🤝 It's a tie on global sales"}
          </div>
          {stats.map(([label, key]) => {
            const x = first[key], y = second[key];
            const top = Math.max(x ?? 0, y ?? 0) || 1;
            return (
              <div className="stat" key={key}>
                <b>{x ?? "-"}</b>
                <div className="track left"><i style={{ width: `${((x ?? 0) / top) * 100}%` }} /></div>
                <span>{label}</span>
                <div className="track"><i style={{ width: `${((y ?? 0) / top) * 100}%` }} /></div>
                <b>{y ?? "-"}</b>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}

export function About() {
  return (
    <>
      <h1>About and methodology</h1>
      <h2>Data</h2>
      <p>Video Game Sales with Ratings from Kaggle. Sales are in millions of copies.</p>
      <h2>Cleaning</h2>
      <p>Removed rows without a name or genre and duplicates of name, platform and year. Converted text scores to numbers.</p>
      <h2>Model</h2>
      <p>Random Forest trained on releases up to 2012 and tested on later ones, compared with a median baseline.</p>
      <h2>Limitations</h2>
      <ul>
        <li>The data ends in 2016.</li>
        <li>Many games have no review scores.</li>
        <li>Marketing budget is not included, so estimates are rough.</li>
      </ul>
    </>
  );
}