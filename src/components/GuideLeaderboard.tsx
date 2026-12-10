import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, Check, ChevronDown, Columns2, Scale, X } from "lucide-react";
import {
  loadShortlist,
  parseMinPrice,
  toggleShortlist,
  SHORTLIST_CHANGE_EVENT,
} from "../lib/shortlistStore";
import type { Bracket } from "../lib/budget";

export interface LeaderboardItem {
  id: string;
  name: string;
  rank: number;
  badge?: string;
  rating: number;
  blurb: string;
  pros: string[];
  cons: string[];
  corroboration?: string;
  priceRange: string;
  imageUrl?: string;
  imageUrls?: string[];
  affiliateUrl: string;
  offers?: Array<{ retailer: string; price: string; url: string }>;
}

interface GuideLeaderboardProps {
  guideSlug: string;
  guideTitle: string;
  base: string;
  items: LeaderboardItem[];
  brackets: Bracket[];
}

type SortLens = "rank" | "quality" | "value" | "price-asc";

const LENS_TABS: Array<{ id: SortLens; label: string }> = [
  { id: "rank", label: "Overall Performance" },
  { id: "quality", label: "Quality & Craft" },
  { id: "value", label: "Value for Money" },
  { id: "price-asc", label: "Lowest Price" },
];

function renderStars(rating: number): string {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

export default function GuideLeaderboard({ guideSlug, guideTitle, base, items, brackets }: GuideLeaderboardProps) {
  const [sortLens, setSortLens] = useState<SortLens>("rank");
  // Both default to empty/false so the very first client render matches the
  // server-rendered HTML exactly (query string and localStorage are only
  // readable once mounted in the browser - reading them synchronously during
  // render causes a React hydration mismatch, since Node 22 also exposes a
  // global localStorage/URL during the server render pass, just a different,
  // always-empty one). The real values are applied a moment after mount below.
  const [initialBudgetId, setInitialBudgetId] = useState("");
  const [budgetFilterOn, setBudgetFilterOn] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [openEvidence, setOpenEvidence] = useState<Record<string, boolean>>({ [items[0]?.id]: true });
  const [openStockists, setOpenStockists] = useState<Record<string, boolean>>({});
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const budget = new URLSearchParams(window.location.search).get("budget") ?? "";
    if (budget) {
      setInitialBudgetId(budget);
      setBudgetFilterOn(true);
    }

    const refreshSaved = () => {
      const map: Record<string, boolean> = {};
      for (const entry of loadShortlist()) map[entry.key] = true;
      setSavedKeys(map);
    };
    refreshSaved();
    window.addEventListener(SHORTLIST_CHANGE_EVENT, refreshSaved);
    return () => window.removeEventListener(SHORTLIST_CHANGE_EVENT, refreshSaved);
  }, []);

  const activeBracket = useMemo(() => brackets.find((b) => b.id === initialBudgetId) ?? null, [brackets, initialBudgetId]);

  const withPrice = useMemo(
    () => items.map((item) => ({ ...item, priceGbp: parseMinPrice(item.priceRange) })),
    [items]
  );

  const visibleItems = useMemo(() => {
    if (!activeBracket || !budgetFilterOn) return withPrice;
    const filtered = withPrice.filter(
      (p) => p.priceGbp >= activeBracket.min && (activeBracket.max === null || p.priceGbp <= activeBracket.max)
    );
    return filtered.length > 0 ? filtered : withPrice;
  }, [withPrice, activeBracket, budgetFilterOn]);

  const sortedItems = useMemo(() => {
    const list = [...visibleItems];
    if (sortLens === "price-asc") return list.sort((a, b) => a.priceGbp - b.priceGbp);
    if (sortLens === "quality") return list.sort((a, b) => b.rating - a.rating || a.rank - b.rank);
    if (sortLens === "value") {
      const valueScore = (p: (typeof list)[number]) => p.rating / Math.sqrt(p.priceGbp || 1);
      return list.sort((a, b) => valueScore(b) - valueScore(a));
    }
    return list.sort((a, b) => a.rank - b.rank);
  }, [visibleItems, sortLens]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((i) => i !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedItems = useMemo(
    () => compareIds.map((id) => sortedItems.find((p) => p.id === id)).filter((p): p is (typeof sortedItems)[number] => Boolean(p)),
    [compareIds, sortedItems]
  );

  const bestRating = comparedItems.length > 0 ? Math.max(...comparedItems.map((p) => p.rating)) : 0;
  const lowestPrice = comparedItems.length > 0 ? Math.min(...comparedItems.map((p) => p.priceGbp)) : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="ranking-controls" role="group" aria-label="Sort recommendations">
        {activeBracket && (
          <div className="budget-toggle">
            <button
              type="button"
              className="filter-button"
              aria-pressed={budgetFilterOn}
              onClick={() => setBudgetFilterOn(true)}
            >
              {activeBracket.label} Only
            </button>
            <button
              type="button"
              className="filter-button"
              aria-pressed={!budgetFilterOn}
              onClick={() => setBudgetFilterOn(false)}
            >
              All Prices ({items.length})
            </button>
          </div>
        )}
        <LayoutGroup id="lens-tabs">
          <div className="lens-tabs" role="tablist" aria-label="Ranking criterion">
            {LENS_TABS.map((tab) => {
              const active = sortLens === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className="lens-tab"
                  onClick={() => setSortLens(tab.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="lens-tab-active-bg"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="lens-tab-active-bg"
                    />
                  )}
                  <span className="lens-tab-label">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      <LayoutGroup id="product-leaderboard">
        <ol className="ranking-list">
          {sortedItems.map((item, index) => {
            const displayPosition = index + 1;
            const isLeader = displayPosition === 1;
            const reordered = displayPosition !== item.rank;
            const saved = Boolean(savedKeys[`${guideSlug}:${item.id}`]);
            const comparing = compareIds.includes(item.id);
            const evidenceOpen = Boolean(openEvidence[item.id]);
            const stockistsOpen = Boolean(openStockists[item.id]);
            const stockists = [
              { retailer: "Amazon UK", price: item.priceRange, url: item.affiliateUrl },
              ...(item.offers ?? []),
            ];

            return (
              <motion.li
                key={item.id}
                layout
                transition={{ layout: { type: "spring", stiffness: 320, damping: 32 } }}
                id={item.id}
                className={`ranking-item ${isLeader ? "ranking-item--featured" : ""}`}
              >
                <div className="rank-badge">#{displayPosition}</div>
                {(item.imageUrls?.[0] ?? item.imageUrl) && (
                  <img
                    className="product-image"
                    src={item.imageUrls?.[0] ?? item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                  />
                )}
                <div className="item-body">
                  <div className="title-row">
                    <h2>{item.name}</h2>
                    {item.badge && <span className="badge">{item.badge}</span>}
                    {sortLens !== "rank" && reordered && (
                      <span className="rank-shift" title={`Editorial rank #${item.rank}`}>
                        {displayPosition < item.rank ? "▲" : "▼"} was #{item.rank}
                      </span>
                    )}
                  </div>
                  <div className="rating-row">
                    <span className="stars" aria-label={`${item.rating} out of 5`}>
                      {renderStars(item.rating)}
                    </span>
                    <span className="rating-number">{item.rating.toFixed(1)}/5</span>
                  </div>
                  <p className="price">{item.priceRange}</p>
                  <p className="blurb">{item.blurb}</p>
                  {item.corroboration && <p className="corroboration">✓ {item.corroboration}</p>}

                  <div className="item-actions">
                    <button
                      type="button"
                      className={`compare-toggle-btn ${comparing ? "is-active" : ""}`}
                      onClick={() => toggleCompare(item.id)}
                    >
                      <Scale size={14} aria-hidden="true" /> {comparing ? "Selected to Compare" : "Compare"}
                    </button>
                    <button
                      type="button"
                      className="shortlist-save-btn"
                      aria-pressed={saved}
                      onClick={() => {
                        toggleShortlist({
                          key: `${guideSlug}:${item.id}`,
                          name: item.name,
                          priceRange: item.priceRange,
                          href: `${base}reviews/${guideSlug}#${item.id}`,
                        });
                      }}
                    >
                      {saved ? <Check size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
                      {saved ? "Saved in Shortlist" : "Save to Shortlist"}
                    </button>
                  </div>

                  <div className="expand-controls">
                    <button
                      type="button"
                      className="expand-toggle-btn"
                      aria-expanded={evidenceOpen}
                      onClick={() => setOpenEvidence((p) => ({ ...p, [item.id]: !p[item.id] }))}
                    >
                      Research Evidence &amp; Trade-offs
                      <ChevronDown size={14} className={evidenceOpen ? "chevron-open" : ""} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="expand-toggle-btn"
                      aria-expanded={stockistsOpen}
                      onClick={() => setOpenStockists((p) => ({ ...p, [item.id]: !p[item.id] }))}
                    >
                      Specs &amp; UK Stockists ({stockists.length})
                      <ChevronDown size={14} className={stockistsOpen ? "chevron-open" : ""} aria-hidden="true" />
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {evidenceOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="expand-panel"
                      >
                        <div className="pros-cons">
                          <div className="pros">
                            <h3>Pros</h3>
                            <ul>
                              {item.pros.map((pro) => (
                                <li key={pro}>{pro}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="cons">
                            <h3>Cons</h3>
                            <ul>
                              {item.cons.map((con) => (
                                <li key={con}>{con}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence initial={false}>
                    {stockistsOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="expand-panel"
                      >
                        <table className="offers-table">
                          <caption>UK retailer prices</caption>
                          <thead>
                            <tr>
                              <th>Retailer</th>
                              <th>Price</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockists.map((s) => (
                              <tr key={s.retailer}>
                                <td>
                                  <a href={s.url} target="_blank" rel="nofollow sponsored noopener">
                                    {s.retailer}
                                  </a>
                                </td>
                                <td>{s.price}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <a className="buy-link" href={item.affiliateUrl} target="_blank" rel="nofollow sponsored noopener">
                      Check price on Amazon ›
                    </a>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>

      <AnimatePresence>
        {comparedItems.length > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="compare-tray"
          >
            <div className="compare-tray-chips">
              <Columns2 size={16} className="compare-tray-icon" aria-hidden="true" />
              {comparedItems.map((p) => (
                <span key={p.id} className="compare-chip">
                  <span className="compare-chip-name">{p.name}</span>
                  <button type="button" aria-label={`Remove ${p.name}`} onClick={() => toggleCompare(p.id)}>
                    <X size={13} />
                  </button>
                </span>
              ))}
              {comparedItems.length === 1 && <span className="compare-tray-hint">Select 1 more to compare</span>}
            </div>
            <div className="compare-tray-actions">
              {comparedItems.length >= 2 && (
                <button type="button" className="compare-tray-btn" onClick={() => setShowCompareModal(true)}>
                  Compare {comparedItems.length} Models →
                </button>
              )}
              <button type="button" className="compare-tray-clear" onClick={() => setCompareIds([])}>
                Clear
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCompareModal && comparedItems.length >= 2 && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-dialog-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setShowCompareModal(false)}
            className="compare-modal-backdrop"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="compare-modal-panel"
            >
              <div className="compare-modal-header">
                <div>
                  <h2 id="compare-dialog-title">Side-by-Side Comparison</h2>
                  <p className="compare-modal-subtitle">{guideTitle}</p>
                </div>
                <button type="button" className="compare-modal-close" aria-label="Close comparison" onClick={() => setShowCompareModal(false)}>
                  <X size={16} />
                </button>
              </div>
              <div className="compare-modal-body">
                <table className="compare-modal-table">
                  <thead>
                    <tr>
                      <th></th>
                      {comparedItems.map((p) => (
                        <th key={p.id}>{p.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Rating</th>
                      {comparedItems.map((p) => (
                        <td key={p.id} className={p.rating === bestRating ? "compare-best" : ""}>
                          {p.rating.toFixed(1)}/5
                          {p.rating === bestRating && <span className="compare-best-label">Highest Rated</span>}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Price</th>
                      {comparedItems.map((p) => (
                        <td key={p.id} className={p.priceGbp === lowestPrice ? "compare-best" : ""}>
                          {p.priceRange}
                          {p.priceGbp === lowestPrice && <span className="compare-best-label">Lowest Price</span>}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Best for</th>
                      {comparedItems.map((p) => (
                        <td key={p.id}>{p.badge ?? "—"}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Summary</th>
                      {comparedItems.map((p) => (
                        <td key={p.id}>{p.blurb}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Pros</th>
                      {comparedItems.map((p) => (
                        <td key={p.id}>
                          <ul>
                            {p.pros.map((pro) => (
                              <li key={pro}>{pro}</li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Cons</th>
                      {comparedItems.map((p) => (
                        <td key={p.id}>
                          <ul>
                            {p.cons.map((con) => (
                              <li key={con}>{con}</li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
