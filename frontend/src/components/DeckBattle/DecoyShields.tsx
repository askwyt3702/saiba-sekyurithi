// ブルーチームの「デコイシールド」の表示。キャラの前(敵の側)に、六角形の盾のホログラムを並べる。
// 先頭(いちばん上)のデコイが先に攻撃を受ける。ルールは game/deckbattle/decoy.ts。
import { DECOY_MAX, decoyTrapDamage, totalDecoyHp } from '../../game/deckbattle/decoy';
import type { Decoy } from '../../game/deckbattle/types';
import { GameIcon } from '../GameIcon/GameIcon';
import { tip } from './tip';
import './DecoyShields.css';

/** キャラの前に浮かぶ盾(見た目だけ。説明は DecoyChip に出す) */
export function DecoyShields({ decoys }: { decoys: readonly Decoy[] }) {
  if (decoys.length === 0) return null;
  return (
    <span className="db-decoys" aria-hidden="true">
      {decoys.map((decoy, i) => (
        <span
          key={i}
          className={`db-decoy${i === 0 ? ' db-decoy--front' : ''}`}
          style={{ '--decoy-fill': `${Math.round((decoy.hp / decoy.maxHp) * 100)}%` } as React.CSSProperties}
        >
          <span className="db-decoy__hp">{decoy.hp}</span>
        </span>
      ))}
    </span>
  );
}

/** HP バーの下に出す、デコイの枚数と説明 */
export function DecoyChip({ decoys, turnDecoyHp }: { decoys: readonly Decoy[]; turnDecoyHp?: number }) {
  if (decoys.length === 0 && !turnDecoyHp) return null;
  const body = [
    decoys.length > 0
      ? decoys.map((d, i) => `${i === 0 ? '先頭' : `${i + 1}枚目`}:HP ${d.hp}/${d.maxHp}(割れると${decoyTrapDamage(d)}ダメージを返す)`).join('\n')
      : 'デコイはいない。',
    turnDecoyHp ? `毎ターン開始時にデコイ(HP${turnDecoyHp})を出す。` : '',
    `敵の攻撃は先頭のデコイが先に受け、HPを超えたぶんだけ自分(FW → HP)に来る。ターンをまたいで残り、最大${DECOY_MAX}枚。`,
  ].filter(Boolean).join('\n');
  return (
    <span className="db-chip db-chip--buff db-decoy-chip" tabIndex={0} {...tip(body, `デコイ ${decoys.length}枚`, 'buff', 'blueTeam', { terms: false })}>
      <GameIcon name="blueTeam" /> デコイ {decoys.length}{decoys.length > 0 ? `(HP ${totalDecoyHp(decoys)})` : ''}
    </span>
  );
}
