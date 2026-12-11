import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getCardDefinition, getCardStats } from '../../game/deckbattle/battle';
import { bossDisplayName } from '../../game/deckbattle/enemies';
import { INJECTIONS, type InjectionId } from '../../game/deckbattle/injections';
import { isCurse } from '../../game/deckbattle/curses';
import { emptyReport, quizSummary, readRunHistory, routeEntry, type ArchivedRun } from '../../game/deckbattle/operationReport';
import { RELIC_DEFINITIONS } from '../../game/deckbattle/relics';
import { LOADOUT_DEFINITIONS } from '../../game/deckbattle/roguelike';
import type { RunState } from '../../game/deckbattle/types';
import { CACHE_RELICS } from '../../game/deckbattle/cacheRelics';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import { RelicIcon } from './RelicIcon';
import type { GameIconName } from '../../game/deckbattle/icons';
import { ReviewCard } from './ReviewCard';
import { ReviewModal } from './ReviewModal';
import './Expansion.css';

const TABS = ['概要', '戦闘統計', '最終デッキ', 'レリック', '攻略ルート', '学習成果'];
const SORTS = ['コスト', 'レベル', 'レアリティ', '使用回数', 'カード種類'];
const ROUTE_NAMES: Record<string, string> = { start: '起動ボーナス', battle: '戦闘', elite: '強敵', event: 'クイズ',
  mystery: 'ハプニング', rest: '休憩', shop: '闇市', cache: '宝箱', boss: 'ボス', echo: 'ECHO', genesis: 'GENESIS 全回復' };
const ROUTE_ICONS: Record<string, GameIconName> = { start: 'key', battle: 'battle', elite: 'elite', event: 'quiz',
  mystery: 'mystery', rest: 'rest', shop: 'shop', cache: 'cache', boss: 'boss', echo: 'heal', genesis: 'heal' };
const OUTCOMES = {
  won: { label: '勝利', icon: 'trophy' },
  lost: { label: '敗北', icon: 'cross' },
  retired: { label: 'リタイア', icon: 'cancel' },
} as const;
const outcome = (run: RunState) => run.status === 'won' ? 'won' : run.resultReason === 'retired' ? 'retired' : 'lost';
const duration = (run: RunState, endedAt?: number) => typeof run.report?.startedAt === 'number' && typeof endedAt === 'number'
  ? Math.max(0, Math.floor((endedAt - run.report.startedAt) / 1000)) : undefined;
const formatTime = (seconds?: number) => seconds === undefined ? '未計測' : `${Math.floor(seconds / 60)}分${seconds % 60}秒`;
const reached = (run: RunState) => (run.act ?? 1) * 100 + routeEntry(run).floor;
const bossName = (run: RunState) => bossDisplayName(run.map.nodes[run.map.bossId]?.enemyIds?.[0] ?? '');
const lossName = (run: RunState) => run.report?.battles.at(-1)?.lostTo;

function clearLabel(run: RunState): string {
  if (run.forbiddenRoot?.outcome === 'won') return 'ACT 04 完全攻略';
  if (run.forbiddenRoot?.outcome === 'lost') return 'ACT 03 クリア · ACT 04 挑戦失敗';
  return run.act === 3 ? 'ACT 3 最終クリア' : `ACT ${run.act ?? 1} クリア`;
}

