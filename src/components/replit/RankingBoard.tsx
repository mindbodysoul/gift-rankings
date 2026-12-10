import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowUpRight, BadgeCheck, Bookmark, Check, ChevronDown, ChevronUp, Minus, Scale, Star, X } from "lucide-react";
import { toggleShortlist, isShortlisted, SHORTLIST_CHANGE_EVENT } from "../../lib/shortlistStore";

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

const SORTS = ["Overall Performance", "Quality & Craft", "Value for Money", "Lowest Price"] as const;
type SortMode = (typeof SORTS)[number];
const amazon = { target: "_blank", rel: "nofollow sponsored noopener" } as const;

interface RankingBoardProps {
  guideSlug: string;
  guideTitle: string;
  base: string;
  products: RankingProduct[];
}

export default function RankingBoard({ guideSlug, guideTitle, base, products }: RankingBoardProps) {
  const [sort, setSort] = useState<SortMode>("Overall Performance");
  const [compare, setCompare] = useState<string[]>([]);
  const [modal, setModal] = useState(false);
  const [showCta, setShowCta] = useState(false);
  const leader = products[0];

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

  const sorted = useMemo(() => {
    if (sort === "Lowest Price") return [...products].sort((a, b) => a.priceMin - b.priceMin);
    if (sort === "Quality & Craft") return [...products].sort((a, b) => b.rating - a.rating);
    if (sort === "Value for Money") return [...products].sort((a, b) => b.rating / b.priceMin - a.rating / a.priceMin);
    return products;
  }, [products, sort]);

  const toggleCompare = (id: string) =>
    setCompare((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length >= 3 ? [...l.slice(1), id] : [...l, id]));
  const compared = compare.map((id) => products.find((p) => p.id === id)!).filter(Boolean);

  return (
    <>
      <div className="gr-rank-toolbar">
        <div>
          <p className="gh-eyebrow">The ranked shortlist</p>
          <h2>Every pick, with a reason.</h2>
        </div>
        <div className="gr-sort-row" role="group" aria-label="Sort products">
          {SORTS.map((m) => (
            <button key={m} className={"gr-sort " + (sort === m ? "is-active" : "")} onClick={() => setSort(m)}>
              {m}
            </button>
          ))}
        </div>
      </div>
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
        />
      )}

      <div className={"gr-mobile-cta " + (showCta ? "is-visible" : "")} aria-hidden={!showCta}>
        <div>
          <small>#1 Pick · {leader.priceRange}</small>
          <strong>{leader.name}</strong>
        </div>
        <a className="gh-button gh-button-primary" href={leader.amazonUrl} {...amazon}>
          Check price <ArrowUpRight size={14} />
        </a>
      </div>
    </>
  );
}

function ProductCard({
  product: p,
  guideSlug,
  guideTitle,
  base,
  comparing,
  onCompare,
}: {
  product: RankingProduct;
  guideSlug: string;
  guideTitle: string;
  base: string;
  comparing: boolean;
  onCompare: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(p.rank === 1);
  const [tab, setTab] = useState<"Verdict" | "Pros" | "Cons">("Verdict");
  const key = `${guideSlug}:${p.id}`;

  useEffect(() => {
    const refresh = () => setSaved(isShortlisted(key));
    refresh();
    window.addEventListener(SHORTLIST_CHANGE_EVENT, refresh);
    return () => window.removeEventListener(SHORTLIST_CHANGE_EVENT, refresh);
  }, [key]);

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
          <div className="gr-product-price">
            {p.priceRange}
            <small>Typical UK price</small>
          </div>
          <a className="gh-button gh-button-primary gr-buy" href={p.amazonUrl} {...amazon}>
            Check price on Amazon UK <ArrowUpRight size={14} />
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
              {(["Verdict", "Pros", "Cons"] as const).map((t) => (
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
            </div>
            {p.asin && <p className="gr-asin">Verified UK listing · ASIN {p.asin}</p>}
          </>
        )}
      </div>
    </article>
  );
}

function CompareModal({
  products,
  onClose,
  onRemove,
}: {
  products: RankingProduct[];
  onClose: () => void;
  onRemove: (id: string) => void;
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
              {row("Buy", (p) => (
                <a className="gr-mini-buy" href={p.amazonUrl} {...amazon}>
                  Check price on Amazon UK <ArrowUpRight size={12} />
                </a>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
