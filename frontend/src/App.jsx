import { BrowserRouter, NavLink, Routes, Route } from "react-router-dom";
import { Overview, Explore, Insights, Predict, Assistant, Compare, About } from "./pages";
import "./app.css";

const pages = [
  ["/", "Overview", <Overview />],
  ["/explore", "Explore", <Explore />],
  ["/insights", "Insights", <Insights />],
  ["/predict", "Predict", <Predict />],
  ["/assistant", "Assistant", <Assistant />],
  ["/compare", "Compare", <Compare />],
  ["/about", "About", <About />],
];

export default function App() {
  return (
    <BrowserRouter>
      <nav>
        <b>GameScope</b>
        {pages.map(([path, name]) => <NavLink key={path} to={path} end>{name}</NavLink>)}
      </nav>
      <main>
        <Routes>
          {pages.map(([path, name, page]) => <Route key={name} path={path} element={page} />)}
        </Routes>
      </main>
    </BrowserRouter>
  );
}