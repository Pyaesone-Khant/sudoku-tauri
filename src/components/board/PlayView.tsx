import { ViewTransition } from 'react';
import { useGame } from '../../context/GameProvider';
import { useKeyboardControls } from '../../hooks/useKeyboardControls';
import { HintBanner } from './HintBanner';
import { PlaySidebar } from './PlaySidebar';
import { SudokuBoard } from './SudokuBoard';
import { VictorySummary } from './VictorySummary';
import { WelcomeScreen } from './WelcomeScreen';

/**
 * Primary solving workspace composing the 9×9 SudokuBoard, PlaySidebar,
 * floating HintBanner, VictorySummary, and empty-state WelcomeScreen.
 */
export function PlayView() {
  const { state, actions, meta } = useGame();
  const { game } = state;

  useKeyboardControls(state.activeTab === 'play' && state.activeModal === null);

  if (meta.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-[13px] text-[var(--ink-secondary)]">
        Loading…
      </div>
    );
  }

  if (!game) {
    return <WelcomeScreen />;
  }

  return (
    <section className="relative flex w-full flex-1 items-center justify-center px-6 py-6">
      {game.active_hint ? (
        <ViewTransition enter="vt-banner-in" exit="vt-banner-out" default="none">
          <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-6">
            <div className="pointer-events-auto w-full max-w-[732px]">
              <HintBanner />
            </div>
          </div>
        </ViewTransition>
      ) : null}

      <div className="flex items-center justify-center gap-7">
        <SudokuBoard />
        <PlaySidebar />
      </div>

      <VictorySummary
        game={game}
        onNewStandardGame={() => actions.openModal('newGame')}
        onOpenDailyCalendar={() => actions.setActiveTab('daily')}
      />
    </section>
  );
}
