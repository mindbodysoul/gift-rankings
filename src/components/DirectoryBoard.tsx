import { LayoutGroup, motion, MotionConfig } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";

export interface DirectoryProduct {
  id: string;
  name: string;
  rating: number;
  priceGbp: number;
  priceRange: string;
  rank: number;
}

export interface DirectoryGuide {
  slug: string;
  title: string;
  description: string;
  category: string;
  products: DirectoryProduct[];
}

export interface BudgetBracket {
  id: string;
  label: string;
  min: number;
  max: number | null;
}

interface DirectoryBoardProps {
  base: string;
  guides: DirectoryGuide[];
  brackets: BudgetBracket[];
}

type SortBy = "featured" | "rating-desc" | "price-asc";

function inBudget(price: number, bracket: BudgetBracket | null): boolean {
  if (!bracket) return true;
  return price >= bracket.min && (bracket.max === null || price <= bracket.max);
}

export default function DirectoryBoard({ base, guides, brackets }: DirectoryBoardProps) {
  // Both default to "" so the first client render matches the server-rendered
  // HTML exactly - reading the query string synchronously during render would
  // mismatch between Node's server-side render pass and the browser whenever
  // a deep link like ?category=... is actually present, causing a React
  // hydration error. The real values are applied a moment after mount below.
  const [category, setCategory] = useState("");
  const [budgetId, setBudgetId] = useState("");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("featured");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCategory = params.get("category");
    const initialBudget = params.get("budget");
    if (initialCategory) setCategory(initialCategory);
    if (initialBudget) setBudgetId(initialBudget);
  }, []);

  const categories = useMemo(() => [...new Set(guides.map((g) => g.category))].sort(), [guides]);
  const activeBracket = useMemo(() => brackets.find((b) => b.id === budgetId) ?? null, [brackets, budgetId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const entries = guides
      .filter((g) => !category || g.category === category)
      .map((guide) => {
        const matching = activeBracket
          ? guide.products.filter((p) => inBudget(p.priceGbp, activeBracket))
          : guide.products;
        return { guide, matching };
      })
      .filter(({ matching }) => matching.length > 0)
      .map(({ guide, matching }) => {
        let products = matching;
        if (q) {
          const guideMatches =
            guide.title.toLowerCase().includes(q) || guide.description.toLowerCase().includes(q);
          const productMatches = matching.filter((p) => p.name.toLowerCase().includes(q));
          if (!guideMatches && productMatches.length === 0) return null;
          if (!guideMatches) products = productMatches;
        }
        const bestMatch = [...products].sort((a, b) => b.rating - a.rating || a.rank - b.rank)[0];
        return { guide, matching: products, bestMatch };
      })
      .filter((e): e is { guide: DirectoryGuide; matching: DirectoryProduct[]; bestMatch: DirectoryProduct } => e !== null);

    if (sortBy === "price-asc") {
      return [...entries].sort(
        (a, b) => Math.min(...a.matching.map((p) => p.priceGbp)) - Math.min(...b.matching.map((p) => p.priceGbp))
      );
    }
    if (sortBy === "rating-desc") {
      return [...entries].sort((a, b) => b.bestMatch.rating - a.bestMatch.rating);
    }
    if (activeBracket) {
      return [...entries].sort((a, b) => {
        const aTop = a.matching.some((p) => p.rank === 1) ? 1 : 0;
        const bTop = b.matching.some((p) => p.rank === 1) ? 1 : 0;
        if (bTop !== aTop) return bTop - aTop;
        const aRatio = a.matching.length / a.guide.products.length;
        const bRatio = b.matching.length / b.guide.products.length;
        if (bRatio !== aRatio) return bRatio - aRatio;
        return b.bestMatch.rating - a.bestMatch.rating;
      });
    }
    return entries;
  }, [guides, category, activeBracket, query, sortBy]);

  // Flat, real per-product rows for the "Ranked Products Within Budget" table -
  // every matching model, not just each guide's best match.
  const budgetProductRows = useMemo(() => {
    if (!activeBracket) return [];
    const rows: Array<{ guide: DirectoryGuide; product: DirectoryProduct }> = [];
    for (const { guide, matching } of filtered) {
      for (const product of matching) rows.push({ guide, product });
    }
    return rows.sort((a, b) => {
      if (sortBy === "price-asc") return a.product.priceGbp - b.product.priceGbp;
      return b.product.rating - a.product.rating || a.product.priceGbp - b.product.priceGbp;
    });
  }, [filtered, activeBracket, sortBy]);

  const hasActiveFilters = Boolean(category || budgetId || query.trim());
  const resetFilters = () => {
    setCategory("");
    setBudgetId("");
    setQuery("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <section className="directory-filters">
        <div className="directory-filters-top">
          <h1>All Buying Guides</h1>
          <div className="directory-search-sort">
            <div className="directory-search-wrap">
              <Search className="directory-search-icon" size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by product or brand…"
                aria-label="Filter buying guides"
                className="directory-text-filter"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              aria-label="Sort guides"
              className="directory-sort-select"
            >
              <option value="featured">Sort: Best Match</option>
              <option value="rating-desc">Sort: Highest Rating</option>
              <option value="price-asc">Sort: Price Low–High</option>
            </select>
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label">Category</span>
          <div className="filter-buttons" role="group" aria-label="Filter by category">
            <button type="button" className="filter-button" aria-pressed={category === ""} onClick={() => setCategory("")}>
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="filter-button"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label">Budget</span>
          <div className="filter-buttons" role="group" aria-label="Filter by budget">
            <button type="button" className="filter-button" aria-pressed={budgetId === ""} onClick={() => setBudgetId("")}>
              All Budgets
            </button>
            {brackets.map((b) => (
              <button
                key={b.id}
                type="button"
                className="filter-button"
                aria-pressed={budgetId === b.id}
                onClick={() => setBudgetId(b.id)}
              >
                {b.label}
              </button>
            ))}
            {hasActiveFilters && (
              <button type="button" className="filter-button filter-reset" onClick={resetFilters}>
                <RotateCcw size={13} aria-hidden="true" /> Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {activeBracket && budgetProductRows.length > 0 && (
        <section className="budget-products-table-wrap">
          <div className="section-heading">
            <h2>Ranked Products Within {activeBracket.label}</h2>
            <span className="directory-count">
              {budgetProductRows.length} {budgetProductRows.length === 1 ? "model" : "models"} in budget
            </span>
          </div>
          <div className="budget-products-table-scroll">
            <table className="budget-products-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Guide</th>
                  <th>Rating</th>
                  <th>Price</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {budgetProductRows.map(({ guide, product }) => (
                  <tr key={`${guide.slug}-${product.id}`}>
                    <td className="budget-products-name">{product.name}</td>
                    <td className="budget-products-guide">{guide.title}</td>
                    <td className="budget-products-rating">{product.rating.toFixed(1)}/5</td>
                    <td className="budget-products-price">{product.priceRange}</td>
                    <td className="budget-products-action">
                      <a href={`${base}reviews/${guide.slug}?budget=${activeBracket.id}#${product.id}`}>
                        See Ranking →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="directory-count">
        {filtered.length} of {guides.length} guides
      </p>

      {filtered.length === 0 ? (
        <div className="directory-empty-state">
          <h2>No matching guides found</h2>
          <p>No buying guides match your current combination of category, budget bracket, and search terms.</p>
          <button type="button" className="preset-button" onClick={resetFilters}>
            Reset All Filters
          </button>
        </div>
      ) : (
        <LayoutGroup id="directory-guide-grid">
          <div className="directory-grid">
            {filtered.map(({ guide, matching, bestMatch }) => {
              const prices = matching.map((p) => p.priceGbp);
              const min = Math.min(...prices);
              const max = Math.max(...prices);
              const priceLabel = !activeBracket ? null : min === max ? `£${min.toLocaleString("en-GB")}` : `£${min.toLocaleString("en-GB")}–£${max.toLocaleString("en-GB")}`;

              return (
                <motion.a
                  key={guide.slug}
                  layout
                  transition={{ layout: { type: "spring", stiffness: 320, damping: 32 } }}
                  href={`${base}reviews/${guide.slug}${activeBracket ? `?budget=${activeBracket.id}` : ""}`}
                  className="home-card directory-card"
                >
                  <p className="guide-card-meta">
                    {guide.category} · {matching.length} {matching.length === 1 ? "model" : "models"}
                    {priceLabel ? ` · ${priceLabel}` : ""}
                  </p>
                  <h2>{guide.title}</h2>
                  <p>{guide.description}</p>
                  <p className="directory-card-best">
                    {activeBracket ? `Best in budget: ${bestMatch.name}` : `#1: ${bestMatch.name}`} — {bestMatch.rating.toFixed(1)}/5 · {bestMatch.priceRange}
                  </p>
                </motion.a>
              );
            })}
          </div>
        </LayoutGroup>
      )}
    </MotionConfig>
  );
}