export function OperationReport({ run, endedAt, onRetry, onBack, onHistory }: {
  run: RunState; endedAt?: number; onRetry?: () => void; onBack: () => void; onHistory?: () => void;
}) {
  const [tab, setTab] = useState('概要');
  const [sort, setSort] = useState('コスト');
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!onRetry) return;
    const timer = window.setTimeout(() => playSound('reportOpen'), 16);
    return () => window.clearTimeout(timer);
  }, [onRetry]);
  const report = run.report ?? emptyReport();
  const forbiddenCombat = run.forbiddenRoot && report.battles.at(-1)?.metrics;
  const route = [...report.route, routeEntry(run)];
  const quizzes = quizSummary(report.quizzes);
  const cards: Record<string, { defId: string; plays: number; damage: number }> = {};
  for (const { metrics } of report.battles) {
    for (const [uid, card] of Object.entries(metrics.cards)) {
      const total = cards[uid] ??= { defId: card.defId, plays: 0, damage: 0 };
      total.plays += card.plays;
      total.damage += card.damage;
    }
  }
  const used = Object.values(cards);
  const zeroTotal = (key: 'curseDamage' | 'statusDamage' | 'statusesApplied' | 'statusesCleansed') =>
    report.zeroCoreMetrics ? report.battles.reduce((sum, entry) => sum + (entry.metrics[key] ?? 0), 0) : '未計測';
  const total = (key: 'damage' | 'received' | 'fw' | 'blocked' | 'healed' | 'energy' | 'tools') =>
    report.battles.reduce((sum, entry) => sum + entry.metrics[key], 0);
  const countPlays = (kind?: string) => used.reduce((sum, card) =>
    sum + (!kind || getCardDefinition(card.defId).kind === kind ? card.plays : 0), 0);
  const favorite = (key: 'plays' | 'damage') => {
    const top = [...used].sort((a, b) => b[key] - a[key])[0];
    return top?.[key] ? `${getCardDefinition(top.defId).name} · ${top[key]}` : '—';
  };
  const result = OUTCOMES[outcome(run)];
  const floor = route[route.length - 1].floor;
  const bossId = run.map.nodes[run.map.bossId]?.enemyIds?.[0];
  const boss = bossId && bossDisplayName(bossId);
  const elapsed = duration(run, endedAt);
  const rate = (correct: number, count: number) => count ? `${Math.round(correct / count * 100)}%` : '未計測';
  return (
    <section className={`db-review-layout db-operation db-operation--${outcome(run)}`} aria-label="作戦結果報告">
      <header className="db-review-head">
        <h2 tabIndex={-1} ref={heading}>OPERATION REPORT // 作戦結果報告</h2>
        <p className={`db-review-result db-review-result--${outcome(run)}`}>
          <GameIcon name={result.icon} /> {run.status === 'won' ? clearLabel(run) : result.label}
          <span>ACT {run.act ?? 1} / FLOOR {floor}</span>
        </p>
        <nav aria-label="報告書の項目">{TABS.map((name) =>
          <button className="db-btn" type="button" key={name} aria-pressed={tab === name} onClick={() => {
            playSound('uiTab');
            setTab(name);
            body.current?.scrollTo(0, 0);
          }}>{name}</button>)}</nav>
      </header>
      <div ref={body} className="db-review-body db-review-report-body">
        {tab === '概要' && <>
          <dl className="db-review-metrics db-review-metrics--overview">
            <div><dt>オペレーター</dt><dd>{LOADOUT_DEFINITIONS[run.loadoutId ?? 'balanced'].name}</dd></div>
            <div><dt>難易度</dt><dd>Lv.{run.securityLevel ?? 0}</dd></div>
            <div><dt>プレイ時間</dt><dd>{formatTime(elapsed)}</dd></div>
            <div><dt>最終HP</dt><dd>{run.hp} / {run.maxHp}</dd></div>
            <div><dt>ランのシード</dt><dd>{report.seed ?? run.mapSeed ?? '—'}</dd></div>
            <div><dt>{run.status === 'won' ? '撃破したボス' : '敗北した敵'}</dt>
              <dd>{(run.status === 'won' ? bossName(run) : lossName(run)) || '記録なし'}</dd></div>
          </dl>
          {['battle', 'elite', 'boss'].map((kind) => {
            const defeated = report.battles.filter((entry) => entry.kind === kind).flatMap((entry) => entry.defeated);
            return <p key={kind}>討伐 · {ROUTE_NAMES[kind]} · {defeated.length}体 {defeated.join('、') || '—'}</p>;
          })}
          {boss && <p>到達 ACT のボス · {boss}</p>}
          {run.relics.filter((id) => id.startsWith('genesis_')).map((id) => <p key={id}>GENESIS · {RELIC_DEFINITIONS[id].name}</p>)}
        </>}
        {tab === '戦闘統計' && <>
          {report.zeroCorePartial && <p>呪いと特殊状態異常は、アップデート後に再開した時点から計測しています。</p>}
          <h3>主要統計</h3>
          <dl className="db-review-metrics db-review-metrics--primary">
            {([
              ['総与ダメージ', total('damage')], ['総被ダメージ', total('received')],
              ['使用カード総数', countPlays()], ['総戦闘ターン', report.battles.reduce((sum, entry) => sum + entry.turns, 0)],
            ] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{run.report ? value : '未計測'}</dd></div>)}
          </dl>
          <h3>防御・回復・リソース</h3>
          <dl className="db-review-metrics db-review-metrics--overview">{([
            ['総FW獲得', total('fw')],
            ['FWで防いだダメージ', total('blocked')], ['総回復', total('healed') + (report.fieldHealed ?? 0)],
            ['攻撃', countPlays('attack')], ['防御', countPlays('defense')],
            ['その他', countPlays() - countPlays('attack') - countPlays('defense')], ['消費帯域', total('energy')],
            ['獲得コイン', report.coinsIn], ['使用コイン', report.coinsOut], ['使用ツール', total('tools')],
            ['最多使用カード', favorite('plays')], ['最大与ダメージカード', favorite('damage')],
            ['1ターンの最大与ダメージ', Math.max(0, ...report.battles.map((entry) => entry.metrics.peak))],
          ] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{run.report ? value : '未計測'}</dd></div>)}</dl>
          <h3>呪い・特殊状態異常</h3>
          <dl className="db-review-metrics db-review-metrics--overview">{([
            ['呪い獲得', run.cursesGained ?? (report.zeroCoreMetrics ? 0 : '未計測')],
            ['呪い除去', run.cursesRemoved ?? (report.zeroCoreMetrics ? 0 : '未計測')],
            ['呪いによる被害', zeroTotal('curseDamage')], ['状態異常による被害', zeroTotal('statusDamage')],
            ['状態異常の付与', zeroTotal('statusesApplied')], ['状態異常の浄化', zeroTotal('statusesCleansed')],
          ] as const).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          </dl>
        </>}
        {tab === '最終デッキ' && <>
          <label>並べ替え <select value={sort} onChange={(event) => { playSound('uiTab'); setSort(event.target.value); }}>
            {SORTS.map((name) => <option key={name}>{name}</option>)}
          </select></label>
          <div className="db-operation__cards">
            {[...run.deck].sort((a, b) => {
              if (sort === 'レベル') return b.level - a.level;
              if (sort === '使用回数') return (cards[b.uid]?.plays ?? 0) - (cards[a.uid]?.plays ?? 0);
              const da = getCardDefinition(a.defId);
              const db = getCardDefinition(b.defId);
              if (sort === 'カード種類') return da.kind.localeCompare(db.kind);
              if (sort === 'レアリティ') return ['rare', 'uncommon', 'common'].indexOf(da.rarity) -
                ['rare', 'uncommon', 'common'].indexOf(db.rarity);
              return getCardStats(a).cost - getCardStats(b).cost;
            }).map((card) => <details key={card.uid}><summary onClick={() => playSound('uiTab')}><ReviewCard card={card}
              plays={isCurse(card.defId) ? undefined : run.report ? cards[card.uid]?.plays ?? 0 : '未計測'} /></summary>
              <ReviewCard card={card} artwork /></details>)}
          </div>
        </>}
        {tab === 'レリック' && <>
          <p>改造カード {run.deck.filter((card) => card.injection).length}枚</p>
          <ul>{(Object.keys(INJECTIONS) as InjectionId[]).map((id) => {
            const count = report.battles.reduce((sum, entry) => sum + (entry.metrics.injections?.[id] ?? 0), 0);
            return count > 0 && <li key={id}>{INJECTIONS[id][0]} · {count}回発動</li>;
          })}</ul>
          <div className="db-operation__cards">{run.relics.map((id) => {
            const relic = RELIC_DEFINITIONS[id];
            const counts = report.battles.flatMap((entry) => entry.relics?.[id] === undefined ? [] : [entry.relics[id]]);
            const rarity = CACHE_RELICS[id as keyof typeof CACHE_RELICS]?.[2];
            const label = id.startsWith('echo_') || id.startsWith('genesis_') ? 'ACT移行権限'
              : rarity === 'common' ? '通常' : rarity === 'uncommon' ? '上級' : rarity === 'rare' ? '希少' : '記録なし';
            return relic && <details key={id} className="db-review-relic"><summary onClick={() => playSound('uiTab')}>
              <RelicIcon id={id} /> <strong>{relic.name}</strong> · <span className="db-review-muted">{label}</span>
            </summary><p>{relic.description}</p>
              <p>発動回数 · {counts.length ? `${counts.reduce((sum, count) => sum + count, 0)}回` : '未計測'}</p>
              <p>個別の貢献量 · 未計測</p></details>;
          })}</div>
        </>}
        {tab === '攻略ルート' && <HealthRoute route={route} lost={outcome(run) === 'lost'} />}
        {tab === '学習成果' && <>
          <dl className="db-review-metrics db-review-metrics--primary">
            {[
              ['回答', quizzes.total], ['正解', quizzes.correct], ['不正解', quizzes.total - quizzes.correct],
              ['正答率', rate(quizzes.correct, quizzes.total)],
            ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{run.report ? value : '未計測'}</dd></div>)}
          </dl>
          {run.act === 3 && <p>ACT 3 · 正解 {report.quizzes.filter((quiz) => quiz.act === 3 && quiz.correct).length}
            /{report.quizzes.filter((quiz) => quiz.act === 3).length}問</p>}
          {!quizzes.total && <p className="db-review-empty">回答の記録がありません。</p>}
          {[...quizzes.byCategory].map(([name, entry]) =>
            <div className="db-review-quiz-bar" key={name}><label>{name} · {entry.correct}/{entry.total}問 · {rate(entry.correct, entry.total)}
              <progress value={entry.correct} max={entry.total} /></label></div>)}
          {report.quizzes.filter((quiz) => !quiz.correct).map((quiz, index) =>
            <details key={`${quiz.id}-${index}`}><summary onClick={() => playSound('uiTab')}>{quiz.category} · {quiz.prompt}</summary>
              <p>正解 · {quiz.answer}</p><p>{quiz.explanation}</p></details>)}
          <p>次回の復習分野 · {[...quizzes.byCategory].filter(([, entry]) => entry.correct < entry.total)
            .map(([name]) => name).join('、') || '—'}</p>
        </>}
      </div>
      {run.forbiddenRoot && <section className="db-review-body" aria-label="禁忌領域の戦闘統計">
        <h3>ACT 04 // 禁忌領域</h3>
        <p>第3層クリア済み · 第4層挑戦済み · {run.forbiddenRoot.outcome === 'won' ? 'BEAST撃破' : 'BEAST未撃破'}</p>
        <p>総ダメージ {run.forbiddenRoot.damage ?? 0} · 残りHP {run.forbiddenRoot.bossHp ?? 0}/{run.forbiddenRoot.bossMaxHp ?? 0}
          {' · '}PHASE {run.forbiddenRoot.phase ?? 1} · {run.forbiddenRoot.turns ?? 0}ターン</p>
        <p>絶対装甲で軽減 {run.forbiddenRoot.armorPrevented ?? 0} · 超速再生 {run.forbiddenRoot.regenerated ?? 0}
          {' · '}最終審判 {run.forbiddenRoot.judgments ?? 0}回</p>
        {forbiddenCombat && <p>被ダメージ {forbiddenCombat.received}
          {' · '}FW吸収 {forbiddenCombat.blocked} · 自己回復 {forbiddenCombat.healed}</p>}
      </section>}
      <footer className="db-review-footer">
        {onRetry && <button className="db-btn" type="button" onClick={onRetry}>もう一度挑戦</button>}
        {onHistory && <button className="db-btn" type="button" onClick={() => { playSound('modalOpen'); onHistory(); }}>ラン履歴</button>}
        <button className="db-btn db-review-primary" type="button" onClick={() => { playSound('uiCancel'); onBack(); }}>{onRetry ? 'タイトルへ戻る' : '履歴へ戻る'}</button>
      </footer>
    </section>
  );
}

