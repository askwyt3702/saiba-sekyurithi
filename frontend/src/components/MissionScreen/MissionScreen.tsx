// タイトル画面。オープニングの最後と同じ黒い画面にロゴを出し、ロゴの下だけを切り替える。
//   作戦開始の前(atGate):オープニングの最後の画面と同じ見た目(スキップしたときに出す)
//   作戦開始の後:ロゴの下に作戦メニュー(続きから・新規作戦・チュートリアル)を出す
// ロゴと作戦開始ボタンの見た目は、オープニングと完全にそろえるため StoryIntro.css のクラスをそのまま使う。
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { readEndingPreferences, saveEndingPreferences } from '../../game/deckbattle/ending';
import { bgm, isBgmEnabled, setBgmEnabled } from '../../game/sound/bgm';
import { isSoundEnabled, playSound, setSoundEnabled } from '../../game/sound/soundEffects';
import { isLiteModeEnabled, setLiteModeEnabled } from '../../game/performanceMode';
import { DeckHubModal } from '../DeckBattle/DeckHubModal';
import { GameDialog } from '../DeckBattle/GameDialog';
import { HowToPlayModal } from '../DeckBattle/HowToPlayModal';
import { RunHistory } from '../DeckBattle/OperationReport';
import { usePlayerSync } from '../DeckBattle/usePlayerSync';
import { GameIcon } from '../GameIcon/GameIcon';
import { FullscreenToggleButton } from '../MobileLandscapeGuard/MobileLandscapeGuard';
import { INTRO_STORY } from '../../game/story/introStoryData';
import { PlayerPanel } from './PlayerPanel';
import '../StoryIntro/StoryIntro.css';
import './MissionScreen.css';

const LOGO_SRC = `${import.meta.env.BASE_URL}${INTRO_STORY.finale.titleImage ?? 'assets/story/intro/deck_breach_logo.png'}`;

/** ドット絵の ▶(オープニングの作戦開始ボタンと同じ形) */
function PixelArrow({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 6 7" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="currentColor" d="M0 0h2v7H0zM2 1h2v5H2zM4 2h1v3H4zM5 3h1v1H5z" />
    </svg>
  );
}

interface MissionScreenProps {
  onSelectMission: (id: number) => void;
  onContinue?: () => void;
  onTutorial: () => void;
  onStory: () => void;
  onArchive: () => void;
  onOpenAct4Dev?: () => void;
  /** true なら作戦開始ボタンの画面(オープニングをスキップした直後) */
  atGate?: boolean;
  /** 作戦開始ボタンを押した */
  onGateStart?: () => void;
}

