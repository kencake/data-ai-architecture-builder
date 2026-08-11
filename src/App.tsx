import { useState } from 'react';
import { Toolbar } from './components/Toolbar';
import { Library } from './components/cards/Library';
import { Canvas } from './components/canvas/Canvas';
import { Inspector } from './components/inspector/Inspector';
import { ScenarioHeader } from './components/scenario/ScenarioHeader';
import { FollowDataStepper } from './components/canvas/FollowDataStepper';
import { TemplatePicker } from './components/canvas/TemplatePicker';
import { ConnectSuggestions } from './components/canvas/ConnectSuggestions';
import { Feedback } from './components/feedback/Feedback';
import { ExplainModal } from './components/ExplainModal';
import { CheatSheet } from './components/CheatSheet';
import { useStore } from './state/store';

export default function App() {
  const [explainOpen, setExplainOpen] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const mode = useStore((s) => s.mode);

  return (
    <div className="app">
      <Toolbar onExplain={() => setExplainOpen(true)} onCheatSheet={() => setCheatOpen(true)} />
      <div className="body">
        <Library />
        <div className="canvas-wrap">
          <ScenarioHeader />
          <Canvas />
          {mode === 'build' && <TemplatePicker />}
          {mode === 'build' && <ConnectSuggestions />}
          <Feedback />
          {mode === 'data-flow' && <FollowDataStepper />}
        </div>
        <Inspector />
      </div>
      {explainOpen && <ExplainModal onClose={() => setExplainOpen(false)} />}
      {cheatOpen && <CheatSheet onClose={() => setCheatOpen(false)} />}
    </div>
  );
}
