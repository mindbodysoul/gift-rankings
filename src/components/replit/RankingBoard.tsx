import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight, BadgeCheck, Bookmark, Check, ChevronDown, ChevronUp, Gauge, Minus, Scale, SlidersHorizontal, Star, X } from "lucide-react";
import { toggleShortlist, isShortlisted, SHORTLIST_CHANGE_EVENT } from "../../lib/shortlistStore";
import { loadRankingPrefs, saveRankingPrefs } from "../../lib/rankingPrefsStore";
import { applyHardFilters } from "../../lib/ranking/hardFilters";
import { combinePersonalisedScore } from "../../lib/ranking/personalise";
import { rankProducts } from "../../lib/ranking/rank";
import { explainRanking } from "../../lib/ranking/explain";
import type { CategoryConfig, ConfidenceResult, DimensionScore, RankExplanation, WeightVector } from "../../data/ranking/types";

export interface RankingProduct {
  id: string;
  rank: number;
  name: string;
  badge?: string;
  rating: number;
  priceRange: string;
  priceMin: number;
  blurb: string;
  corroboration?: string;
  pros: string[];
  cons: string[];
  asin?: string;
  image?: string;
  amazonUrl: string;
}

// The evidence/personalisation engine's data for one guide — present only
// for guides wired into src/data/ranking/registry.ts. When this prop is
// undefined (every guide except the air-fryers pilot today), the component
// renders exactly as it did before this feature existed.
export interface RankingEngineData {
  category: CategoryConfig;
  perProduct: Record<string, { dimensionScores: DimensionScore[]; confidence: ConfidenceResult; specs?: Record<string, string | number | boolean> }>;
  lastResearchDate: string;
}

const SORTS = ["Overall Rank", "Quality", "Value for Money"] as const;
type SortMode = (typeof SORTS)[number];
const amazon = { target: "_blank", rel: "nofollow sponsored noopener" } as const;

interface RankingBoardProps {
  guideSlug: string;
  guideTitle: string;
  base: string;
  products: RankingProduct[];
  ranking?: RankingEngineData;
}