export function MissionScreen({
  onSelectMission,
  onContinue,
  onTutorial,
  onStory,
  onArchive,
  onOpenAct4Dev,
  atGate = false,
  onGateStart,
}: MissionScreenProps) {
  const [selected, setSelected] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    bgm.preloadBeast(import.meta.env.BASE_URL);
    bgm.setScene('title');
    return () => bgm.stop();
  }, []);
  const [hubOpen, setHubOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [endingPrefs, setEndingPrefs] = useState(readEndingPreferences);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [seOn, setSeOn] = useState(() => isSoundEnabled());
  const [bgmOn, setBgmOn] = useState(() => isBgmEnabled());
  const [liteOn, setLiteOn] = useState(() => isLiteModeEnabled());
  usePlayerSync();

  const toggleSe = () => {
    const next = !seOn;
    setSeOn(next);
    setSoundEnabled(next);
    if (next) playSound('scan');
  };

  const toggleBgm = () => {
    const next = !bgmOn;
    playSound('click');
    setBgmOn(next);
    setBgmEnabled(next);
  };

  const toggleLite = () => {
    const next = !liteOn;
    playSound('click');
    setLiteOn(next);
    setLiteModeEnabled(next);
  };

  const menuItems = [
    ...(onContinue ? [{
      id: 'continue',
      label: '続きから',
      desc: '中断した作戦をロードして、途中から再開します',
      run: () => { playSound('breach'); onContinue(); },
    }] : []),
    {
      id: 'new',
      label: '新規作戦',
      desc: 'オペレーターとセキュリティレベルを選んで出撃します',
      run: () => { playSound('breach'); onSelectMission(6); },
    },
    {
      id: 'tutorial',
      label: 'チュートリアル',
      desc: '基本の流れを、実際の戦闘で確かめます',
      run: () => { playSound('click'); onTutorial(); },
    },
  ];
  const current = menuItems[Math.min(selected, menuItems.length - 1)];

  const select = (index: number, focus = false) => {
    const next = (index + menuItems.length) % menuItems.length;
    if (next !== selected) playSound('uiTab');
    setSelected(next);
    if (focus) itemRefs.current[next]?.focus();
  };

  // ↑↓ で選択を動かす(Enter・Space はボタンそのものが受け取る)
  const onMenuKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      select(selected + (event.key === 'ArrowDown' ? 1 : -1), true);
    }
  };

  return (
    <main className={`ms-root ${atGate ? 'is-gate' : 'is-menu'}`} id="missionScreen" aria-label="タイトル">
      <div className="ms-backdrop" aria-hidden="true" />

      {!atGate && (
        <div className="ms-tools">
          <PlayerPanel />
          <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={() => { playSound('modalOpen'); setHowToPlayOpen(true); }}>
            <GameIcon name="help" /> 遊び方
          </button>
          <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={() => { playSound('modalOpen'); setHubOpen(true); }}>
            <GameIcon name="layers" /> 図鑑・カード基地
          </button>
          <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={() => { playSound('click'); setSettingsOpen(true); }}>
            <GameIcon name="settings" /> 設定
          </button>
          <FullscreenToggleButton />
        </div>
      )}

      <div className="ms-stage">
        {atGate && (
          <div className="ms-system" aria-hidden="true">
            {INTRO_STORY.finale.system.map((line, i) => (
              <div key={line} className={i === INTRO_STORY.finale.system.length - 1 ? 'is-final' : undefined}>{'> '}{line}</div>
            ))}
          </div>
        )}

        <div className="ms-hero">
          <h1 className="ms-logo">
            <img
              className="si-finale__logo"
              src={LOGO_SRC}
              alt="DECK BREACH"
              draggable={false}
            />
          </h1>

          {atGate ? (
            <div className="ms-gate">
              <button type="button" className="si-finale__start-btn" autoFocus onClick={() => { playSound('breach'); onGateStart?.(); }}>
                <PixelArrow className="si-finale__start-arrow" />
                <span className="si-finale__start-label">作戦開始</span>
              </button>
            </div>
          ) : (
            <nav className="ms-menu" aria-label="作戦メニュー" onKeyDown={onMenuKeyDown}>
              <ul className="ms-menu__list">
                {menuItems.map((item, i) => (
                  <li key={item.id} style={{ '--i': i } as CSSProperties}>
                    <button
                      ref={(el) => { itemRefs.current[i] = el; }}
                      type="button"
                      className={`ms-menu__item${item === current ? ' is-selected' : ''}`}
                      autoFocus={i === 0}
                      onPointerEnter={() => select(i)}
                      onFocus={() => select(i)}
                      onClick={item.run}
                    >
                      <PixelArrow className="ms-menu__arrow" />
                      <span className="ms-menu__label">{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="ms-menu__desc" aria-live="polite">
                {'> '}{current.desc}<span className="ms-menu__cursor" aria-hidden="true" />
              </p>
            </nav>
          )}
        </div>

        {!atGate && (
          <nav className="ms-sub" aria-label="その他のメニュー">
            <button type="button" className="ms-sub__item" onClick={() => { playSound('click'); onStory(); }}>
              <GameIcon name="book" /> ストーリー
            </button>
            <button type="button" className="ms-sub__item" onClick={() => { playSound('modalOpen'); setHistoryOpen(true); }}>
              <GameIcon name="stats" /> 作戦記録
            </button>
            <button type="button" className="ms-sub__item" onClick={() => { playSound('click'); onArchive(); }}>
              <GameIcon name="book" /> 機密アーカイブ
            </button>
            {onOpenAct4Dev && (
              <button type="button" className="ms-sub__item ms-sub__item--dev" onClick={() => { playSound('click'); onOpenAct4Dev(); }}>
                <GameIcon name="boss" /> 開発用 ACT 04
              </button>
            )}
          </nav>
        )}
      </div>

      {hubOpen && <DeckHubModal onClose={() => setHubOpen(false)} />}
      {howToPlayOpen && <HowToPlayModal onClose={() => setHowToPlayOpen(false)} />}
      {historyOpen && <RunHistory onClose={() => setHistoryOpen(false)} />}
      {settingsOpen && (
        <GameDialog label="設定" onClose={() => { playSound('uiCancel'); setSettingsOpen(false); }}>
          <header className="db-ux-head">
            <h2><GameIcon name="settings" /> 設定</h2>
            <button type="button" className="db-btn db-btn--ghost" onClick={() => { playSound('uiCancel'); setSettingsOpen(false); }}>閉じる</button>
          </header>
          <div className="ms-settings-list">
            <div className="ms-settings-row">
              <div>
                <strong>効果音 (SE)</strong>
                <p>操作や戦闘の効果音を切り替えます</p>
              </div>
              <button type="button" className={`ms-hub-btn ${seOn ? '' : 'ms-hub-btn--ghost'}`} onClick={toggleSe}>
                {seOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="ms-settings-row">
              <div>
                <strong>BGM</strong>
                <p>プレイ中に流れる音楽を切り替えます</p>
              </div>
              <button type="button" className={`ms-hub-btn ${bgmOn ? '' : 'ms-hub-btn--ghost'}`} onClick={toggleBgm}>
                {bgmOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="ms-settings-row">
              <div>
                <strong>軽量モード（演出控えめ）</strong>
                <p>待機アニメーションや発光演出を抑えて動作を軽くします</p>
              </div>
              <button type="button" className={`ms-hub-btn ${liteOn ? '' : 'ms-hub-btn--ghost'}`} onClick={toggleLite}>
                {liteOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <fieldset className="ms-ending-settings">
              <legend>エンディングの操作</legend>
              <label><input type="checkbox" checked={endingPrefs.instantErase} onChange={(event) => {
                const next = { ...endingPrefs, instantErase: event.target.checked };
                setEndingPrefs(next);
                saveEndingPreferences(next);
              }} /> 完全消去を1回押すだけで実行</label>
              <label><input type="checkbox" checked={endingPrefs.skipRepeat} onChange={(event) => {
                const next = { ...endingPrefs, skipRepeat: event.target.checked };
                setEndingPrefs(next);
                saveEndingPreferences(next);
              }} /> 攻略済み難易度ではコア破壊を省略</label>
            </fieldset>
            {/* 効果音の出典(public/sounds)。BGMはコードで生成しているので素材なし。
                OtoLogic は CC BY 4.0 でクレジット表記が利用条件。ほかの3つは表記任意だが出典として載せる */}
            <section className="ms-credits" aria-label="効果音のクレジット">
              <h3>クレジット · 効果音</h3>
              <ul>
                <li>
                  <a href="https://otologic.jp/" target="_blank" rel="noopener noreferrer">OtoLogic</a>
                  {' '}(<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>)
                </li>
                <li><a href="https://soundeffect-lab.info/" target="_blank" rel="noopener noreferrer">効果音ラボ</a></li>
                <li><a href="https://sounddictionary.info/" target="_blank" rel="noopener noreferrer">効果音辞典</a></li>
                <li><a href="https://www.springin.org/sound-stock/" target="_blank" rel="noopener noreferrer">Springin' Sound Stock</a></li>
              </ul>
              <p>BGM はゲーム内で生成しています。</p>
            </section>
          </div>
        </GameDialog>
      )}
    </main>
  );
}
