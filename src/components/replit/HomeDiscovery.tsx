import { useMemo, useState } from "react";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { GuideCard, type GuideCardData } from "./GuideCard";

export interface CategoryOption {
  name: string;
  count: number;
}

export interface BudgetOption {
  id: string;
  label: string;
  count: number;
}

interface HomeDiscoveryProps {
  base: string;
  guides: GuideCardData[];
  categories: CategoryOption[];
  budgets: BudgetOption[];
}

export default function HomeDiscovery({ base, guides, categories, budgets }: HomeDiscoveryProps) {
  const [category, setCategory] = useState("All gifts");
  const [budgetId, setBudgetId] = useState("any");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guides.filter((g) => {
      if (category !== "All gifts" && g.category !== category) return false;
      if (budgetId !== "any" && g.budgetId !== budgetId) return false;
      if (q && !(g.title + " " + g.topPickName + " " + g.category).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [guides, category, budgetId, query]);

  const reset = () => {
    setCategory("All gifts");
    setBudgetId("any");
    setQuery("");
  };

  return (
    <>
      <section className="gh-discovery" id="budgets" aria-labelledby="gh-discovery-title">
        <div className="gh-section-head">
          <div>
            <p className="gh-eyebrow">Start with what matters</p>
            <h2 id="gh-discovery-title">Find your kind of gift.</h2>
          </div>
          <p>Explore by department, set a budget, or search for the thing they've been talking about.</p>
        </div>
        <div className="gh-filter-box">
          <label className="gh-search">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products and guides"
              aria-label="Search products and guides"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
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
                <button className={"gh-pill " + (category === "All gifts" ? "is-active" : "")} onClick={() => setCategory("All gifts")}>
                  All gifts
                </button>
                {categories.map((c) => (
                  <button key={c.name} className={"gh-pill " + (category === c.name ? "is-active" : "")} onClick={() => setCategory(c.name)}>
                    {c.name}
                    <small>{c.count}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="gh-filter-group">
              <span className="gh-filter-label">Your budget</span>
              <div className="gh-pills">
                <button className={"gh-pill " + (budgetId === "any" ? "is-active" : "")} onClick={() => setBudgetId("any")}>
                  Any budget
                </button>
                {budgets.map((b) => (
                  <button key={b.id} className={"gh-pill " + (budgetId === b.id ? "is-active" : "")} onClick={() => setBudgetId(b.id)}>
                    {b.label}
                    <small>{b.count}</small>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="gh-guides" id="guides" aria-labelledby="gh-guides-title">
        <div className="gh-section-head gh-guides-head">
          <div>
            <p className="gh-eyebrow">The considered shortlist</p>
            <h2 id="gh-guides-title">Find your next great gift.</h2>
          </div>
          <div className="gh-result-actions">
            <span>
              {filtered.length} guide{filtered.length === 1 ? "" : "s"}
            </span>
            <a href={`${base}guides`}>
              All buying guides <ArrowRight size={14} />
            </a>
          </div>
        </div>
        {filtered.length ? (
          <div className="gh-guide-grid">
            {filtered.map((g) => (
              <GuideCard key={g.slug} guide={g} />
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
