import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface BracketPreview {
  id: string;
  label: string;
  count: number;
  topPick: { name: string; rating: number; priceRange: string; guideSlug: string } | null;
}

export interface TopPick {
  guideSlug: string;
  guideTitle: string;
  id: string;
  name: string;
  rating: number;
  priceRange: string;
  blurb: string;
  pros: string[];
  cons: string[];
  badge?: string;
}

interface HomeDynamicProps {
  base: string;
  bracketPreviews: BracketPreview[];
  topPicks: TopPick[];
}

export function BudgetCards({ base, bracketPreviews }: HomeDynamicProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className="budget-cards">
        {bracketPreviews.map((b) => (
          <a
            key={b.id}
            className="budget-card"
            href={`${base}guides?budget=${b.id}`}
            onMouseEnter={() => setHovered(b.id)}
            onMouseLeave={() => setHovered((h) => (h === b.id ? null : h))}
            onFocus={() => setHovered(b.id)}
            onBlur={() => setHovered((h) => (h === b.id ? null : h))}
          >
            <span className="budget-label">{b.label}</span>
            <span className="budget-count">
              {b.count} {b.count === 1 ? "Guide" : "Guides"}
            </span>
            <AnimatePresence>
              {hovered === b.id && b.topPick && (
                <motion.span
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.15 }}
                  className="budget-card-preview"
                >
                  Top in budget: {b.topPick.name} — {b.topPick.rating.toFixed(1)}/5 · {b.topPick.priceRange}
                </motion.span>
              )}
            </AnimatePresence>
          </a>
        ))}
      </div>
    </MotionConfig>
  );
}

export function TopPicksTable({ base, topPicks }: HomeDynamicProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className="top-picks-table-wrap">
        <table className="top-picks-table">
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
            {topPicks.map((p) => {
              const open = openId === `${p.guideSlug}:${p.id}`;
              return (
                <Fragment key={`${p.guideSlug}:${p.id}`}>
                  <tr>
                    <td className="top-picks-name">{p.name}</td>
                    <td className="top-picks-guide">{p.guideTitle}</td>
                    <td className="top-picks-rating">{p.rating.toFixed(1)}/5</td>
                    <td className="top-picks-price">{p.priceRange}</td>
                    <td className="top-picks-action">
                      <button
                        type="button"
                        className="top-picks-inspect-btn"
                        aria-expanded={open}
                        onClick={() => setOpenId(open ? null : `${p.guideSlug}:${p.id}`)}
                      >
                        Inspect
                        <ChevronDown size={13} className={open ? "chevron-open" : ""} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  <tr className="top-picks-panel-row">
                    <td colSpan={5} style={{ padding: 0, border: open ? undefined : "none" }}>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="top-picks-panel"
                          >
                            <p>{p.blurb}</p>
                            <div className="pros-cons">
                              <div className="pros">
                                <h3>Pros</h3>
                                <ul>
                                  {p.pros.map((pro) => (
                                    <li key={pro}>{pro}</li>
                                  ))}
                                </ul>
                              </div>
                              <div className="cons">
                                <h3>Cons</h3>
                                <ul>
                                  {p.cons.map((con) => (
                                    <li key={con}>{con}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                            <a className="section-link" href={`${base}reviews/${p.guideSlug}#${p.id}`}>
                              See full ranking →
                            </a>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </MotionConfig>
  );
}
