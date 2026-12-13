/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { type MoodFeedback } from './components/GameplayHUD';
import { StartScreen } from './components/StartScreen';

const loadZooViewport = () =>
  import('./components/ZooViewport').then((m) => ({ default: m.ZooViewport }));
const loadGameplayHUD = () =>
  import('./components/GameplayHUD').then((m) => ({ default: m.GameplayHUD }));

const ZooViewport = lazy(loadZooViewport);
const GameplayHUD = lazy(loadGameplayHUD);
const EncyclopediaModal = lazy(() =>
  import('./components/EncyclopediaModal').then((m) => ({ default: m.EncyclopediaModal })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const GrandFinaleModal = lazy(() =>
  import('./components/GrandFinaleModal').then((m) => ({ default: m.GrandFinaleModal })),
);
import {
  ANIMALS,
  type AnimalActionConfig,
  type AnimalId,
  type CharacterId,
} from './data/gameConfig';
import {
  clearProgress,
  isBothCharactersPerfectCleared,
  isCharacterPerfectCleared,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
  type GameSettings,
  type ZooProgress,
} from './data/storage';
import { useAutoLandscape } from './hooks/useAutoLandscape';
import { evaluateEmotionStep, type JudgmentStatus } from './logic/sequenceJudge';
import { type SceneMode } from './engine25d/Stage25DEngine';

type ScreenView = 'map' | 'play';

export default function App() {
  const { isRotatedLandscape, isCompactLandscape } = useAutoLandscape();
  const [screen, setScreen] = useState<ScreenView>('map');
  const [selectedAnimalId, setSelectedAnimalId] = useState<AnimalId>('horse');
  const [mood, setMood] = useState(0);
  const [moodFeedback, setMoodFeedback] = useState<MoodFeedback | null>(null);
  const [briefSadReaction, setBriefSadReaction] = useState(false);
  const [activeAction, setActiveAction] = useState<AnimalActionConfig | null>(null);
  const [judgmentStatus, setJudgmentStatus] = useState<JudgmentStatus>('pending');
  const [resetSignal, setResetSignal] = useState(0);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ZooProgress>(() => loadProgress());
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [grandFinaleOpen, setGrandFinaleOpen] = useState(false);

  const actionTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const sadTimerRef = useRef<number | null>(null);
  const finaleTimerRef = useRef<number | null>(null);
  const moodRef = useRef(0);
  const progressRef = useRef(progress);

  const currentAnimal = ANIMALS[selectedAnimalId];
  const maxMood = currentAnimal.correctSequence.length;
  const muted = !settings.bgmEnabled && !settings.sfxEnabled;
  const bothCleared = isBothCharactersPerfectCleared(progress);

  // Keep refs in sync for async action completion callbacks
  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  // Sync audio settings on mount & change
  useEffect(() => {
    soundEngine.updateSettings(settings);
    saveSettings(settings);
  }, [settings]);

  // Warm-prefetch the 2.5D stage & gameplay HUD after Start Screen paints so entering any zone is instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadZooViewport();
      void loadGameplayHUD();
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);

  // Wake Web Audio on the very first touch/click/key press so the Opening Fanfare starts effortlessly
  useEffect(() => {
    const wakeAudio = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', wakeAudio);
      window.removeEventListener('keydown', wakeAudio);
    };
    window.addEventListener('pointerdown', wakeAudio, { passive: true });
    window.addEventListener('keydown', wakeAudio);
    return () => {
      window.removeEventListener('pointerdown', wakeAudio);
      window.removeEventListener('keydown', wakeAudio);
    };
  }, []);

  const clearPendingTimers = useCallback(() => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (sadTimerRef.current !== null) {
      window.clearTimeout(sadTimerRef.current);
      sadTimerRef.current = null;
    }
    if (finaleTimerRef.current !== null) {
      window.clearTimeout(finaleTimerRef.current);
      finaleTimerRef.current = null;
    }
  }, []);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      clearPendingTimers();
      soundEngine.stopAll();
    };
  }, [clearPendingTimers]);

  const resetRoundState = useCallback(() => {
    clearPendingTimers();
    moodRef.current = 0;
    setMood(0);
    setMoodFeedback(null);
    setBriefSadReaction(false);
    setActiveAction(null);
    setJudgmentStatus('pending');
    setResetSignal((n) => n + 1);
  }, [clearPendingTimers]);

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

  const handleSelectCharacter = useCallback((characterId: CharacterId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setSettings((prev) => ({ ...prev, selectedCharacter: characterId }));
  }, []);

  const handleBackToMap = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    soundEngine.enterMapScene();
    resetRoundState();
    setScreen('map');
  }, [resetRoundState]);

  const handleReplayOpening = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    soundEngine.playOpeningSequence();
    resetRoundState();
    setScreen('map');
  }, [resetRoundState]);

  const handleSelectAnimal = useCallback(
    (animalId: AnimalId) => {
      soundEngine.unlock();
      soundEngine.playClick();
      soundEngine.enterAnimalZone(animalId, true);
      setSelectedAnimalId(animalId);
      resetRoundState();
      setScreen('play');
    },
    [resetRoundState],
  );

  const handleRetry = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    soundEngine.enterAnimalZone(selectedAnimalId, false);
    resetRoundState();
  }, [resetRoundState, selectedAnimalId]);

  const handleOpenEncyclopedia = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (
      isCharacterPerfectCleared(progress, settings.selectedCharacter) ||
      isBothCharactersPerfectCleared(progress)
    ) {
      soundEngine.playEncyclopediaCelebration();
    }
    setEncyclopediaOpen(true);
  }, [progress, settings.selectedCharacter]);

  const handleOpenGrandFinale = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    soundEngine.playEncyclopediaCelebration();
    setGrandFinaleOpen(true);
  }, []);

  const handleExecuteAction = useCallback(
    (action: AnimalActionConfig) => {
      if (activeAction !== null || judgmentStatus === 'success') return;

      soundEngine.unlock();
      soundEngine.playClick();
      soundEngine.playActionSfx(currentAnimal.id, action.id);

      clearPendingTimers();
      setMoodFeedback(null);
      setBriefSadReaction(false);
      setActiveAction(action);

      actionTimerRef.current = window.setTimeout(() => {
        actionTimerRef.current = null;
        setActiveAction(null);

        const stepResult = evaluateEmotionStep(moodRef.current, action.id, currentAnimal);
        moodRef.current = stepResult.nextMood;
        setMood(stepResult.nextMood);

        if (stepResult.status === 'success') {
          setJudgmentStatus('success');
          setMoodFeedback(null);
          soundEngine.playSuccessFanfare(currentAnimal.id);

          const prevProgress = progressRef.current;
          const activeCharacter = settings.selectedCharacter;
          const wasBothCleared = isBothCharactersPerfectCleared(prevProgress);
          const nextCharacterUnlocks = {
            ...prevProgress.unlockedByCharacter[activeCharacter],
            [currentAnimal.id]: true,
          };
          const nextProgress: ZooProgress = {
            unlockedAnimals: {
              ...prevProgress.unlockedAnimals,
              [currentAnimal.id]: true,
            },
            unlockedByCharacter: {
              ...prevProgress.unlockedByCharacter,
              [activeCharacter]: nextCharacterUnlocks,
            },
            attempts: {
              ...prevProgress.attempts,
              [currentAnimal.id]: (prevProgress.attempts[currentAnimal.id] ?? 0) + 1,
            },
            successes: {
              ...prevProgress.successes,
              [currentAnimal.id]: (prevProgress.successes[currentAnimal.id] ?? 0) + 1,
            },
            grandFinaleSeen: prevProgress.grandFinaleSeen,
          };

          const justCompletedBoth = !wasBothCleared && isBothCharactersPerfectCleared(nextProgress);
          progressRef.current = nextProgress;
          saveProgress(nextProgress);
          setProgress(nextProgress);

          // Automatically unveil the Grand Finale Group Photo once BOTH characters clear all 8 zones
          if (justCompletedBoth || (isBothCharactersPerfectCleared(nextProgress) && !nextProgress.grandFinaleSeen)) {
            finaleTimerRef.current = window.setTimeout(() => {
              finaleTimerRef.current = null;
              soundEngine.playEncyclopediaCelebration();
              setProgress((latest) => {
                if (latest.grandFinaleSeen) return latest;
                const seenNext: ZooProgress = { ...latest, grandFinaleSeen: true };
                progressRef.current = seenNext;
                saveProgress(seenNext);
                return seenNext;
              });
              setGrandFinaleOpen(true);
            }, 2900);
          }
          return;
        }

        if (stepResult.isCorrect) {
          soundEngine.playMoodUpCue(stepResult.nextMood);
          setMoodFeedback({
            kind: 'up',
            delta: 1,
            message: `太棒了！「${action.name}」顺序正确，小动物好开心，情绪增加一格！`,
            nonce: Date.now(),
          });
        } else {
          soundEngine.playFailureCue();
          setBriefSadReaction(true);
          sadTimerRef.current = window.setTimeout(() => {
            sadTimerRef.current = null;
            setBriefSadReaction(false);
          }, 1300);

          setMoodFeedback({
            kind: 'down',
            delta: stepResult.previousMood > 0 ? -1 : 0,
            message:
              stepResult.previousMood > 0
                ? '哎呀，顺序不太对，小动物有点难过，情绪减少了一格，再试试吧！'
                : '哎呀，顺序不太对，小动物还不适应哦，换个动作试试吧！',
            nonce: Date.now(),
          });
        }

        feedbackTimerRef.current = window.setTimeout(() => {
          feedbackTimerRef.current = null;
          setMoodFeedback(null);
        }, 2600);
      }, action.durationMs);
    },
    [activeAction, clearPendingTimers, currentAnimal, judgmentStatus, settings.selectedCharacter],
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
    if (briefSadReaction) {
      return { kind: 'animal_failure', animal: selectedAnimalId, startedAt: Date.now() };
    }
    return { kind: 'animal_idle', animal: selectedAnimalId };
  }, [screen, selectedAnimalId, activeAction, judgmentStatus, briefSadReaction]);

  return (
    <main
      className={`landscape-stage select-none ${isRotatedLandscape ? 'landscape-stage--rotated' : ''}`}
    >
      {/* Lazy-loaded 2.5D illustrated world — mounted only once a zone is entered */}
      {screen === 'play' && (
        <Suspense fallback={<div className="fixed inset-0 bg-sky-200" aria-hidden="true" />}>
          <ZooViewport
            mode={sceneMode}
            character={settings.selectedCharacter}
            resetSignal={resetSignal}
          />
        </Suspense>
      )}

      {/* Interactive Zoo Map Start Screen */}
      {screen === 'map' && (
        <StartScreen
          progress={progress}
          selectedCharacter={settings.selectedCharacter}
          bothCleared={bothCleared}
          compactLandscape={isCompactLandscape}
          muted={muted}
          onSelectCharacter={handleSelectCharacter}
          onSelectAnimal={handleSelectAnimal}
          onOpenEncyclopedia={handleOpenEncyclopedia}
          onOpenGrandFinale={handleOpenGrandFinale}
          onOpenSettings={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Animal Zone Gameplay HUD */}
      {screen === 'play' && (
        <Suspense fallback={null}>
          <GameplayHUD
            animal={currentAnimal}
            characterId={settings.selectedCharacter}
            resetSignal={resetSignal}
            mood={mood}
            maxMood={maxMood}
            moodFeedback={moodFeedback}
            activeAction={activeAction}
            judgmentStatus={judgmentStatus}
            bothCleared={bothCleared}
            compactLandscape={isCompactLandscape}
            muted={muted}
            onExecuteAction={handleExecuteAction}
            onRetry={handleRetry}
            onBackToSelect={handleBackToMap}
            onOpenEncyclopedia={handleOpenEncyclopedia}
            onOpenGrandFinale={handleOpenGrandFinale}
            onOpenSettings={() => {
              soundEngine.playClick();
              setSettingsOpen(true);
            }}
            onToggleMute={handleToggleMute}
          />
        </Suspense>
      )}

      {/* Lazy-loaded Encyclopedia Modal */}
      {encyclopediaOpen && (
        <Suspense fallback={null}>
          <EncyclopediaModal
            open={encyclopediaOpen}
            characterId={settings.selectedCharacter}
            progress={progress}
            bothCleared={bothCleared}
            onOpenGrandFinale={() => {
              setEncyclopediaOpen(false);
              handleOpenGrandFinale();
            }}
            onClose={() => {
              soundEngine.playClick();
              setEncyclopediaOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* Lazy-loaded Settings Modal */}
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            settings={settings}
            onUpdateSettings={(next) => {
              soundEngine.unlock();
              setSettings(next);
            }}
            onReplayIntro={handleReplayOpening}
            onResetProgress={() => {
              soundEngine.playClick();
              setGrandFinaleOpen(false);
              const fresh = clearProgress();
              progressRef.current = fresh;
              setProgress(fresh);
            }}
            onClose={() => {
              soundEngine.playClick();
              setSettingsOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* Lazy-loaded Dual-Character Grand Finale Reward Modal */}
      {grandFinaleOpen && (
        <Suspense fallback={null}>
          <GrandFinaleModal
            open={grandFinaleOpen}
            onBackToMap={() => {
              setGrandFinaleOpen(false);
              handleBackToMap();
            }}
            onClose={() => {
              soundEngine.playClick();
              setGrandFinaleOpen(false);
            }}
          />
        </Suspense>
      )}
    </main>
  );
}
