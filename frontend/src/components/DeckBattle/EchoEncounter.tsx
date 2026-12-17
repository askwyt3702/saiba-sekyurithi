import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { RELIC_DEFINITIONS } from '../../game/deckbattle/relics';
import { genesisCardCandidates, genesisCardMode, genesisCardPreview } from '../../game/deckbattle/upgradePicker';
import { getChapterLines, markStorySeen } from '../../game/deckbattle/story';
import type { RelicId, RunState } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import { RelicIcon } from './RelicIcon';
import { CardUpgradePicker } from './CardUpgradePicker';
import { TypewriterLine } from './TypewriterText';
import { useTypewriter } from './useTypewriter';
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
  // 強化するカードを選ぶ一覧(GENESIS の再構築権限・進化の特異点)。目のボタンで隠している間は後ろの画面を操作できる
  const pickMode = accepted && genesis ? genesisCardMode(run) : null;
  const pickCards = pickMode ? genesisCardCandidates(run) : [];
  const picking = pickCards.length > 0;
  const [listHidden, setListHidden] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  const covered = picking && !listHidden;
  const [ready, setReady] = useState(() => reduced() || accepted);
  const quotedLines = useMemo(
    () => (genesis ? GENESIS_LINES : LINES).map((line) => `「${line}」`),
    [genesis],
  );
  const typing = useTypewriter(quotedLines, {
    startDelayMs: 220,
    charMs: 24,
    linePauseMs: 180,
    skip: accepted,
    resetKey: genesis ? 'genesis' : 'echo',
  });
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

  // 一覧を重ねている間は、後ろのボタンにキーボードで移れないようにし、場面のスクロールも先頭に戻す
  useLayoutEffect(() => {
    if (stage.current) stage.current.inert = covered;
    if (covered && scene.current) scene.current.scrollTop = 0;
  }, [covered]);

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

  const continueLabel = run.pendingEvolutions.length ? '分岐進化を選ぶ' : '零域中枢へ進む';
  return (
    <main ref={scene} className={`echo-scene${covered ? ' echo-scene--picking' : ''}${genesis ? ' echo-scene--genesis' : ''}${accepted ? ' echo-scene--accepted' : ''}${ready ? ' echo-scene--ready' : ''}`} aria-labelledby="echo-label">
      <button type="button" className="db-btn db-btn--ghost echo-skip" onClick={() => {
        playSound('uiCancel');
        if (accepted) onContinue();
        else {
          setReady(true);
          typing.revealAll();
        }
      }}
        hidden={ready && typing.done && (!accepted || genesis)}>演出をスキップ</button>
      <div ref={stage} className="echo-stage">
        <div className="echo-core" aria-hidden="true"><span /><span /><strong /><i /><i /><i /></div>
        <h1 id="echo-label">{genesis ? 'GENESIS' : 'ECHO'} <small>// {genesis ? '原初の管理AI' : '記憶を失ったAI'}</small></h1>
        <div
          className={`echo-dialogue${!typing.done ? ' tw-clickable' : ''}`}
          onClick={() => {
            if (!typing.done) typing.revealAll();
          }}
        >
          {quotedLines.map((line, index) => (
            <TypewriterLine
              key={line}
              text={line}
              shownCount={typing.counts[index] ?? 0}
              active={typing.activeLine === index}
            />
          ))}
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
            {picking && <p className="echo-picking-note">残り{mid.remaining}枚 · 左の目のボタンでカード一覧に戻れます</p>}
            {genesis && <button type="button" className="db-btn" onClick={() => { playSound('click'); onContinue(); }}>
              {continueLabel}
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
              }}><strong><RelicIcon id={id} /> {def.name}</strong><span>{def.description}</span></button>;
            })}
          </div>
        )}
      </div>
      {picking && mid?.relicId && <CardUpgradePicker
        title={<><GameIcon name="check" /> 権限獲得 · {RELIC_DEFINITIONS[mid.relicId].name}</>}
        description={pickMode === 'evolve' ? 'Lv.3 にして分岐進化させるカードを選んでください。' : '防衛拡張(使用時FW+3)を付与するカードを選んでください。'}
        badge={`残り ${mid.remaining} 枚`}
        cards={pickCards}
        getPreview={(uid) => genesisCardPreview(run, uid)}
        confirmLabel={(preview) => preview.mode === 'evolve' ? 'Lv.3 に強化する' : '防衛拡張を付与する'}
        confirmSound={pickMode === 'inject' ? 'codeInject' : 'levelUp'}
        onConfirm={(uid) => onSelectCard?.(uid)}
        headerAction={{ label: continueLabel, sub: '残りを使わずに進む', title: '残りの選択は使わずに進みます', onClick: onContinue }}
        hidden={listHidden} onToggleHidden={() => setListHidden((value) => !value)} />}
    </main>
  );
}
