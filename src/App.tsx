import { GameCanvas } from './components/scene/GameCanvas';
import { GameHUD } from './components/hud/GameHUD';

export function App() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-sky-300">
      <GameCanvas />
      <GameHUD />
    </main>
  );
}

export default App;