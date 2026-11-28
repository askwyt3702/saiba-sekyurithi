import { useState } from 'react';
import { getCardDefinition, getCardStats } from '../../game/deckbattle/battle';
import { ENEMY_DEFINITIONS } from '../../game/deckbattle/enemies';
import { INJECTIONS, type InjectionId } from '../../game/deckbattle/injections';
import { emptyReport, quizSummary, readRunHistory, routeEntry, type ArchivedRun } from '../../game/deckbattle/operationReport';
import { RELIC_DEFINITIONS } from '../../game/deckbattle/relics';
import { LOADOUT_DEFINITIONS } from '../../game/deckbattle/roguelike';
import type { RunState } from '../../game/deckbattle/types';
import './Expansion.css';

const TABS = ['概要', '戦闘統計', '最終デッキ', 'レリック', '攻略ルート', '学習成果'];
const SORTS = ['コスト', 'レベル', 'レアリティ', '使用回数', 'カード種類'];
const ROUTE_NAMES: Record<string, string> = { start: '起動ボーナス', battle: '戦闘', elite: '強敵', event: 'クイズ',
  mystery: 'ハプニング', rest: '休憩', shop: '闇市', cache: '宝箱', boss: 'ボス', echo: 'ECHO' };

export function OperationReport({ run, endedAt, onRetry, onBack, onHistory }: {
  run: RunState; endedAt?: number; onRetry?: () => void; onBack: () => void; onHistory?: () => void;
}) {
  const [tab, setTab] = useState('概要');
  const [sort, setSort] = useState('コスト');
  const report = run.report ?? emptyReport();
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
  const total = (key: 'damage' | 'received' | 'fw' | 'blocked' | 'healed' | 'energy' | 'tools') =>
    report.battles.reduce((sum, entry) => sum + entry.metrics[key], 0);
  const countPlays = (kind?: string) => used.reduce((sum, card) =>
    sum + (!kind || getCardDefinition(card.defId).kind === kind ? card.plays : 0), 0);
  const favorite = (key: 'plays' | 'damage') => {
    const top = [...used].sort((a, b) => b[key] - a[key])[0];
    return top?.[key] ? `${getCardDefinition(top.defId).name} · ${top[key]}` : '—';
  };
  const result = run.status === 'won' ? '勝利' : '敗北';
  const floor = route[route.length - 1].floor;
  const boss = ENEMY_DEFINITIONS[run.map.nodes[run.map.bossId]?.enemyIds?.[0] ?? '']?.name;
  const elapsed = report.startedAt === undefined || endedAt === undefined ? undefined
    : Math.max(0, Math.floor((endedAt - report.startedAt) / 1000));
  const rate = (correct: number, count: number) => count ? `${Math.round(correct / count * 100)}%` : '—';
  return (
    <section className={`db-expansion db-operation db-operation--${run.status}`} aria-label="作戦結果報告">
      <h2>OPERATION REPORT // 作戦結果報告</h2>
      <p className="db-operation__outcome">{result} · ACT {run.act ?? 1} / FLOOR {floor}</p>
      <nav aria-label="報告書の項目">{TABS.map((name) =>
        <button className="db-btn" type="button" key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}</nav>
      <div className="db-operation__content">
        {tab === '概要' && <>
          <dl className="db-operation__stats">
            <div><dt>オペレーター</dt><dd>{LOADOUT_DEFINITIONS[run.loadoutId ?? 'balanced'].name}</dd></div>
            <div><dt>難易度</dt><dd>Lv.{run.securityLevel ?? 0}</dd></div>
            <div><dt>プレイ時間</dt><dd>{elapsed === undefined ? '—' : `${Math.floor(elapsed / 60)}分${elapsed % 60}秒`}</dd></div>
            <div><dt>最終HP</dt><dd>{run.hp} / {run.maxHp}</dd></div>
            <div><dt>ランのシード</dt><dd>{report.seed ?? run.mapSeed ?? '—'}</dd></div>
            <div><dt>敗北した敵</dt><dd>{report.battles[report.battles.length - 1]?.lostTo ?? '—'}</dd></div>
          </dl>
          {['battle', 'elite', 'boss'].map((kind) => {
            const defeated = report.battles.filter((entry) => entry.kind === kind).flatMap((entry) => entry.defeated);
            return <p key={kind}>討伐 · {ROUTE_NAMES[kind]} · {defeated.length}体 {defeated.join('、') || '—'}</p>;
          })}
          {boss && <p>到達 ACT のボス · {boss}</p>}
        </>}
        {tab === '戦闘統計' && <dl className="db-operation__stats">
          {([
            ['総与ダメージ', total('damage')], ['総被ダメージ', total('received')], ['総FW獲得', total('fw')],
            ['FWで防いだダメージ', total('blocked')], ['総回復', total('healed') + (report.fieldHealed ?? 0)],
            ['使用カード総数', countPlays()], ['攻撃', countPlays('attack')], ['防御', countPlays('defense')],
            ['その他', countPlays() - countPlays('attack') - countPlays('defense')], ['消費帯域', total('energy')],
            ['獲得コイン', report.coinsIn], ['使用コイン', report.coinsOut], ['使用ツール', total('tools')],
            ['総戦闘ターン', report.battles.reduce((sum, entry) => sum + entry.turns, 0)],
            ['最多使用カード', favorite('plays')], ['最大与ダメージカード', favorite('damage')],
            ['1ターンの最大与ダメージ', Math.max(0, ...report.battles.map((entry) => entry.metrics.peak))],
          ] as const).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>}
        {tab === '最終デッキ' && <>
          <label>並べ替え <select value={sort} onChange={(event) => setSort(event.target.value)}>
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
            }).map((card) => {
              const stats = getCardStats(card);
              return <details key={card.uid}><summary>{stats.name} · {stats.cost}EN · Lv.{card.level} · {cards[card.uid]?.plays ?? 0}回
                {card.injection && ` · ◆ ${INJECTIONS[card.injection]?.[0]}`}</summary>
                <p>{getCardDefinition(card.defId).rarity} · XP {card.xp}{card.branchId && ` · 分岐進化 ${stats.name}`}</p>
                <p>{stats.text}</p></details>;
            })}
          </div>
        </>}
        {tab === 'レリック' && <>
          <p>改造カード {run.deck.filter((card) => card.injection).length}枚</p>
          <ul>{(Object.keys(INJECTIONS) as InjectionId[]).map((id) => {
            const count = report.battles.reduce((sum, entry) => sum + (entry.metrics.injections?.[id] ?? 0), 0);
            return count > 0 && <li key={id}>{INJECTIONS[id][0]} · {count}回発動</li>;
          })}</ul>
          <ul>{run.relics.map((id) => {
            const relic = RELIC_DEFINITIONS[id];
            const activations = report.battles.reduce((sum, entry) => sum + (entry.relics?.[id] ?? 0), 0);
            return relic && <li key={id}><strong>{relic.name}</strong> · {relic.description}
              {activations > 0 && ` · 戦闘で${activations}回発動`}</li>;
          })}</ul>
        </>}
        {tab === '攻略ルート' && <HealthRoute route={route} />}
        {tab === '学習成果' && <>
          <p>回答 {quizzes.total}問 · 正解 {quizzes.correct}問 · 不正解 {quizzes.total - quizzes.correct}問 · 正答率 {rate(quizzes.correct, quizzes.total)}</p>
          {[...quizzes.byCategory].map(([name, entry]) =>
            <p key={name}>{name} · {entry.correct}/{entry.total}問 · {rate(entry.correct, entry.total)}</p>)}
          {report.quizzes.filter((quiz) => !quiz.correct).map((quiz, index) =>
            <details key={`${quiz.id}-${index}`}><summary>{quiz.category} · {quiz.prompt}</summary>
              <p>正解 · {quiz.answer}</p><p>{quiz.explanation}</p></details>)}
          <p>次回の復習分野 · {[...quizzes.byCategory].filter(([, entry]) => entry.correct < entry.total)
            .map(([name]) => name).join('、') || '—'}</p>
        </>}
      </div>
      <footer>
        {onRetry && <button className="db-btn" type="button" onClick={onRetry}>もう一度挑戦</button>}
        {onHistory && <button className="db-btn" type="button" onClick={onHistory}>ラン履歴</button>}
        <button className="db-btn" type="button" onClick={onBack}>{onRetry ? 'タイトルへ戻る' : '履歴へ戻る'}</button>
      </footer>
    </section>
  );
}

