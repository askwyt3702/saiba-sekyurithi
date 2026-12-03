import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RELIC_DEFINITIONS } from '../../game/deckbattle/relics';
import { getCardStats } from '../../game/deckbattle/battle';
import { injectionIssue } from '../../game/deckbattle/injections';
import { getEvolutionBranches } from '../../game/deckbattle/cards';
import { getChapterLines, markStorySeen } from '../../game/deckbattle/story';
import type { RelicId, RunState } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import './EchoEncounter.css';

const LINES = getChapterLines('act2_echo');
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const GENESIS_LINES = getChapterLines('act3_genesis');

export function EchoEncounter({ run, onChoose, onContinue, onSelectCard }: {
  run: RunState; onChoose: (id: RelicId) => void; onContinue: () => void; onSelectCard?: (uid: string) => void;
}) {
  const mid = run.intermission;
  const accepted = mid?.step === 'accepted';
  const genesis = mid?.fromAct === 2;
  const cards = mid?.remaining && run.deck.filter((card) => mid.relicId === 'genesis_rebuild'
    ? !injectionIssue(card, 'defend')
    : card.level < 3 && getEvolutionBranches(card.defId, run.loadoutId).length > 0);
  const [ready, setReady] = useState(() => reduced() || accepted);
  const locked = useRef(false);
  const continueRef = useRef(onContinue);
  const appearPlayed = useRef(false);
  const introAudioDone = useRef(false);
  useEffect(() => { continueRef.current = onContinue; }, [onContinue]);
  useEffect(() => {
    if (accepted && !genesis) {
      const timer = window.setTimeout(() => continueRef.current(), reduced() ? 350 : 850);
      return () => window.clearTimeout(timer);
    }
    if (!ready) {
      const timer = window.setTimeout(() => setReady(true), 2150);
      return () => window.clearTimeout(timer);
    }
  }, [accepted, genesis, ready]);

  useEffect(() => {
    markStorySeen(genesis ? 'act3_genesis' : 'act2_echo');
  }, [genesis]);

  useEffect(() => {
    if (accepted) return;
    const timers: number[] = [];
    if (!appearPlayed.current) {
      timers.push(window.setTimeout(() => {
        appearPlayed.current = true;
        playSound(genesis ? 'genesisAppear' : 'aiAppear');
      }, 16));
    }
    if (!ready && !introAudioDone.current && !reduced()) {
      const lineCount = (genesis ? GENESIS_LINES : LINES).length;
      for (let i = 1; i < lineCount; i++) {
        timers.push(window.setTimeout(() => playSound('aiSpeak'), i * 370));
      }
      if (run.hp > (mid?.previousHp ?? run.hp)) {
        timers.push(window.setTimeout(() => playSound('healMedium'), 450));
      }
      timers.push(window.setTimeout(() => {
        introAudioDone.current = true;
      }, 2150));
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [accepted, genesis, mid?.previousHp, ready, run.hp]);

  return (
    <main className={`echo-scene${genesis ? ' echo-scene--genesis' : ''}${accepted ? ' echo-scene--accepted' : ''}${ready ? ' echo-scene--ready' : ''}`} aria-labelledby="echo-label">
      <button type="button" className="db-btn db-btn--ghost echo-skip" onClick={() => {
        playSound('uiCancel');
        if (accepted) onContinue();
        else setReady(true);
      }}
        hidden={ready && (!accepted || genesis)}>演出をスキップ</button>
      <div className="echo-core" aria-hidden="true"><span /><span /><strong /><i /><i /><i /></div>
      <h1 id="echo-label">{genesis ? 'GENESIS' : 'ECHO'} <small>// {genesis ? '原初の管理AI' : '記憶を失ったAI'}</small></h1>
      <div className="echo-dialogue">
        {(genesis ? GENESIS_LINES : LINES).map((line, index) => <p key={line} style={{ '--echo-line-delay': `${index * 370}ms` } as CSSProperties}>「{line}」</p>)}
      </div>
      <div className="echo-recovery">
        <strong>SYSTEM RESTORED</strong><span>HP FULL RECOVERY</span>
        <div className="echo-hp" aria-label={`HP ${run.hp} / ${run.maxHp}`}>
          <i style={{ '--echo-before': `${Math.min(100, (mid?.previousHp ?? run.hp) / run.maxHp * 100)}%` } as CSSProperties} />
          <b>{run.hp} / {run.maxHp}</b>
        </div>
      </div>
      {accepted && mid.relicId ? (
        <>
          <p className="echo-accepted" role="status"><GameIcon name="check" /> 権限獲得 · {RELIC_DEFINITIONS[mid.relicId].name}</p>
          {Boolean(cards && cards.length) && <div className="genesis-cards" aria-label={`残り${mid.remaining}枚選択可能`}>
            {cards && cards.map((card) => <button type="button" className="db-btn" key={card.uid} onClick={() => {
              playSound(mid.relicId === 'genesis_rebuild' ? 'codeInject' : 'levelUp');
              onSelectCard?.(card.uid);
            }}>
              {getCardStats(card).name} ({card.uid}) · Lv.{card.level}
            </button>)}
          </div>}
          {genesis && <button type="button" className="db-btn" onClick={() => { playSound('click'); onContinue(); }}>
            {run.pendingEvolutions.length ? '分岐進化を選ぶ' : '零域中枢へ進む'}
          </button>}
        </>
      ) : ready && (
        <div className="echo-options" aria-label={`${genesis ? 'GENESIS' : 'ECHO'}の権限をひとつ選ぶ`}>
          {mid?.choices?.map((id) => {
            const def = RELIC_DEFINITIONS[id];
            return <button type="button" key={id} className="db-btn echo-option" onClick={() => {
              if (locked.current) return;
              locked.current = true;
              onChoose(id);
            }}><strong><GameIcon name={def.icon} /> {def.name}</strong><span>{def.description}</span></button>;
          })}
        </div>
      )}
    </main>
  );
}
