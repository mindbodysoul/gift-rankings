import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Bookmark, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  loadShortlist,
  removeFromShortlist,
  updateShortlistNote,
  parseMinPrice,
  SHORTLIST_CHANGE_EVENT,
  type ShortlistEntry,
} from "../lib/shortlistStore";

export default function ShortlistIsland() {
  const [open, setOpen] = useState(false);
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

  const total = items.reduce((sum, i) => sum + parseMinPrice(i.priceRange), 0);

  return (
    <MotionConfig reducedMotion="user">
      <button
        type="button"
        className="shortlist-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {items.length > 0 && <Bookmark size={14} className="shortlist-trigger-icon" fill="currentColor" aria-hidden="true" />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={items.length > 0 ? `count-${items.length}` : "default"}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            style={{ display: "inline-block" }}
          >
            {items.length > 0 ? `Shortlist (${items.length})` : "£200–£2,000 UK Guides"}
          </motion.span>
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="shortlist-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="shortlist-drawer"
              role="dialog"
              aria-label="Your shortlist"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
            >
              <div className="shortlist-drawer-header">
                <h2>Your Shortlist</h2>
                <button type="button" aria-label="Close shortlist" onClick={() => setOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <p className="shortlist-summary">
                {items.length} saved · Total £{total.toLocaleString("en-GB")}
              </p>
              {items.length === 0 ? (
                <p className="shortlist-empty">
                  Nothing saved yet — use "Save to Shortlist" on any guide to add a product here.
                </p>
              ) : (
                <ul className="shortlist-items">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.key}
                        layout
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="shortlist-item"
                      >
                        <div className="shortlist-item-row">
                          <div>
                            <a href={item.href}>{item.name}</a>
                            <span className="shortlist-item-price">{item.priceRange}</span>
                          </div>
                          <button
                            type="button"
                            className="shortlist-remove"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => removeFromShortlist(item.key)}
                          >
                            ×
                          </button>
                        </div>
                        <input
                          type="text"
                          className="shortlist-note"
                          placeholder="Add recipient or occasion note…"
                          defaultValue={item.note}
                          onChange={(e) => updateShortlistNote(item.key, e.target.value)}
                        />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
