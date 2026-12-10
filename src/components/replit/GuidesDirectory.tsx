import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { GuideCard, type GuideCardData } from "./GuideCard";
import type { CategoryOption, BudgetOption } from "./HomeDiscovery";

const SORTS = ["Recently Reviewed", "Highest Confidence", "Price Low-High"] as const;
type SortMode = (typeof SORTS)[number];

function priceOf(p: string): number {
  const match = p.match(/\d[\d,]*/);
  return match ? parseInt(match[0].replace(/,/g, ""), 10) : 0;
}

interface GuidesDirectoryProps {
  guides: (GuideCardData & { updatedIso: string })[];
  categories: CategoryOption[];
  budgets: BudgetOption[];
}

export default function GuidesDirectory({ guides, categories, budgets }: GuidesDirectoryProps) {
  const [category, setCategory] = useState("All gifts");
  const [budgetId, setBudgetId] = useState("any");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("Recently Reviewed");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get("category");
    const b = params.get("budget");
    const q = params.get("q");
    if (c) setCategory(c);
    if (b) setBudgetId(b);
    if (q) setQuery(q);
  }, []);

  const update = (next: { category?: string; budgetId?: string }) => {
    const params = new URLSearchParams(window.location.search);
    if (next.category !== undefined) {
      if (next.category === "All gifts") params.delete("category");
      else params.set("category", next.category);
      setCategory(next.category);
    }
    if (next.budgetId !== undefined) {
      if (next.budgetId === "any") params.delete("budget");
      else params.set("budget", next.budgetId);
      setBudgetId(next.budgetId);
    }
    const qs = params.toString();
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = guides.filter((g) => {
      if (category !== "All gifts" && g.category !== category) return false;
      if (budgetId !== "any" && g.budgetId !== budgetId) return false;
      if (q && !(g.title + " " + g.topPickName + " " + g.category + " " + g.summary).toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === "Highest Confidence") return [...list].sort((a, b) => b.topPickRating - a.topPickRating);
    if (sort === "Price Low-High") return [...list].sort((a, b) => priceOf(a.topPickPrice) - priceOf(b.topPickPrice));
    return [...list].sort((a, b) => b.updatedIso.localeCompare(a.updatedIso));
  }, [guides, category, budgetId, query, sort]);

  const reset = () => {
    setCategory("All gifts");
    setBudgetId("any");
    setQuery("");
    window.history.replaceState(null, "", window.location.pathname);
  };

  return (
    <>
      <div className="gh-filter-box">
        <label className="gh-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides, products or departments"
            aria-label="Search guides"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")}>
              Clear
            </button>
          )}
        </label>
        <div className="gh-filter-groups">
          <div className="gh-filter-group">
            <span className="gh-filter-label">
              <SlidersHorizontal size={13} /> Department
            </span>
            <div className="gh-pills">
              <button className={"gh-pill " + (category === "All gifts" ? "is-active" : "")} onClick={() => update({ category: "All gifts" })}>
                All gifts
              </button>
              {categories.map((c) => (
                <button key={c.name} className={"gh-pill " + (category === c.name ? "is-active" : "")} onClick={() => update({ category: c.name })}>
                  {c.name}
                  <small>{c.count}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="gh-filter-group">
            <span className="gh-filter-label">Your budget</span>
            <div className="gh-pills">
              <button className={"gh-pill " + (budgetId === "any" ? "is-active" : "")} onClick={() => update({ budgetId: "any" })}>
                Any budget
              </button>
              {budgets.map((b) => (
                <button key={b.id} className={"gh-pill " + (budgetId === b.id ? "is-active" : "")} onClick={() => update({ budgetId: b.id })}>
                  {b.label}
                  <small>{b.count}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="gr-toolbar-row">
        <span>
          {filtered.length} of {guides.length} guides
        </span>
        <div className="gr-sort-row" role="group" aria-label="Sort guides">
          {SORTS.map((s) => (
            <button key={s} className={"gr-sort " + (sort === s ? "is-active" : "")} onClick={() => setSort(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <section className="gh-guides">
        {filtered.length ? (
          <div className="gh-guide-grid">
            {filtered.map((g) => (
              <GuideCard key={g.slug} guide={g} showUpdated />
            ))}
          </div>
        ) : (
          <div className="gh-empty">
            <Search size={22} />
            <strong>No guides match those filters.</strong>
            <span>Try another department, budget, or search term.</span>
            <button onClick={reset}>Reset filters</button>
          </div>
        )}
      </section>
    </>
  );
}
