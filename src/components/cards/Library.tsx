import { useMemo, useState } from 'react';
import { cards } from '../../data/cards';
import { CATEGORIES, VendorId, VENDORS } from '../../data/taxonomy';
import { catColor } from '../../lib/format';
import { useStore, useScenario } from '../../state/store';
import { Card } from '../../data/cards/schema';

/**
 * Component library (§44). SaaS command-panel feel: search + vendor pills + a
 * scannable list of compact draggable cards, grouped by category. Only cards the
 * current scenario offers are shown (§26). Layer-chip cards (Parquet/Delta) are
 * shown but marked as "attach to storage".
 */

const VENDOR_ORDER: VendorId[] = ['generic', 'oss', 'aws', 'azure', 'gcp', 'databricks', 'snowflake', 'other'];

export function Library() {
  const scenario = useScenario();
  const [query, setQuery] = useState('');
  const [vendor, setVendor] = useState<VendorId | 'all'>('all');
  const abstraction = useStore((s) => s.abstraction);

  const available: Card[] = useMemo(() => {
    const ids = scenario?.availableCards ?? [];
    return ids.map((id) => cards.get(id)).filter((c): c is Card => !!c);
  }, [scenario]);

  const filtered = available.filter((c) => {
    if (vendor !== 'all' && c.vendor !== vendor) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.short_purpose.toLowerCase().includes(q) ||
        CATEGORIES[c.primary_category].label.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // group by category for scannability
  const groups = useMemo(() => {
    const m = new Map<string, Card[]>();
    for (const c of filtered) {
      const key = CATEGORIES[c.primary_category].label;
      m.set(key, [...(m.get(key) ?? []), c]);
    }
    return [...m.entries()];
  }, [filtered]);

  const onDragStart = (e: React.DragEvent, cardId: string) => {
    if (!e.dataTransfer) return;
    e.dataTransfer.setData('application/card-id', cardId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const vendorsPresent = new Set(available.map((c) => c.vendor));

  return (
    <aside className="library">
      <input
        className="search"
        placeholder="🔎  Search components"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="pills">
        <button className={`pill ${vendor === 'all' ? 'active' : ''}`} onClick={() => setVendor('all')}>
          All
        </button>
        {VENDOR_ORDER.filter((v) => vendorsPresent.has(v)).map((v) => (
          <button key={v} className={`pill ${vendor === v ? 'active' : ''}`} onClick={() => setVendor(v)}>
            {VENDORS[v].label}
          </button>
        ))}
      </div>

      {groups.map(([label, list]) => (
        <div key={label}>
          <div className="lib-group-title">{label}</div>
          {list.map((c) => (
            <div
              key={c.id}
              className="libcard"
              draggable
              onDragStart={(e) => onDragStart(e, c.id)}
              style={{ ['--cat' as string]: catColor(c.primary_category) }}
              title={c.short_purpose}
            >
              <div className="name">
                <span aria-hidden>{c.emoji}</span>
                {abstraction === 'generic' ? CATEGORIES[c.primary_category].label : c.name}
              </div>
              <div className="meta">
                <span>{c.is_layer_chip ? 'Layer — attach to storage' : c.short_purpose}</span>
                <span>{VENDORS[c.vendor].label}</span>
              </div>
            </div>
          ))}
        </div>
      ))}
    </aside>
  );
}
