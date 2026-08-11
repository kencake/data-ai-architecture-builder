import { Handle, Position, NodeProps } from '@xyflow/react';
import { cards } from '../../data/cards';
import { CATEGORIES } from '../../data/taxonomy';
import { catColor, catBg, displayName } from '../../lib/format';
import { useStore } from '../../state/store';

/**
 * Custom canvas node (§41). Compact SaaS card: [emoji] Name / Category / purpose,
 * category-tinted left edge, small vendor label. Long text lives in the inspector,
 * never in the node. Explain mode surfaces the PURPOSE (§48); Data-Flow mode dims
 * off-path nodes (§49); overlays add a caption (§18–21).
 */

export interface ArchNodeData {
  cardId: string;
  chips: string[];
  dimmed: boolean;
  explain: boolean;
  overlayCaption?: string;
  /** true when this node is the current Follow-Data step (adds a glow + pulse) */
  current?: boolean;
  [key: string]: unknown;
}

export function ArchNode({ id, data, selected }: NodeProps) {
  const d = data as ArchNodeData;
  const card = cards.get(d.cardId);
  const abstraction = useStore((s) => s.abstraction);
  if (!card) return null;

  const cat = CATEGORIES[card.primary_category];
  const cls = ['node'];
  if (selected) cls.push('selected');
  if (d.dimmed) cls.push('dimmed');
  if (d.explain) cls.push('explain');
  if (d.current) cls.push('current');

  return (
    <div
      className={cls.join(' ')}
      style={{ ['--cat' as string]: catColor(card.primary_category), position: 'relative' }}
    >
      <Handle type="target" position={Position.Left} />
      <div className="n-title">
        <span aria-hidden>{card.emoji}</span>
        <span>{displayName(card, abstraction)}</span>
      </div>
      {d.explain ? (
        <div className="n-purpose-big">{card.short_purpose.toUpperCase()}</div>
      ) : (
        <>
          <div className="n-cat" style={{ color: catColor(card.primary_category) }}>
            {cat.emoji} {cat.label}
          </div>
          <div className="n-purpose">{card.short_purpose}</div>
        </>
      )}

      {d.chips.length > 0 && (
        <div className="chips">
          {d.chips.map((chipId) => {
            const chip = cards.get(chipId);
            return (
              <span
                key={chipId}
                className="chip-tag"
                style={{ background: chip ? catBg(chip.primary_category) : undefined }}
              >
                {chip?.emoji} {chip?.name}
              </span>
            );
          })}
        </div>
      )}

      {d.overlayCaption && <div className="overlay-caption">{d.overlayCaption}</div>}

      {abstraction !== 'generic' && <span className="n-vendor">{card.vendor}</span>}
      <Handle type="source" position={Position.Right} id={`${id}-out`} />
    </div>
  );
}
