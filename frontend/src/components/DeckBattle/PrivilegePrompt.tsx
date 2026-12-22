// レッドチームの「権限昇格」の表示。HP バーの下に、今の権限をコマンドプロンプト風に出す(user$ / admin# / root#)。
// 侵入の量は目盛りで見せ、検知されて段階が下がったターンは DETECTED と出す。ルールは game/deckbattle/privilege.ts。
import {
  PRIVILEGE_ADMIN_AT, PRIVILEGE_ATTACK_BONUS, PRIVILEGE_GAIN_ATTACK, PRIVILEGE_GAIN_SELF_DAMAGE,
  PRIVILEGE_PROMPT, PRIVILEGE_ROOT_AT, privilegeTier,
} from '../../game/deckbattle/privilege';
import { tip } from './tip';
import './PrivilegePrompt.css';

export function PrivilegePrompt({ intrusion, detected }: { intrusion: number; detected: boolean }) {
  const tier = privilegeTier(intrusion);
  const next = tier === 'user' ? `admin# まであと${PRIVILEGE_ADMIN_AT - intrusion}` : tier === 'admin' ? `root# まであと${PRIVILEGE_ROOT_AT - intrusion}` : '最高権限';
  const body = [
    `侵入 ${intrusion}/${PRIVILEGE_ROOT_AT}(${next})。`,
    `今の攻撃カードのダメージ+${PRIVILEGE_ATTACK_BONUS[tier]}。`,
    `攻撃カードで侵入+${PRIVILEGE_GAIN_ATTACK}、HPを払うカードで+${PRIVILEGE_GAIN_SELF_DAMAGE}。`,
    '敵のターンにHPへダメージを受けるか検知されると1段下がる。自分で払うHPでは下がらない。',
  ].join('\n');
  return (
    <span className="db-privilege-wrap">
      <span
        className={`db-privilege db-privilege--${tier}${detected ? ' db-privilege--detected' : ''}`}
        tabIndex={0}
        {...tip(body, `権限 ${PRIVILEGE_PROMPT[tier]}`, tier === 'user' ? 'info' : 'buff', 'redTeam', { terms: false })}
      >
        <span className="db-privilege__prompt">{PRIVILEGE_PROMPT[tier]}</span>
        <span className="db-privilege__gauge" aria-hidden="true">
          {Array.from({ length: PRIVILEGE_ROOT_AT }, (_, i) => (
            <span key={i} className={`db-privilege__seg${i < intrusion ? ' is-on' : ''}${i === PRIVILEGE_ADMIN_AT - 1 || i === PRIVILEGE_ROOT_AT - 1 ? ' is-step' : ''}`} />
          ))}
        </span>
        {PRIVILEGE_ATTACK_BONUS[tier] > 0 && <span className="db-privilege__bonus">攻撃+{PRIVILEGE_ATTACK_BONUS[tier]}</span>}
      </span>
      {detected && <span className="db-privilege__detected" role="status">DETECTED</span>}
    </span>
  );
}
