import { useState } from 'react';
import { useStore, useScenario, Mode, OverlayId, AbstractionMode } from '../state/store';
import { allScenarios } from '../data/scenarios';

/** Top navigation (§46): Build/Explain/Data-Flow, View overlays, abstraction
 *  mode, and the primary actions (Explain Architecture, Follow Data, undo/reset). */
export function Toolbar({ onExplain, onCheatSheet }: { onExplain: () => void; onCheatSheet: () => void }) {
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  const overlays = useStore((s) => s.overlays);
  const toggleOverlay = useStore((s) => s.toggleOverlay);
  const abstraction = useStore((s) => s.abstraction);
  const setAbstraction = useStore((s) => s.setAbstraction);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const reset = useStore((s) => s.reset);
  const startFollow = useStore((s) => s.startFollow);
  const loadTemplate = useStore((s) => s.loadTemplate);
  const scenarioId = useStore((s) => s.scenarioId);
  const setScenario = useStore((s) => s.setScenario);
  const past = useStore((s) => s.past.length);
  const future = useStore((s) => s.future.length);
  const scenario = useScenario();
  const [viewOpen, setViewOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const templates = scenario?.templates ?? [];

  const modes: { id: Mode; label: string }[] = [
    { id: 'build', label: 'Build' },
    { id: 'explain', label: 'Explain' },
    { id: 'data-flow', label: 'Data Flow' },
  ];
  const overlayList: { id: OverlayId; label: string }[] = [
    { id: 'storage', label: '🗄️ Storage' },
    { id: 'compute', label: '⚙️ Compute' },
    { id: 'governance', label: '🛡️ Governance' },
    { id: 'orchestration', label: '🕐 Orchestration' },
  ];
  const abstractions: AbstractionMode[] = ['generic', 'product', 'expert'];

  return (
    <header className="topbar">
      <span className="brand">Data &amp; AI Architecture Builder</span>

      <select
        className="scenario-select"
        value={scenarioId}
        onChange={(e) => setScenario(e.target.value)}
        title="Switch scenario"
      >
        {allScenarios.map((s) => (
          <option key={s.id} value={s.id}>
            {s.company}
          </option>
        ))}
      </select>

      <div className="segmented">
        {modes.map((m) => (
          <button key={m.id} className={mode === m.id ? 'active' : ''} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="segmented" title="Abstraction mode (§35)">
        {abstractions.map((a) => (
          <button key={a} className={abstraction === a ? 'active' : ''} onClick={() => setAbstraction(a)}>
            {a[0].toUpperCase() + a.slice(1)}
          </button>
        ))}
      </div>

      <div className="spacer" />

      <div style={{ position: 'relative' }}>
        <button className="btn" onClick={() => setViewOpen((v) => !v)}>
          View ▾
        </button>
        {viewOpen && (
          <div
            style={{
              position: 'absolute', top: '110%', right: 0, zIndex: 30,
              background: 'var(--bg)', border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-2)', padding: 8, width: 180,
            }}
          >
            {overlayList.map((o) => (
              <label key={o.id} style={{ display: 'flex', gap: 8, padding: '6px 4px', cursor: 'pointer' }}>
                <input type="checkbox" checked={overlays[o.id]} onChange={() => toggleOverlay(o.id)} />
                {o.label}
              </label>
            ))}
          </div>
        )}
      </div>

      {templates.length > 0 && (
        <div style={{ position: 'relative' }}>
          <button className="btn" onClick={() => setTplOpen((v) => !v)}>
            Templates ▾
          </button>
          {tplOpen && (
            <div
              style={{
                position: 'absolute', top: '110%', right: 0, zIndex: 30,
                background: 'var(--bg)', border: '1px solid var(--border)',
                borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-2)', padding: 8, width: 240,
              }}
            >
              {templates.map((t) => (
                <button
                  key={t.id}
                  className="btn ghost"
                  style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 4 }}
                  onClick={() => {
                    loadTemplate(t);
                    setTplOpen(false);
                  }}
                >
                  {t.kind === 'complete' ? '✅ ' : '🧩 '}
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <button className="btn" onClick={onCheatSheet} title="Compete cheat-sheet">
        ⚔️ Compete
      </button>
      <button className="btn" onClick={onExplain}>
        ✨ Explain Architecture
      </button>
      <button
        className="btn"
        onClick={() => {
          const obj = scenario?.sampleObjects[0];
          if (obj) startFollow(obj.id);
        }}
        disabled={!scenario?.sampleObjects.length}
      >
        ▶ Follow Data
      </button>

      <button className="btn ghost" onClick={undo} disabled={!past} title="Undo">
        Undo
      </button>
      <button className="btn ghost" onClick={redo} disabled={!future} title="Redo">
        Redo
      </button>
      <button className="btn ghost" onClick={reset} title="Reset canvas">
        Reset
      </button>
    </header>
  );
}
