import { lazy, Suspense, useEffect } from 'react';
import { runCar } from './store/drive';
import { pauseSoundWhenHidden } from './store/sound';
import { useCar } from './store/useCar';
import { followOtherTabs } from './store/useCases';
import { DoorButton } from './ui/DoorButton';
import { BrokenNow } from './ui/BrokenNow';
import { DriveBar } from './ui/DriveBar';
import { DueTags } from './ui/DueTags';
import { FlowBar, FlowNotes } from './ui/FlowBar';
import { HoverName } from './ui/HoverName';
import { SidePanel } from './ui/SidePanel';
import { SlowMotion } from './ui/SlowMotion';
import { SystemList } from './ui/SystemList';
import { useNarrow } from './ui/useNarrow';
import { ViewBar } from './ui/ViewBar';

// The 3D code is most of the download. The page around it can show first.
const CarScene = lazy(() => import('./scene/CarScene'));

export function App() {
  const select = useCar((state) => state.select);
  const narrow = useNarrow();
  useEffect(runCar, []);
  useEffect(pauseSoundWhenHidden, []);
  useEffect(followOtherTabs, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [select]);

  return (
    <div className="app">
      {!narrow && <SystemList />}
      <main className="stage">
        <Suspense fallback={<p className="loading">Loading the car</p>}>
          <CarScene />
        </Suspense>
        <div className="stage-top">
          <ViewBar />
          <FlowBar />
          {!narrow && <FlowNotes />}
          <BrokenNow />
        </div>
        <DueTags />
        <HoverName />
        <div className="stage-bottom">
          <DoorButton />
          <SlowMotion />
        </div>
      </main>
      <SidePanel />
      {!narrow && <DriveBar />}
    </div>
  );
}
