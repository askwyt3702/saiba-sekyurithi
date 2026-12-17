// ランを正式な記録(実績・戦績)に数えるかどうか。
// 試用高速成長を一度でもONにしたランは、あとでOFFにしても、セーブ・ロードしても対象外のまま。
import type { RunState } from './types';

/** 試用高速成長を切り替える。ONにした時点でこのランは記録の対象外になり、OFFに戻しても取り消さない */
export function setRunFastGrowth(run: RunState, enabled: boolean): RunState {
  return { ...run, fastGrowth: enabled, recordStatus: enabled ? 'excluded' : run.recordStatus };
}

/** 試用機能を使ったため、実績・戦績に数えないラン */
export function isExcludedRun(run: RunState): boolean {
  return run.recordStatus === 'excluded' || run.fastGrowth;
}

/**
 * 実績・戦績に数えるラン。チュートリアルと試用高速成長のランは数えない。
 * この仕組みより前に始めたラン(recordStatus がない)は、今の設定だけで判断する(以前と同じ扱い)。
 */
export function isOfficialRun(run: RunState): boolean {
  return !run.tutorial && !isExcludedRun(run);
}

/**
 * 過去の記録から遡って実績を解除してよいラン。正式なランとして始まったと記録にあるものだけ。
 * recordStatus がない古い記録は、高速成長を途中で使ったか分からないので使わない。
 */
export function isVerifiedOfficialRun(run: RunState): boolean {
  return run.recordStatus === 'official' && !run.fastGrowth && !run.tutorial;
}
