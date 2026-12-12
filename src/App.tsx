/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { EncyclopediaModal } from './components/EncyclopediaModal';
import { GameplayHUD } from './components/GameplayHUD';
import { SettingsModal } from './components/SettingsModal';
import { StartScreen } from './components/StartScreen';
import { ZooViewport } from './components/ZooViewport';
import {
  ANIMALS,
  type ActionId,
  type AnimalActionConfig,
  type AnimalId,
} from './data/gameConfig';
import {
  clearProgress,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
  type GameSettings,
  type ZooProgress,
} from './data/storage';
import { useAutoLandscape } from './hooks/useAutoLandscape';
import {
  canExecuteAction,
  evaluateSequence,
  recordAction,
  resetSequence,
  type JudgmentStatus,
} from './logic/sequenceJudge';
import { type SceneMode } from './three/ZooSceneController';

type ScreenView = 'map' | 'play';

export default function App() {
  const { isRotatedLandscape } = useAutoLandscape();
  const [screen, setScreen] = useState<ScreenView>('map');
  const [selectedAnimalId, setSelectedAnimalId] = useState<AnimalId>('horse');
  const [executedSequence, setExecutedSequence] = useState<ActionId[]>(() => resetSequence());
  const [activeAction, setActiveAction] = useState<AnimalActionConfig | null>(null);
  const [judgmentStatus, setJudgmentStatus] = useState<JudgmentStatus>('pending');
  const [resetSignal, setResetSignal] = useState(0);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ZooProgress>(() => loadProgress());
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const actionTimerRef = useRef<number | null>(null);

  const currentAnimal = ANIMALS[selectedAnimalId];
  const muted = !settings.bgmEnabled && !settings.sfxEnabled;

  // Sync audio settings on mount & change
  useEffect(() => {
    soundEngine.updateSettings(settings);
    saveSettings(settings);
  }, [settings]);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      if (actionTimerRef.current !== null) {
        window.clearTimeout(actionTimerRef.current);
      }
      soundEngine.stopAll();
    };
  }, []);

  const clearPendingActionTimer = useCallback(() => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    setSettings((prev) => {
      const currentlyMuted = !prev.bgmEnabled && !prev.sfxEnabled;
      return {
        ...prev,
        bgmEnabled: currentlyMuted,
        sfxEnabled: currentlyMuted,
      };
    });
  }, []);

  const handleBackToMap = useCallback(() => {
    clearPendingActionTimer();
    soundEngine.unlock();
    soundEngine.playClick();
    soundEngine.startBgm('zoo');
    setActiveAction(null);
    setExecutedSequence(resetSequence());
    setJudgmentStatus('pending');
    setResetSignal((n) => n + 1);
    setScreen('map');
  }, [clearPendingActionTimer]);

  const handleSelectAnimal = useCallback(
    (animalId: AnimalId) => {
      clearPendingActionTimer();
      soundEngine.unlock();
      soundEngine.playClick();
      soundEngine.startBgm('zoo');
      setSelectedAnimalId(animalId);
      setExecutedSequence(resetSequence());
      setActiveAction(null);
      setJudgmentStatus('pending');
      setResetSignal((n) => n + 1);
      setScreen('play');
    },
    [clearPendingActionTimer],
  );

  const handleRetry = useCallback(() => {
    clearPendingActionTimer();
    soundEngine.unlock();
    soundEngine.playClick();
    soundEngine.startBgm('zoo');
    setExecutedSequence(resetSequence());
    setActiveAction(null);
    setJudgmentStatus('pending');
    setResetSignal((n) => n + 1);
  }, [clearPendingActionTimer]);

  const handleExecuteAction = useCallback(
    (action: AnimalActionConfig) => {
      if (activeAction !== null) return;
      if (!canExecuteAction(executedSequence, action.id, currentAnimal)) return;

      soundEngine.unlock();
      soundEngine.playClick();
      soundEngine.playActionSfx(currentAnimal.id, action.id);

      const nextSequence = recordAction(executedSequence, action.id, currentAnimal);
      setExecutedSequence(nextSequence);
      setActiveAction(action);

      clearPendingActionTimer();
      actionTimerRef.current = window.setTimeout(() => {
        actionTimerRef.current = null;
        setActiveAction(null);

        const evaluation = evaluateSequence(nextSequence, currentAnimal);
        if (evaluation.status === 'success') {
          setJudgmentStatus('success');
          soundEngine.playSuccessFanfare(currentAnimal.id);
          setProgress((prev) => {
            const next: ZooProgress = {
              unlockedAnimals: {
                ...prev.unlockedAnimals,
                [currentAnimal.id]: true,
              },
              attempts: {
                ...prev.attempts,
                [currentAnimal.id]: (prev.attempts[currentAnimal.id] ?? 0) + 1,
              },
              successes: {
                ...prev.successes,
                [currentAnimal.id]: (prev.successes[currentAnimal.id] ?? 0) + 1,
              },
            };
            saveProgress(next);
            return next;
          });
        } else if (evaluation.status === 'failure') {
          setJudgmentStatus('failure');
          soundEngine.playFailureCue();
          setProgress((prev) => {
            const next: ZooProgress = {
              ...prev,
              attempts: {
                ...prev.attempts,
                [currentAnimal.id]: (prev.attempts[currentAnimal.id] ?? 0) + 1,
              },
            };
            saveProgress(next);
            return next;
          });
        }
      }, action.durationMs);
    },
    [activeAction, clearPendingActionTimer, currentAnimal, executedSequence],
  );

  // Derive 3D SceneMode cleanly from current game state
  const sceneMode = useMemo<SceneMode>(() => {
    if (screen === 'map') return { kind: 'intro' };
    if (activeAction) {
      return {
        kind: 'animal_action',
        animal: selectedAnimalId,
        action: activeAction.id,
        startedAt: Date.now(),
      };
    }
    if (judgmentStatus === 'success') {
      return { kind: 'animal_success', animal: selectedAnimalId, startedAt: Date.now() };
    }
    if (judgmentStatus === 'failure') {
      return { kind: 'animal_failure', animal: selectedAnimalId, startedAt: Date.now() };
    }
    return { kind: 'animal_idle', animal: selectedAnimalId };
  }, [screen, selectedAnimalId, activeAction, judgmentStatus]);

  return (
    <main
      className={`landscape-stage select-none ${isRotatedLandscape ? 'landscape-stage--rotated' : ''}`}
    >
      {/* Full-screen 3D cartoon world kept mounted for instant zero-lag transitions */}
      <ZooViewport mode={sceneMode} resetSignal={resetSignal} />

      {/* Interactive Zoo Map Start Screen */}
      {screen === 'map' && (
        <StartScreen
          progress={progress}
          muted={muted}
          onSelectAnimal={handleSelectAnimal}
          onOpenEncyclopedia={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setEncyclopediaOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active 3D Animal Zone Gameplay HUD */}
      {screen === 'play' && (
        <GameplayHUD
          animal={currentAnimal}
          resetSignal={resetSignal}
          executedSequence={executedSequence}
          activeAction={activeAction}
          judgmentStatus={judgmentStatus}
          muted={muted}
          onExecuteAction={handleExecuteAction}
          onRetry={handleRetry}
          onBackToSelect={handleBackToMap}
          onOpenEncyclopedia={() => {
            soundEngine.playClick();
            setEncyclopediaOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Encyclopedia Modal */}
      <EncyclopediaModal
        open={encyclopediaOpen}
        progress={progress}
        onClose={() => {
          soundEngine.playClick();
          setEncyclopediaOpen(false);
        }}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdateSettings={(next) => {
          soundEngine.unlock();
          setSettings(next);
        }}
        onReplayIntro={handleBackToMap}
        onResetProgress={() => {
          soundEngine.playClick();
          setProgress(clearProgress());
        }}
        onClose={() => {
          soundEngine.playClick();
          setSettingsOpen(false);
        }}
      />
    </main>
  );
}
