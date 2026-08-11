import { useMemo, useState } from 'react';
import { cards } from '../data/cards';
import { CATEGORIES, CategoryId, VENDORS, VendorId } from '../data/taxonomy';
import { Card } from '../data/cards/schema';

/**
 * Compete cheat-sheet (§test-prep). A filterable table of every competitor with
 * its cons (how to sell against it) and the Databricks counter-play. Built for
 * fast revision before a technical/compete test. Cons are Databricks competitive
 * positioning (tagged), not neutral fact.
 */

function databricksCounters(card: Card): Card[] {
  // prefer the card's declared alternatives that are Databricks products…
  const declared = card.alternatives
    .map((id) => cards.get(id))
    .filter((c): c is Card => !!c && c.vendor === 'databricks');
  if (declared.length) return declared;
  // …otherwise fall back to any Databricks card in the same primary category
  return cards
    .byCategory(card.primary_category)
    .filter((c) => c.vendor === 'databricks' && !c.is_layer_chip)
    .slice(0, 2);
}

export function CheatSheet({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [vendor, setVendor] = useState<VendorId | 'all'>('all');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const [onlyWithCons, setOnlyWithCons] = useState(true);

  // competitors = everything that isn't a Databricks product or a pure layer chip
  const competitors = useMemo(
    () => cards.all().filter((c) => c.vendor !== 'databricks' && !c.is_layer_chip),
    [],
  );

  const vendorsPresent = useMemo(
    () => [...new Set(competitors.map((c) => c.vendor))],
    [competitors],
  );
  const categoriesPresent = useMemo(
    () => [...new Set(competitors.map((c) => c.primary_category))],
    [competitors],
  );

  const rows = competitors
    .filter((c) => (vendor === 'all' ? true : c.vendor === vendor))
    .filter((c) => (category === 'all' ? true : c.primary_category === category))
    .filter((c) => (onlyWithCons ? c.cons.length > 0 : true))
    .filter((c) => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.cons.some((x) => x.toLowerCase().includes(q)) ||
        CATEGORIES[c.primary_category].label.toLowerCase().includes(q)
      );
    })
    .sort(
      (a, b) =>
        CATEGORIES[a.primary_category].label.localeCompare(CATEGORIES[b.primary_category].label) ||
        a.name.localeCompare(b.name),
    );

  const withCons = competitors.filter((c) => c.cons.length > 0).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="cheat" onClick={(e) => e.stopPropagation()}>
        <div className="cheat-head">
          <div>
            <h2>⚔️ Compete cheat-sheet</h2>
            <p className="cheat-sub">
              How to sell Databricks against each competitor. {withCons} of {competitors.length} competitors
              have compete notes. <span className="stype">[DATABRICKS_INTERNAL]</span> positioning — talking points, not neutral fact.
            </p>
          </div>
          <button className="btn" onClick={onClose}>Close</button>
        </div>

        <div className="cheat-filters">
          <input
            className="search"
            placeholder="🔎 Search product, category, or pain…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 280 }}
          />
          <select className="scenario-select" value={vendor} onChange={(e) => setVendor(e.target.value as VendorId | 'all')}>
            <option value="all">All vendors</option>
            {vendorsPresent.map((v) => (
              <option key={v} value={v}>{VENDORS[v].label}</option>
            ))}
          </select>
          <select className="scenario-select" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'all')}>
            <option value="all">All categories</option>
            {categoriesPresent.map((c) => (
              <option key={c} value={c}>{CATEGORIES[c].emoji} {CATEGORIES[c].label}</option>
            ))}
          </select>
          <label className="cheat-toggle">
            <input type="checkbox" checked={onlyWithCons} onChange={() => setOnlyWithCons((v) => !v)} />
            Only with compete notes
          </label>
          <span className="cheat-count">{rows.length} shown</span>
        </div>

        <div className="cheat-table-wrap">
          <table className="cheat-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Cons — how to sell against it</th>
                <th>Databricks counter</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const counters = databricksCounters(c);
                return (
                  <tr key={c.id}>
                    <td>
                      <div className="cheat-name">{c.emoji} {c.name}</div>
                      <div className="cheat-vendor">{VENDORS[c.vendor].label}</div>
                    </td>
                    <td className="cheat-cat">
                      {CATEGORIES[c.primary_category].emoji} {CATEGORIES[c.primary_category].label}
                    </td>
                    <td>
                      {c.cons.length ? (
                        <ul className="cheat-cons">
                          {c.cons.map((x, i) => <li key={i}>{x}</li>)}
                        </ul>
                      ) : (
                        <span className="cheat-empty">— no compete notes yet —</span>
                      )}
                    </td>
                    <td className="cheat-counter">
                      {counters.length
                        ? counters.map((d) => `${d.emoji} ${d.name}`).join(', ')
                        : '—'}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={4} className="cheat-empty" style={{ padding: 24 }}>No matches.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
