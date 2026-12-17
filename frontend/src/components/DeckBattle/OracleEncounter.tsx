import { useEffect, useRef, useState } from 'react';
import oracleCoreImg from '../../assets/oracle-core.webp';
import type { GameIconName } from '../../game/deckbattle/icons';
import { START_BONUS_DEFINITIONS } from '../../game/deckbattle/run';
import { getChapterLines, markStorySeen } from '../../game/deckbattle/story';
import { playSound } from '../../game/sound/soundEffects';
import type { StartBonusId } from '../../game/deckbattle/types';
import { GameIcon } from '../GameIcon/GameIcon';
import { TypewriterLine } from './TypewriterText';
import { useTypewriter } from './useTypewriter';
import './OracleEncounter.css';

const ORACLE_LINES = getChapterLines('act1_oracle');
const ORACLE_QUOTED_LINES = ORACLE_LINES.map((line) => `「${line}」`);

const BONUS_ICONS: Record<StartBonusId, GameIconName> = {
  relic: 'scanner',
  tools: 'tools',
  max_hp: 'hp',
  coins: 'coin',
  rare_card: 'evolve',
};
const ACCEPTANCE_MS = 1200;
const REDUCED_ACCEPTANCE_MS = 600;

interface OracleEncounterProps {
  choices: StartBonusId[];
  onComplete: (id: StartBonusId) => void;
}

export function OracleEncounter({ choices, onComplete }: OracleEncounterProps) {
  const [selection, setSelection] = useState<{ id: StartBonusId; deadline: number } | null>(null);
  const [skipIntro, setSkipIntro] = useState(false);
  const typing = useTypewriter(ORACLE_QUOTED_LINES, {
    startDelayMs: 360,
    charMs: 26,
    linePauseMs: 220,
    skip: skipIntro || selection !== null,
  });
  const chosen = useRef<StartBonusId | null>(null);
  const sent = useRef(false);
  const skipButton = useRef<HTMLButtonElement>(null);
  const firstChoice = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    markStorySeen('act1_oracle');
    const timer = window.setTimeout(() => playSound('aiAppear'), 16);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (selection) skipButton.current?.focus({ preventScroll: true });
  }, [selection]);

  useEffect(() => {
    if (!selection) return;
    const timer = window.setTimeout(() => {
      if (sent.current) return;
      sent.current = true;
      onComplete(selection.id);
    }, Math.max(0, selection.deadline - performance.now()));
    return () => window.clearTimeout(timer);
  }, [selection, onComplete]);

  const choose = (id: StartBonusId) => {
    if (chosen.current || !choices.includes(id)) return;
    chosen.current = id;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setSelection({ id, deadline: performance.now() + (reduced ? REDUCED_ACCEPTANCE_MS : ACCEPTANCE_MS) });
    playSound(id === 'max_hp' ? 'healMedium' : 'extract');
  };

  const skip = () => {
    playSound('uiCancel');
    if (chosen.current) {
      if (sent.current) return;
      sent.current = true;
      onComplete(chosen.current);
    } else {
      setSkipIntro(true);
      typing.revealAll();
      firstChoice.current?.focus({ preventScroll: true });
    }
  };

  return (
    <main
      className={`oracle-scene${skipIntro ? ' oracle-scene--skip-intro' : ''}${selection ? ' oracle-scene--accepted' : ''}`}
      aria-labelledby="oracle-title"
    >
      <div className="oracle-ambient" aria-hidden="true" />

      <button
        ref={skipButton}
        type="button"
        className="oracle-skip"
        hidden={skipIntro && !selection}
        onClick={skip}
      >
        {selection ? '祝福演出をスキップ' : '登場演出をスキップ'}
      </button>

      <div className="oracle-content">
        <div className="oracle-stage" aria-hidden="true">
          <div className="oracle-beam" />
          <div className="oracle-platform" />
          <div className="oracle-apparition">
            <div className="oracle-hologram">
              <span className="oracle-aura" />
              <span className="oracle-ring oracle-ring--outer" />
              <span className="oracle-ring oracle-ring--inner" />
              <img
                src={oracleCoreImg}
                alt=""
                className="oracle-core-art"
                draggable={false}
              />
            </div>
          </div>
        </div>

        <header className="oracle-dialogue">
          <div className="oracle-dialogue__meta" aria-hidden="true">
            <span className="oracle-dialogue__tag">{'// QUANTUM OBSERVATION LINK'}</span>
            <span className="oracle-dialogue__status">
              <i className="oracle-dialogue__dot" />
              {selection ? 'PROTOCOL LOCKED' : 'SYNC ONLINE'}
            </span>
          </div>
          <h1 id="oracle-title"><span>観測支援AI</span> ORACLE</h1>
          <div className="oracle-dialogue__rule" aria-hidden="true" />
          <div
            className={`oracle-lines${!typing.done ? ' tw-clickable' : ''}`}
            onClick={() => {
              if (!typing.done) typing.revealAll();
            }}
          >
            {ORACLE_QUOTED_LINES.map((line, idx) => (
              <TypewriterLine
                key={line}
                text={line}
                shownCount={typing.counts[idx] ?? 0}
                active={typing.activeLine === idx}
                className="oracle-line"
              />
            ))}
          </div>
          {selection && <p className="oracle-accepted" role="status">✦ PROTOCOL ACCEPTED ✦</p>}
        </header>

        <div className="oracle-choices" role="group" aria-label="出発前の強化をひとつ選ぶ">
          {choices.map((id, index) => {
            const bonus = START_BONUS_DEFINITIONS[id];
            const isSelected = selection?.id === id;
            return (
              <button
                ref={index === 0 ? firstChoice : undefined}
                key={id}
                type="button"
                className={`oracle-choice${isSelected ? ' oracle-choice--selected' : ''}`}
                disabled={selection !== null}
                onClick={() => choose(id)}
              >
                <span className="oracle-orb" aria-hidden="true">
                  <span className="oracle-orb__halo" />
                  <span className="oracle-orb__ring oracle-orb__ring--outer" />
                  <span className="oracle-orb__ring oracle-orb__ring--inner" />
                  <span className="oracle-orb__core">
                    <GameIcon name={BONUS_ICONS[id]} />
                  </span>
                </span>
                <span className="oracle-choice__body">
                  <strong>{bonus.name}</strong>
                  <span className="oracle-choice__laser" aria-hidden="true" />
                  <span className="oracle-choice__desc">{bonus.description}</span>
                </span>
                <span className="oracle-choice__tag">
                  {isSelected ? (
                    <>
                      <span className="oracle-choice__check" aria-label="選択済み">
                        <GameIcon name="check" />
                      </span>
                      ACCEPTED
                    </>
                  ) : (
                    `0${index + 1} // SELECT`
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