function HealthRoute({ route }: { route: ReturnType<typeof routeEntry>[] }) {
  const max = Math.max(1, ...route.map((entry) => entry.maxHp));
  const x = (index: number) => 32 + 736 * index / Math.max(1, route.length - 1);
  const y = (hp: number) => 166 - Math.round(143 * hp / max);
  const points = (key: 'hp' | 'maxHp') => route.map((entry, index) => `${x(index)},${y(entry[key])}`).join(' ');
  return <>
    <p>HP推移 · 実線はHP、破線は最大HP</p>
    <svg className="db-operation__chart" viewBox="0 0 800 195" role="img" aria-label="ACT・階層別のHP推移">
      <text x="4" y="24">{max}</text><text x="7" y="167">0</text>
      <path d="M32 19V166H780" stroke="currentColor" opacity=".3" fill="none" />
      <polyline points={points('maxHp')} stroke="#aab9f0" strokeDasharray="5 4" fill="none" />
      <polyline points={points('hp')} stroke="#6ce2bf" strokeWidth="2" fill="none" />
      {route.map((entry, index) => <circle key={index} cx={x(index)} cy={y(entry.hp)} r="3" fill={entry.hp ? '#6ce2bf' : '#ff8590'}>
        <title>{`ACT ${entry.act} · FLOOR ${entry.floor} · ${ROUTE_NAMES[entry.kind]} · HP ${entry.hp}/${entry.maxHp}`}</title>
      </circle>)}
      {route.map((entry, index) => (index === 0 || index === route.length - 1 || entry.kind === 'echo' ||
        entry.floor % 5 === 0) && <text key={index} x={x(index)} y="185" textAnchor="middle">
          {entry.kind === 'echo' ? 'ECHO' : `${entry.act}-${entry.floor}`}
        </text>)}
    </svg>
    <ol className="db-operation__route">{route.map((entry, index) => <li key={index}>
      ACT {entry.act} / FLOOR {entry.floor} · {ROUTE_NAMES[entry.kind] ?? entry.kind} · HP {entry.hp}/{entry.maxHp}
    </li>)}</ol>
  </>;
}

export function RunHistory({ onClose }: { onClose: () => void }) {
  const [entries] = useState(readRunHistory);
  const [entry, select] = useState<ArchivedRun>();
  return <div className="db-overlay" role="dialog" aria-modal="true" aria-label="ラン履歴">
    {entry ? <OperationReport {...entry} onBack={() => select(undefined)} /> : <section className="db-expansion">
      <h2>ラン履歴</h2>
      {!entries.length && <p>保存済みの作戦結果はありません。</p>}
      <div className="db-injection__deck">{entries.map((item, index) => <button type="button" className="db-btn" key={index}
        onClick={() => select(item)}>
        {new Date(item.endedAt).toLocaleString('ja-JP')} · {item.run.status === 'won' ? '勝利' : '敗北'} ·
        {' '}{LOADOUT_DEFINITIONS[item.run.loadoutId ?? 'balanced'].name} · Lv.{item.run.securityLevel ?? 0} ·
        {' '}ACT {item.run.act ?? 1} / FLOOR {routeEntry(item.run).floor}
      </button>)}</div>
      <footer><button className="db-btn" type="button" onClick={onClose}>閉じる</button></footer>
    </section>}
  </div>;
}