function HealthRoute({ route, lost }: { route: ReturnType<typeof routeEntry>[]; lost: boolean }) {
  const max = Math.max(1, ...route.map((entry) => entry.maxHp));
  const x = (index: number) => 32 + 736 * index / Math.max(1, route.length - 1);
  const y = (hp: number) => 166 - Math.round(143 * hp / max);
  const points = (key: 'hp' | 'maxHp') => route.map((entry, index) => `${x(index)},${y(entry[key])}`).join(' ');
  return <>
    <h3>HP推移</h3>
    <p className="db-review-muted">実線 · 現在HP　破線 · 最大HP　◆ · ボス　＋ · 回復地点　× · 敗北</p>
    <svg className="db-operation__chart db-review-chart" viewBox="0 0 800 208" role="img" aria-label="ACT・階層別のHP推移">
      {[max, Math.round(max / 2), 0].map((hp) => <g key={hp}><text x="5" y={y(hp) + 4}>{hp}</text>
        <line x1="32" x2="780" y1={y(hp)} y2={y(hp)} stroke="currentColor" opacity=".2" /></g>)}
      <path d="M32 19V166H780" stroke="currentColor" opacity=".3" fill="none" />
      {route.map((entry, index) => (index === 0 || entry.act !== route[index - 1].act) &&
        <g key={index}><line x1={x(index)} x2={x(index)} y1="18" y2="166" stroke="currentColor" opacity=".35" />
          <text x={x(index) + 4} y="15">ACT {entry.act}</text></g>)}
      <polyline points={points('hp')} stroke="#6ce2bf" strokeWidth="2" fill="none" />
      <polyline points={points('maxHp')} stroke="#c0cdfa" strokeDasharray="5 4" fill="none" />
      {route.map((entry, index) => <circle key={index} cx={x(index)} cy={y(entry.hp)} r="3" fill={entry.hp ? '#6ce2bf' : '#ff8590'}>
        <title>{`ACT ${entry.act} · FLOOR ${entry.floor} · ${ROUTE_NAMES[entry.kind]} · HP ${entry.hp}/${entry.maxHp}`}</title>
      </circle>)}
      {route.map((entry, index) => {
        const marker = lost && index === route.length - 1 ? '×' : entry.kind === 'boss' ? '◆'
          : ['echo', 'genesis', 'rest'].includes(entry.kind) && entry.hp > (route[index - 1]?.hp ?? 0) ? '＋' : '';
        const markerY = y(entry.hp) < 38 ? y(entry.hp) + 15 : y(entry.hp) - 9;
        return marker && <text key={index} className="db-review-chart-marker" x={x(index)} y={markerY} textAnchor="middle">{marker}</text>;
      })}
      {route.map((entry, index) => (index === 0 || index === route.length - 1 || ['echo', 'genesis'].includes(entry.kind) ||
        entry.floor % 5 === 0) && <text key={index} x={x(index)} y="185" textAnchor="middle">
          {entry.kind === 'echo' ? 'ECHO' : entry.kind === 'genesis' ? 'GENESIS' : `${entry.act}-${entry.floor}`}
        </text>)}
    </svg>
    {[...new Set(route.map((entry) => entry.act))].map((act) => <section className="db-review-route" key={act}>
      <h3>ACT {act}</h3>
      <ol className="db-operation__route">{route.map((entry, index) => entry.act === act && <li key={index}>
        <GameIcon name={ROUTE_ICONS[entry.kind] ?? 'map'} /> {entry.floor}階 · {ROUTE_NAMES[entry.kind] ?? entry.kind}
        <br /><span className="db-review-muted">HP {entry.hp}/{entry.maxHp}</span>
      </li>)}</ol>
    </section>)}
  </>;
}