export default function RankingBoard({ guideSlug, guideTitle, base, products, ranking }: RankingBoardProps) {
  const [sort, setSort] = useState<SortMode>("Overall Rank");
  const [compare, setCompare] = useState<string[]>([]);
  const [modal, setModal] = useState(false);
  const [showCta, setShowCta] = useState(false);
  const leader = products[0];

  const [presetId, setPresetId] = useState("overall");
  const [weights, setWeights] = useState<WeightVector>(ranking?.category.defaultWeights ?? {});
  const [filters, setFilters] = useState<Record<string, string | number | boolean>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowCta(window.scrollY > 560);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("gr-has-mobile-cta", showCta);
  }, [showCta]);

  useEffect(() => {
    document.body.style.overflow = modal ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setModal(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [modal]);

  // Preferences are restored from localStorage client-side only, after the
  // server-rendered default (Overall) HTML has already painted — so the
  // no-JS/crawler view and first paint always show the same editorial
  // default order, never a stale personalised one from a previous visit.
  useEffect(() => {
    if (!ranking) return;
    const saved = loadRankingPrefs(guideSlug);
    if (saved) {
      setPresetId(saved.presetId);
      setWeights(saved.weights);
      setFilters(saved.filters);
    }
  }, [ranking, guideSlug]);

  useEffect(() => {
    if (!ranking) return;
    saveRankingPrefs(guideSlug, { presetId, weights, filters });
  }, [ranking, guideSlug, presetId, weights, filters]);

  const applyPreset = (id: string) => {
    if (!ranking) return;
    const preset = ranking.category.presets.find((p) => p.id === id);
    setPresetId(id);
    setWeights(preset?.weights ?? ranking.category.defaultWeights);
  };

  const setDimensionWeight = (dimensionId: string, value: number) => {
    setPresetId("custom");
    setWeights((w) => ({ ...w, [dimensionId]: value }));
  };

  const setFilter = (filterId: string, value: string | number | boolean) => setFilters((f) => ({ ...f, [filterId]: value }));
  const clearFilter = (filterId: string) =>
    setFilters((f) => {
      const next = { ...f };
      delete next[filterId];
      return next;
    });

  const personalised = useMemo(() => {
    if (!ranking) return null;

    const filterableItems = products.map((p) => ({ productId: p.id, specs: ranking.perProduct[p.id]?.specs, priceRange: p.priceRange }));
    const passingIds = new Set(applyHardFilters(filterableItems, filters, ranking.category.hardFilters));

    const rankable = products.filter((p) => passingIds.has(p.id)).map((p) => ({ productId: p.id, originalRank: p.rank }));
    const scores: Record<string, { score: number; coverage: number }> = {};
    for (const item of rankable) {
      const dimensionScores = ranking.perProduct[item.productId]?.dimensionScores ?? [];
      scores[item.productId] = combinePersonalisedScore(dimensionScores, weights, ranking.category);
    }
    const ranked = rankProducts(rankable, scores);

    const explanations = new Map<string, RankExplanation>();
    for (const r of ranked) {
      // Every id in `ranked` came from `products`/`ranking.perProduct`, which
      // resolveEvidence() guarantees covers every product in this guide.
      const entry = ranking.perProduct[r.productId]!;
      explanations.set(
        r.productId,
        explainRanking(r.productId, r.originalRank, r.personalisedRank, entry.dimensionScores, weights, ranking.category.defaultWeights, entry.confidence, ranking.lastResearchDate)
      );
    }

    const hiddenCount = products.length - rankable.length;
    return { order: ranked.map((r) => r.productId), explanations, hiddenCount };
  }, [ranking, products, weights, filters]);

  const sorted = useMemo(() => {
    if (personalised) {
      return personalised.order.map((id) => products.find((p) => p.id === id)!).filter(Boolean);
    }
    if (sort === "Quality") return [...products].sort((a, b) => b.rating - a.rating);
    if (sort === "Value for Money") return [...products].sort((a, b) => b.rating / b.priceMin - a.rating / a.priceMin);
    return products;
  }, [products, sort, personalised]);

  const toggleCompare = (id: string) =>
    setCompare((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length >= 3 ? [...l.slice(1), id] : [...l, id]));
  const compared = compare.map((id) => products.find((p) => p.id === id)!).filter(Boolean);

  return (
    <>
      <div className="gr-rank-toolbar">
        <div>
          <p className="gh-eyebrow">The shortlist</p>
          <h2>Ranked picks.</h2>
        </div>
        {ranking ? (
          <div className="gr-sort-row" role="group" aria-label="Sort products">
            {ranking.category.presets.map((preset) => (
              <button key={preset.id} className={"gr-sort " + (presetId === preset.id ? "is-active" : "")} onClick={() => applyPreset(preset.id)} title={preset.description}>
                {preset.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="gr-sort-row" role="group" aria-label="Sort products">
            {SORTS.map((m) => (
              <button key={m} className={"gr-sort " + (sort === m ? "is-active" : "")} onClick={() => setSort(m)}>
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {ranking && ranking.category.hardFilters.length > 0 && (
        <div className="gh-filter-box gr-ranking-filters">
          <div className="gh-filter-groups">
            {ranking.category.hardFilters.map((filter) => (
              <div className="gh-filter-group" key={filter.id}>
                <span className="gh-filter-label">{filter.label}</span>
                <div className="gh-pills">
                  <button className={"gh-pill " + (filters[filter.id] === undefined ? "is-active" : "")} onClick={() => clearFilter(filter.id)}>
                    Any
                  </button>
                  {filter.options?.map((option) => (
                    <button
                      key={String(option.value)}
                      className={"gh-pill " + (filters[filter.id] === option.value ? "is-active" : "")}
                      onClick={() => setFilter(filter.id, option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button className="gh-pill gr-advanced-toggle" onClick={() => setShowAdvanced((s) => !s)} aria-expanded={showAdvanced}>
            <SlidersHorizontal size={13} /> Customise weighting {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showAdvanced && (
            <div className="gr-advanced-panel">
              {ranking.category.dimensions
                .filter((d) => !d.isDerived)
                .map((d) => (
                  <label className="gr-weight-slider" key={d.id}>
                    <span>{d.label}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round((weights[d.id] ?? 0) * 100)}
                      onChange={(e) => setDimensionWeight(d.id, Number(e.target.value) / 100)}
                      aria-label={`${d.label} weighting`}
                    />
                  </label>
                ))}
            </div>
          )}
          {personalised && personalised.hiddenCount > 0 && (
            <p className="gr-filter-note">
              {personalised.hiddenCount} product{personalised.hiddenCount === 1 ? "" : "s"} hidden by your filters.
            </p>
          )}
        </div>
      )}

      <div className="gr-product-grid">
        {sorted.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            guideSlug={guideSlug}
            guideTitle={guideTitle}
            base={base}
            comparing={compare.includes(p.id)}
            onCompare={() => toggleCompare(p.id)}
            explanation={personalised?.explanations.get(p.id)}
          />
        ))}
      </div>

      {compare.length > 0 && (
        <div className="gr-compare-bar" role="region" aria-label="Compare selection">
          <Scale size={16} />
          <div className="thumbs">
            {compared.map((p) => (
              <div key={p.id} style={{ width: 30, height: 30, background: "#f0f5f2" }}>
                {p.image && <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
              </div>
            ))}
          </div>
          <span>{compare.length}/3 selected</span>
          <button className="primary" disabled={compare.length < 2} onClick={() => setModal(true)}>
            Compare selected
          </button>
          <button onClick={() => setCompare([])}>Clear</button>
        </div>
      )}

      {modal && (
        <CompareModal
          products={compared}
          onClose={() => setModal(false)}
          onRemove={(id) => {
            toggleCompare(id);
            if (compare.length <= 2) setModal(false);
          }}
          explanations={personalised?.explanations}
        />
      )}

      <div className={"gr-mobile-cta " + (showCta ? "is-visible" : "")} aria-hidden={!showCta}>
        <div>
          <small>#1 Pick · {leader.priceRange}</small>
          <strong>{leader.name}</strong>
        </div>
        <a className="gh-button gh-button-amazon" href={leader.amazonUrl} {...amazon}>
          Check price <ArrowUpRight size={14} />
        </a>
      </div>
    </>
  );
}

function ConfidenceBadge({ confidence }: { confidence: ConfidenceResult }) {
  const cls = confidence.level === "High" ? "is-high" : confidence.level === "Moderate" ? "is-moderate" : "is-limited";
  return (
    <span className={"gr-confidence " + cls} title={confidence.explanation}>
      <Gauge size={13} /> Evidence confidence: {confidence.level}
    </span>
  );
}

function ProductCard({
  product: p,
  guideSlug,
  guideTitle,
  base,
  comparing,
  onCompare,
  explanation,
}: {
  product: RankingProduct;
  guideSlug: string;
  guideTitle: string;
  base: string;
  comparing: boolean;
  onCompare: () => void;
  explanation?: RankExplanation;
}) {
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(p.rank === 1);
  const [tab, setTab] = useState<"Verdict" | "Pros" | "Cons" | "Why this rank">("Verdict");
  const key = `${guideSlug}:${p.id}`;

  useEffect(() => {
    const refresh = () => setSaved(isShortlisted(key));
    refresh();
    window.addEventListener(SHORTLIST_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(SHORTLIST_CHANGE_EVENT, refresh);
  }, [key]);

  const tabs = explanation ? (["Verdict", "Pros", "Cons", "Why this rank"] as const) : (["Verdict", "Pros", "Cons"] as const);

  return (
    <article className={"gr-product " + (comparing ? "is-comparing" : "")} id={`rank-${p.rank}`}>
      <div className="gr-product-top">
        <div className="gr-product-image">
          <span className="gr-rank-num">{p.rank}</span>
          {p.image && <img src={p.image} alt={p.name} loading={p.rank > 2 ? "lazy" : "eager"} />}
        </div>
        <div className="gr-product-info">
          <span className="gh-product-label">
            {p.badge ? p.badge.toUpperCase() : "RANKED PICK"}
          </span>
          <h3>{p.name}</h3>
          <span className="gr-rating">
            <Star size={12} fill="currentColor" /> {p.rating.toFixed(1)} <small>editorial confidence</small>
          </span>
          {p.corroboration && (
            <span className="gr-evidence">
              <BadgeCheck size={13} /> {p.corroboration}
            </span>
          )}
          {explanation && <ConfidenceBadge confidence={explanation.confidence} />}
          <div className="gr-product-price">
            {p.priceRange}
            <small>Typical UK price</small>
          </div>
          <a className="gh-button gh-button-amazon gr-buy" href={p.amazonUrl} {...amazon}>
            Check price on Amazon <ArrowUpRight size={14} />
          </a>
          <div className="gr-secondary">
            <button
              className={"gr-toggle " + (saved ? "is-on" : "")}
              onClick={() => toggleShortlist({ key, name: p.name, priceRange: p.priceRange, href: `${base}reviews/${guideSlug}#rank-${p.rank}`, imageUrl: p.image, guideTitle })}
              aria-pressed={saved}
            >
              <Bookmark size={13} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Save to shortlist"}
            </button>
            <button className={"gr-toggle " + (comparing ? "is-on" : "")} onClick={onCompare} aria-pressed={comparing}>
              {comparing ? <Check size={13} /> : <Scale size={13} />} Compare
            </button>
          </div>
        </div>
      </div>
      <div className="gr-details">
        <button className="gr-detail-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span>Verdict, pros &amp; cons</span>
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        {open && (
          <>
            <div className="gr-detail-tabs gh-pills">
              {tabs.map((t) => (
                <button key={t} className={"gh-pill " + (tab === t ? "is-active" : "")} onClick={() => setTab(t)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="gr-detail-body" key={tab}>
              {tab === "Verdict" && <p style={{ margin: 0 }}>{p.blurb}</p>}
              {tab === "Pros" && (
                <ul>
                  {p.pros.map((x) => (
                    <li key={x} className="gr-pro">
                      <Check size={12} /> {x}
                    </li>
                  ))}
                </ul>
              )}
              {tab === "Cons" && (
                <ul>
                  {p.cons.map((x) => (
                    <li key={x} className="gr-con">
                      <Minus size={12} /> {x}
                    </li>
                  ))}
                </ul>
              )}
              {tab === "Why this rank" && explanation && <WhyThisRank explanation={explanation} />}
            </div>
            {p.asin && <p className="gr-asin">Verified UK listing · ASIN {p.asin}</p>}
          </>
        )}
      </div>
    </article>
  );
}

function WhyThisRank({ explanation }: { explanation: RankExplanation }) {
  const movementLabel =
    explanation.rankMovement > 0 ? `Up ${explanation.rankMovement} from your default view` : explanation.rankMovement < 0 ? `Down ${Math.abs(explanation.rankMovement)} from the default view` : "Unchanged from the default view";

  return (
    <div className="gr-why-rank">
      <p className="gr-why-movement">{movementLabel}</p>
      {explanation.topFactors.length > 0 && (
        <ul className="gr-why-factors">
          {explanation.topFactors.map((f) => (
            <li key={f.dimensionId}>
              {f.contributionDelta >= 0 ? "+" : ""}
              {f.contributionDelta.toFixed(1)} from {f.dimensionId.replace(/-/g, " ")}
            </li>
          ))}
        </ul>
      )}
      {explanation.tradeoffs.length > 0 && (
        <ul className="gr-why-tradeoffs">
          {explanation.tradeoffs.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <p className="gr-asin">
        Based on {explanation.supportingEvidenceIds.length} evidence point{explanation.supportingEvidenceIds.length === 1 ? "" : "s"} · last researched {explanation.lastResearchDate}
      </p>
    </div>
  );
}

function CompareModal({
  products,
  onClose,
  onRemove,
  explanations,
}: {
  products: RankingProduct[];
  onClose: () => void;
  onRemove: (id: string) => void;
  explanations?: Map<string, RankExplanation>;
}) {
  const row = (label: string, render: (p: RankingProduct) => ReactNode) => (
    <tr>
      <th scope="row">{label}</th>
      {products.map((p) => (
        <td key={p.id}>{render(p)}</td>
      ))}
    </tr>
  );
  return (
    <div className="gr-modal-root" role="dialog" aria-modal="true" aria-label="Side-by-side comparison">
      <div className="gr-modal-scrim" onClick={onClose} />
      <div className="gr-modal">
        <div className="gr-modal-head">
          <div>
            <p className="gh-eyebrow">Side by side</p>
            <h2>Compare {products.length} picks</h2>
          </div>
          <button className="gr-icon-btn" onClick={onClose} aria-label="Close comparison">
            <X size={18} />
          </button>
        </div>
        <div className="gr-compare-scroll">
          <table className="gr-compare-table">
            <tbody>
              {row("Product", (p) => (
                <>
                  {p.image && <img src={p.image} alt={p.name} />}
                  <h3>{p.name}</h3>
                  <button className="gr-mini-remove" style={{ marginTop: 8 }} onClick={() => onRemove(p.id)}>
                    <X size={11} /> Remove
                  </button>
                </>
              ))}
              {row("Rank", (p) => (
                <span className="gh-product-label">
                  #{p.rank} · {(p.badge ?? "Ranked Pick").toUpperCase()}
                </span>
              ))}
              {row("UK price", (p) => (
                <strong style={{ color: "#17364c", fontSize: 14 }}>{p.priceRange}</strong>
              ))}
              {row("Confidence", (p) => (
                <span className="gr-rating">
                  <Star size={12} fill="currentColor" /> {p.rating.toFixed(1)}
                </span>
              ))}
              {row("Pros", (p) => (
                <ul>
                  {p.pros.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              ))}
              {row("Cons", (p) => (
                <ul>
                  {p.cons.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              ))}
              {explanations && (
                row("Why this rank", (p) => {
                  const explanation = explanations.get(p.id);
                  if (!explanation) return <span>—</span>;
                  return (
                    <ul>
                      {explanation.topFactors.map((f) => (
                        <li key={f.dimensionId}>
                          {f.contributionDelta >= 0 ? "+" : ""}
                          {f.contributionDelta.toFixed(1)} {f.dimensionId.replace(/-/g, " ")}
                        </li>
                      ))}
                    </ul>
                  );
                })
              )}
              {row("Buy", (p) => (
                <a className="gr-mini-buy" href={p.amazonUrl} {...amazon}>
                  Check price on Amazon <ArrowUpRight size={12} />
                </a>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
