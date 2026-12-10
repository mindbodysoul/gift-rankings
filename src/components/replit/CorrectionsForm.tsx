import { useState } from "react";
import type { FormEvent } from "react";
import { Send } from "lucide-react";

const CONTACT_EMAIL = "asedani@atelio-services.com";
const ISSUES = ["Outdated price", "Broken link", "Wrong model", "Out of stock", "Other"];

interface Guide {
  slug: string;
  title: string;
}

export default function CorrectionsForm({ guides }: { guides: Guide[] }) {
  const [form, setForm] = useState({ guide: guides[0]?.slug ?? "", product: "", issue: ISSUES[0], details: "", email: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.product.trim().length < 2) errs.product = "Tell us which product needs attention.";
    if (form.details.trim().length < 10) errs.details = "A short description helps us fix it faster (10+ characters).";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "That email doesn't look quite right.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const guideTitle = guides.find((g) => g.slug === form.guide)?.title ?? form.guide;
    const subject = `Correction: ${form.product} (${guideTitle})`;
    const body = [
      `Guide: ${guideTitle}`,
      `Product: ${form.product}`,
      `Issue: ${form.issue}`,
      "",
      form.details,
      "",
      form.email ? `Reply to: ${form.email}` : "",
    ].join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  if (sent) {
    return (
      <div className="gh-empty" style={{ minHeight: "auto", padding: "24px" }}>
        <strong>Your email client should have opened.</strong>
        <span>
          Send it through and we'll re-check {form.product || "that product"} within a few working days. Didn't open?
          Email us directly at {CONTACT_EMAIL}.
        </span>
        <button onClick={() => setSent(false)}>Report another issue</button>
      </div>
    );
  }

  return (
    <form className="gr-form" onSubmit={submit} noValidate>
      <div className="gr-form-row">
        <div className="gr-field">
          <label htmlFor="f-guide">Guide</label>
          <select id="f-guide" value={form.guide} onChange={(e) => set("guide", e.target.value)}>
            {guides.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
        <div className="gr-field">
          <label htmlFor="f-issue">Issue</label>
          <select id="f-issue" value={form.issue} onChange={(e) => set("issue", e.target.value)}>
            {ISSUES.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="gr-field">
        <label htmlFor="f-product">Product</label>
        <input id="f-product" value={form.product} onChange={(e) => set("product", e.target.value)} placeholder="e.g. Sage Bambino Plus" />
        {errors.product && <span className="err">{errors.product}</span>}
      </div>
      <div className="gr-field">
        <label htmlFor="f-details">What's wrong?</label>
        <textarea
          id="f-details"
          value={form.details}
          onChange={(e) => set("details", e.target.value)}
          placeholder="The price is now around £279 on Amazon UK…"
        />
        {errors.details && <span className="err">{errors.details}</span>}
      </div>
      <div className="gr-field">
        <label htmlFor="f-email">Email (optional)</label>
        <input
          id="f-email"
          type="email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder="So we can let you know it's fixed"
        />
        {errors.email && <span className="err">{errors.email}</span>}
      </div>
      <button type="submit" className="gh-button gh-button-primary">
        Send report <Send size={14} />
      </button>
    </form>
  );
}