export function RunHistory({ onClose }: { onClose: () => void }) {
  const [entries] = useState(readRunHistory);
  const [entry, select] = useState<ArchivedRun>();
  const [resultFilter, setResult] = useState('');
  const [operator, setOperator] = useState('');
  const [level, setLevel] = useState('');
  const [sort, setSort] = useState('new');
  const list = useRef<HTMLDivElement>(null);
  const scroll = useRef(0);
  const lastRow = useRef<HTMLButtonElement>(null);
  const counts = entries.reduce((sum, item) => ({ ...sum, [outcome(item.run)]: sum[outcome(item.run)] + 1 }),
    { won: 0, lost: 0, retired: 0 });
  const highest = entries.reduce<ArchivedRun | undefined>((best, item) => !best || reached(item.run) > reached(best.run) ? item : best, undefined);
  const visible = entries.filter(({ run }) => (!resultFilter || outcome(run) === resultFilter) &&
    (!operator || (run.loadoutId ?? 'balanced') === operator) &&
    (!level || String(run.securityLevel ?? 0) === level)).sort((a, b) => {
    if (sort === 'old') return a.endedAt - b.endedAt;
    if (sort === 'floor') return reached(b.run) - reached(a.run) || b.endedAt - a.endedAt;
    if (sort === 'level') return (b.run.securityLevel ?? 0) - (a.run.securityLevel ?? 0) || b.endedAt - a.endedAt;
    if (sort === 'duration') return (duration(b.run, b.endedAt) ?? -1) - (duration(a.run, a.endedAt) ?? -1) || b.endedAt - a.endedAt;
    return b.endedAt - a.endedAt;
  });
  useLayoutEffect(() => {
    if (entry || !list.current) return;
    list.current.scrollTop = scroll.current;
    lastRow.current?.focus({ preventScroll: true });
  }, [entry]);
  return <ReviewModal label={entry ? '作戦結果報告' : '作戦履歴'} onClose={entry ? () => { playSound('uiCancel'); select(undefined); } : () => { playSound('uiCancel'); onClose(); }}>
    <section className="db-review-layout db-history" hidden={Boolean(entry)}>
      <header className="db-review-head">
        <h2>OPERATION HISTORY // 作戦履歴</h2>
        <p className="db-review-muted">保存済みの直近20件を集計。旧記録のリタイアは、保存時の区分（敗北）で集計されます。</p>
        <dl className="db-review-metrics">
          {[
            ['総出撃数', entries.length], ['クリア', counts.won], ['敗北', counts.lost], ['リタイア', counts.retired],
            ['クリア率', entries.length ? `${Math.round(counts.won / entries.length * 100)}%` : '未計測'],
            ['最高到達', highest ? `ACT ${highest.run.act ?? 1} / ${routeEntry(highest.run).floor}階` : '記録なし'],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <div className="db-history-controls">
          <label>結果 <select value={resultFilter} onChange={(event) => { playSound('uiTab'); setResult(event.target.value); }}>
            <option value="">すべて</option>{Object.entries(OUTCOMES).map(([id, data]) => <option key={id} value={id}>{data.label}</option>)}
          </select></label>
          <label>オペレーター <select value={operator} onChange={(event) => { playSound('uiTab'); setOperator(event.target.value); }}>
            <option value="">すべて</option>{Object.values(LOADOUT_DEFINITIONS).map((op) => <option key={op.id} value={op.id}>{op.name}</option>)}
          </select></label>
          <label>難易度 <select value={level} onChange={(event) => { playSound('uiTab'); setLevel(event.target.value); }}>
            <option value="">すべて</option>{[0, 1, 2, 3, 4, 5].map((lv) => <option key={lv} value={lv}>Lv.{lv}</option>)}
          </select></label>
          <label>並べ替え <select value={sort} onChange={(event) => { playSound('uiTab'); setSort(event.target.value); }}>
            <option value="new">新しい順</option><option value="old">古い順</option><option value="floor">到達階層順</option>
            <option value="level">難易度順</option><option value="duration">プレイ時間順</option>
          </select></label>
          <button className="db-btn" type="button" onClick={() => { playSound('uiCancel'); setResult(''); setOperator(''); setLevel(''); setSort('new'); }}>リセット</button>
        </div>
      </header>
      <div ref={list} className="db-review-body db-history-list">
        {!entries.length && <p className="db-review-empty">作戦記録がありません。出撃して最初の記録を残しましょう。</p>}
        {Boolean(entries.length && !visible.length) && <p className="db-review-empty">条件に一致する作戦記録がありません。</p>}
        {visible.map((item) => {
          const { run, endedAt } = item;
          const type = outcome(run);
          const result = OUTCOMES[type];
          return <button className="db-btn db-history-card" type="button" key={entries.indexOf(item)} onClick={(event) => {
            playSound('reportOpen');
            scroll.current = list.current?.scrollTop ?? 0;
            lastRow.current = event.currentTarget;
            select(item);
          }}>
            <span className={`db-review-result db-review-result--${type}`}><GameIcon name={result.icon} />
              {type === 'won' ? clearLabel(run) : result.label}
            </span>
            <strong>{LOADOUT_DEFINITIONS[run.loadoutId ?? 'balanced'].name} · Lv.{run.securityLevel ?? 0}</strong>
            <span>ACT {run.act ?? 1} / FLOOR {routeEntry(run).floor} · HP {run.hp}/{run.maxHp}</span>
            <span className="db-review-muted">{new Date(endedAt).toLocaleString('ja-JP')} · {formatTime(duration(run, endedAt))}</span>
            <span>{(type === 'won' ? bossName(run) : lossName(run)) || '敵の記録なし'}</span>
            {run.forbiddenRoot && <span className="db-review-muted">
              PHASE {run.forbiddenRoot.phase ?? 1} · {run.forbiddenRoot.turns ?? 0}ターン · BEAST残りHP {run.forbiddenRoot.bossHp ?? 0}
            </span>}
            <span className="db-history-card__link">詳細リザルトを開く →</span>
          </button>;
        })}
      </div>
      <footer className="db-review-footer"><button className="db-btn" type="button" onClick={() => { playSound('uiCancel'); onClose(); }}>履歴を閉じる</button></footer>
    </section>
    {entry && <OperationReport {...entry} onBack={() => select(undefined)} />}
  </ReviewModal>;
}
