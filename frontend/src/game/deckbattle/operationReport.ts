import type { DeckQuizQuestion } from '../data/securityLearningData';
import type { BattleState, RunState } from './types';
import type { InjectionId } from './injections';

export interface CombatMetrics {
  curseDamage?: number;
  statusDamage?: number;
  statusesApplied?: number;
  statusesCleansed?: number;
  damage: number;
  received: number;
  fw: number;
  blocked: number;
  healed: number;
  energy: number;
  tools: number;
  peak: number;
  cards: Record<string, { defId: string; plays: number; damage: number }>;
  injections?: Partial<Record<InjectionId, number>>;
}

export const emptyCombat = (): CombatMetrics => ({
  damage: 0, received: 0, fw: 0, blocked: 0, healed: 0, energy: 0, tools: 0, peak: 0, cards: {},
});

export interface RouteEntry {
  act: number;
  floor: number;
  kind: string;
  hp: number;
  maxHp: number;
}

export interface RunReportData {
  zeroCoreMetrics?: boolean;
  zeroCorePartial?: boolean;
  startedAt?: number;
  seed?: number;
  route: RouteEntry[];
  battles: { kind: string; defeated: string[]; lostTo?: string; turns: number;
    metrics: CombatMetrics; relics: BattleState['relicActivations'] }[];
  quizzes: { id: string; act?: number; category: string; prompt: string; correct: boolean; answer: string; explanation: string }[];
  coinsIn: number;
  coinsOut: number;
  fieldHealed?: number;
}

export const emptyReport = (): RunReportData => ({ route: [], battles: [], quizzes: [], coinsIn: 0, coinsOut: 0 });

export function routeEntry(run: RunState, label?: string): RouteEntry {
  const node = run.map.nodes[run.currentNodeId];
  return { act: run.act ?? 1, floor: node.floor + 1, kind: label ?? node.kind, hp: run.hp, maxHp: run.maxHp };
}

export function recordQuiz(run: RunState, question: DeckQuizQuestion, correct: boolean): RunState {
  const report = run.report ?? emptyReport();
  return { ...run, report: { ...report, quizzes: [...report.quizzes, {
    id: question.id, act: run.act ?? 1, category: question.category, prompt: question.prompt, correct,
    answer: question.choices.find((choice) => choice.isCorrect)?.title ?? '',
    explanation: question.whyDangerous + ' ' + question.defenseMeasure,
  }] } };
}

export function recordReportBattle(run: RunState, battle: BattleState): RunReportData {
  const report = run.report ?? emptyReport();
  return { ...report, battles: [...report.battles, {
    kind: run.map.nodes[run.currentNodeId].kind,
    defeated: battle.enemies.filter((enemy) => enemy.hp <= 0 && !enemy.act2Elite?.withdrawn).map((enemy) => enemy.name),
    lostTo: battle.status === 'lost' ? battle.enemies.find((enemy) => enemy.uid ===
      [...battle.lastEnemyActions].reverse().find((action) => action.kind === 'attack' && action.damage > 0)?.enemyUid)?.name : undefined,
    turns: battle.turn, metrics: battle.metrics ?? emptyCombat(), relics: battle.relicActivations,
  }] };
}

export function recordResources(before: RunState, after: RunState, trackHealing = true): RunState {
  const healed = trackHealing ? Math.max(0, after.hp - before.hp) : 0;
  if (after === before || (after.reconCoins === before.reconCoins && healed === 0)) return after;
  const report = after.report ?? emptyReport();
  return { ...after, report: { ...report,
    coinsIn: report.coinsIn + Math.max(0, after.reconCoins - before.reconCoins),
    coinsOut: report.coinsOut + Math.max(0, before.reconCoins - after.reconCoins),
    fieldHealed: (report.fieldHealed ?? 0) + healed,
  } };
}

export function quizSummary(quizzes: RunReportData['quizzes']) {
  const byCategory = new Map<string, { correct: number; total: number }>();
  let correct = 0;
  for (const answer of quizzes) {
    correct += Number(answer.correct);
    const group = byCategory.get(answer.category) ?? { correct: 0, total: 0 };
    group.total += 1;
    group.correct += Number(answer.correct);
    byCategory.set(answer.category, group);
  }
  return { correct, total: quizzes.length, byCategory };
}

export interface ArchivedRun { endedAt: number; run: RunState }
const KEY = 'deck-breach:operation-reports';

export function readRunHistory(storage?: Pick<Storage, 'getItem'>): ArchivedRun[] {
  try {
    const entries = JSON.parse((storage ?? localStorage).getItem(KEY) ?? '[]');
    return Array.isArray(entries) ? entries.filter((entry) => entry?.run?.deck && entry?.run?.map) : [];
  } catch {
    return [];
  }
}

export function archiveRun(run: RunState, endedAt: number, storage?: Pick<Storage, 'getItem' | 'setItem'>): void {
  if (run.tutorial || run.status === 'playing') return;
  try {
    const target = storage ?? localStorage;
    const entries = readRunHistory(target);
    if (run.report?.startedAt !== undefined && entries.some((entry) =>
      entry.run.report?.startedAt === run.report?.startedAt && entry.run.report?.seed === run.report?.seed)) return;
    target.setItem(KEY, JSON.stringify([{ endedAt, run }, ...entries].slice(0, 20)));
  } catch {
    // 保存できなくても今回の作戦結果は表示する。
  }
}
