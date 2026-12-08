import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { CrazyGamesService } from './game/CrazyGamesService';
import { SaveSystem } from './game/SaveSystem';
import './index.css';

async function bootstrap() {
  const rootEl = document.getElementById('root')!;
  const root = createRoot(rootEl);

  // Show subtle warm-ivory loader only if SDK initialization takes >120ms
  let loaderTimer: number | undefined = window.setTimeout(() => {
    root.render(
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#F7F6F2] text-[#30343B] gap-3 select-none">
        <div className="w-10 h-10 rounded-2xl border-2 border-[#3E6E99]/40 bg-[#A9CBE8]/25 animate-pulse" />
        <p className="font-display text-sm font-medium text-[#8C929B]">Loading Prism Sling…</p>
      </div>
    );
  }, 120);

  await CrazyGamesService.waitForInitialBoot();

  if (loaderTimer !== undefined) {
    window.clearTimeout(loaderTimer);
    loaderTimer = undefined;
  }

  // Hydrate save from CrazyGames Data Module (or localStorage fallback) post-SDK init
  SaveSystem.reload();

  root.render(<App />);
}

void bootstrap();
