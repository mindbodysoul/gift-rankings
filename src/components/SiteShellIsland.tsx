import { useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, Menu, Trash2, X } from "lucide-react";
import {
  loadShortlist,
  removeFromShortlist,
  updateShortlistNote,
  parseMinPrice,
  SHORTLIST_CHANGE_EVENT,
  type ShortlistEntry,
} from "../lib/shortlistStore";

interface NavLink {
  href: string;
  label: string;
}

interface SiteShellIslandProps {
  base: string;
  navLinks: NavLink[];
}

export default function SiteShellIsland({ base, navLinks }: SiteShellIslandProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [items, setItems] = useState<ShortlistEntry[]>([]);

  useEffect(() => {
    const refresh = () => setItems(loadShortlist());
    refresh();
    window.addEventListener(SHORTLIST_CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SHORTLIST_CHANGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <>
      <div className="gr-nav-right">
        <button
          type="button"
          className="atelier-nav-action gr-saved"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open saved shortlist"
        >
          <Bookmark size={16} /> <span className="gr-saved-label">Saved</span>
          <span className="gr-badge">{items.length}</span>
        </button>
        <button
          type="button"
          className="atelier-menu-toggle"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      {menuOpen && (
        <nav className="atelier-mobile-menu" aria-label="Mobile navigation">
          {navLinks.map((l) => (
            <a key={l.href} href={`${base}${l.href}`} onClick={() => setMenuOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
      )}

      <div className={"gr-drawer-root " + (drawerOpen ? "is-open" : "")} aria-hidden={!drawerOpen}>
        <div className="gr-drawer-scrim" onClick={() => setDrawerOpen(false)} />
        <aside className="gr-drawer" role="dialog" aria-label="Saved shortlist">
          <div className="gr-drawer-head">
            <div>
              <p className="gh-eyebrow">Your saved shortlist</p>
              <h2>
                {items.length} saved gift{items.length === 1 ? "" : "s"}
              </h2>
            </div>
            <button className="gr-icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close shortlist">
              <X size={18} />
            </button>
          </div>
          {items.length === 0 ? (
            <div className="gh-empty gr-drawer-empty">
              <Bookmark size={22} />
              <strong>Nothing saved yet.</strong>
              <span>Tap "Save to shortlist" on any ranked product to keep it here.</span>
              <a href={`${base}guides`} onClick={() => setDrawerOpen(false)} className="gr-link-btn">
                Browse guides
              </a>
            </div>
          ) : (
            <ul className="gr-drawer-list">
              {items.map((item) => (
                <li key={item.key}>
                  <div className="gr-drawer-img">{item.imageUrl && <img src={item.imageUrl} alt={item.name} />}</div>
                  <div className="gr-drawer-info">
                    <a href={item.href} onClick={() => setDrawerOpen(false)} className="gr-drawer-name">
                      {item.name}
                    </a>
                    <small>
                      {item.guideTitle ?? "Gift Rankings"} · <strong>{item.priceRange}</strong>
                    </small>
                    <input
                      type="text"
                      className="gr-drawer-note"
                      placeholder="Add recipient or occasion note…"
                      defaultValue={item.note}
                      onChange={(e) => updateShortlistNote(item.key, e.target.value)}
                    />
                    <div className="gr-drawer-actions">
                      <a href={item.href} className="gr-mini-buy">
                        See ranking <ArrowUpRight size={12} />
                      </a>
                      <button onClick={() => removeFromShortlist(item.key)} className="gr-mini-remove">
                        <Trash2 size={12} /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {items.length > 0 && (
            <button
              className="gr-drawer-clear"
              onClick={() => {
                for (const item of items) removeFromShortlist(item.key);
              }}
            >
              Clear shortlist
            </button>
          )}
        </aside>
      </div>
    </>
  );
}
