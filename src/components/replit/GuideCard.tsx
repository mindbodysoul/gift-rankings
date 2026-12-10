import { ArrowRight, ArrowUpRight, Star } from "lucide-react";

export interface GuideCardData {
  slug: string;
  url: string;
  title: string;
  category: string;
  budgetId: string;
  summary: string;
  topPickName: string;
  topPickPrice: string;
  topPickRating: number;
  topPickImage?: string;
  updated: string;
  itemCount: number;
}

export function GuideCard({ guide, showUpdated }: { guide: GuideCardData; showUpdated?: boolean }) {
  return (
    <article className="gh-guide-card">
      <a className="gh-guide-art" href={guide.url} aria-label={"Read " + guide.title}>
        {guide.topPickImage && <img src={guide.topPickImage} alt={guide.topPickName} loading="lazy" />}
        <span className="gh-guide-tag">{guide.category}</span>
      </a>
      <div className="gh-guide-info">
        <a href={guide.url} className="gh-guide-title">
          {guide.title}
          <ArrowUpRight size={16} />
        </a>
        {showUpdated && <span className="gr-guide-updated">Reviewed {guide.updated}</span>}
        <p className="gh-guide-description">{guide.summary}</p>
        <div className="gh-guide-product">
          <span className="gh-product-label">BEST OVERALL</span>
          <strong>{guide.topPickName}</strong>
        </div>
        <div className="gh-guide-meta">
          <strong>{guide.topPickPrice}</strong>
          <span>
            <Star size={13} fill="currentColor" /> {guide.topPickRating.toFixed(1)}
          </span>
        </div>
        <a className="gh-card-read" href={guide.url}>
          See the top {guide.itemCount} <ArrowRight size={14} />
        </a>
      </div>
    </article>
  );
}
