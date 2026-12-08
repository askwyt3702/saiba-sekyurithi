// 戦闘画面のホバー説明「解析ポップアップ」。ブラウザ標準の title(OS の小さな吹き出し)の代わりに使う。
//
// 使い方:説明を出したい要素に、title の代わりに data 属性を付けるだけ(要素ごとの状態やイベントは要らない)。
//   data-tip="本文"            … 必須。数値は EffectText で色分けし、出てくる用語(glossary.ts)の意味を下に並べる
//   data-tip-title="題名"      … 省略可。アイコン+名前の行
//   data-tip-tone="buff|bad|enemy|info" … 題名の左の帯の色(良い効果・悪い効果・敵の情報・中立)
//   data-tip-icon="burn"       … 題名のアイコン(GameIcon の名前)
//   data-tip-terms="off"       … 用語の説明を並べない
//   data-tip-delay="450"       … 省略可。説明を出すまでのミリ秒
// 画面に1つだけ置き、ホバー・フォーカス・タッチの長押しをまとめて見る。位置の計算は tooltipPlacement.ts。
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { findGlossaryKeys, GLOSSARY, glossaryKeyFor } from '../../game/deckbattle/glossary';
import type { GameIconName } from '../../game/deckbattle/icons';
import { GameIcon } from '../GameIcon/GameIcon';
import { EffectText } from './EffectText';
import { placeTooltip, type TipPlacement } from './tooltipPlacement';
import './GameTooltip.css';

const SHOW_DELAY_MS = 200;
const TOUCH_HOLD_MS = 450;
const TOUCH_LINGER_MS = 1600;
const REFRESH_MS = 250;
const MAX_TERMS = 3;
const TIP_ID = 'db-game-tooltip';

type Tone = 'buff' | 'bad' | 'enemy' | 'info';

interface TipContent {
  title?: string;
  body: string;
  tone: Tone;
  icon?: GameIconName;
  terms: boolean;
}

function readTip(el: HTMLElement): TipContent | null {
  const body = el.dataset.tip;
  if (!body) return null;
  const tone = el.dataset.tipTone;
  return {
    title: el.dataset.tipTitle || undefined,
    body,
    tone: tone === 'buff' || tone === 'bad' || tone === 'enemy' ? tone : 'info',
    icon: (el.dataset.tipIcon as GameIconName | undefined) || undefined,
    terms: el.dataset.tipTerms !== 'off',
  };
}

const sameTip = (a: TipContent | null, b: TipContent | null) =>
  a?.title === b?.title && a?.body === b?.body && a?.tone === b?.tone && a?.icon === b?.icon && a?.terms === b?.terms;

/** 画面上の px を、1280×720 のデザインの px に直す倍率(#root の zoom) */
function rootScale(): number {
  const root = document.getElementById('root');
  if (!root || !root.offsetWidth) return 1;
  return root.getBoundingClientRect().width / root.offsetWidth || 1;
}

function findTipTarget(node: EventTarget | null): HTMLElement | null {
  return node instanceof Element ? node.closest<HTMLElement>('[data-tip]') : null;
}

export function GameTooltip() {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [content, setContent] = useState<TipContent | null>(null);
  const [placement, setPlacement] = useState<TipPlacement | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // ホバー・フォーカス・タッチの長押しを、画面全体でまとめて見る
  useEffect(() => {
    let showTimer: number | undefined;
    let touchTimer: number | undefined;
    let lingerTimer: number | undefined;
    let current: HTMLElement | null = null;
    let suppressClick = false;

    const clearTimers = () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(touchTimer);
      window.clearTimeout(lingerTimer);
    };
    const show = (el: HTMLElement) => {
      current = el;
      setTarget(el);
      setContent(readTip(el));
      setPlacement(null);
    };
    const hide = () => {
      clearTimers();
      if (!current) return;
      current = null;
      setTarget(null);
      setContent(null);
      setPlacement(null);
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const el = findTipTarget(event.target);
      if (el === current) return;
      window.clearTimeout(showTimer);
      if (!el) {
        hide();
        return;
      }
      // data-tip-delay があればその時間だけ待つ(アイコンだけのバッジ・レリックは、通りすぎただけで出ないよう長め)
      showTimer = window.setTimeout(() => show(el), current ? 0 : Number(el.dataset.tipDelay) || SHOW_DELAY_MS);
    };
    const onPointerOut = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const from = findTipTarget(event.target);
      if (from && from !== findTipTarget(event.relatedTarget) && !from.contains(event.relatedTarget as Node | null)) {
        window.clearTimeout(showTimer);
        if (current === from) hide();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') {
        hide();
        return;
      }
      const el = findTipTarget(event.target);
      window.clearTimeout(touchTimer);
      if (!el) return;
      touchTimer = window.setTimeout(() => {
        suppressClick = true;
        show(el);
      }, TOUCH_HOLD_MS);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      window.clearTimeout(touchTimer);
      if (current) lingerTimer = window.setTimeout(hide, TOUCH_LINGER_MS);
    };
    // 長押しで説明を出したあとのタップは、ボタンを押したことにしない
    const onClick = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const onFocusIn = (event: FocusEvent) => {
      const el = findTipTarget(event.target);
      if (el && el.matches(':focus-visible')) show(el);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (current && findTipTarget(event.target) === current) hide();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('pointercancel', onPointerUp, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      clearTimers();
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointerup', onPointerUp, true);
      document.removeEventListener('pointercancel', onPointerUp, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
    };
  }, []);

  // 表示中は、対象が消えたら閉じ、数値が変わったら中身を更新する。読み上げ用に対象と結び付ける
  useEffect(() => {
    if (!target) return;
    const previous = target.getAttribute('aria-describedby');
    target.setAttribute('aria-describedby', TIP_ID);
    const timer = window.setInterval(() => {
      const next = target.isConnected ? readTip(target) : null;
      if (!next) {
        setTarget(null);
        setContent(null);
        setPlacement(null);
      } else {
        setContent((prev) => (sameTip(prev, next) ? prev : next));
      }
    }, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
      if (previous === null) target.removeAttribute('aria-describedby');
      else target.setAttribute('aria-describedby', previous);
    };
  }, [target]);

  // 中身が決まったら、大きさを測って置く場所を決める
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!target || !content || !box) return;
    const scale = rootScale();
    const a = target.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    setPlacement(placeTooltip(
      { left: a.left / scale, top: a.top / scale, width: a.width / scale, height: a.height / scale },
      { width: b.width / scale, height: b.height / scale },
      { width: window.innerWidth / scale, height: window.innerHeight / scale },
    ));
  }, [target, content]);

  // 開いている <dialog>(ブラウザの最前面に出る)の中の要素なら、ダイアログの中に出さないと隠れる
  const host = target?.closest('dialog[open]') ?? (typeof document === 'undefined' ? null : document.getElementById('root'));
  if (!host || !target || !content) return null;

  // 題名そのものの用語は説明しない(「脆弱 2T」の説明に「脆弱」の用語説明を重ねない)
  const self = content.title ? glossaryKeyFor(content.title) : undefined;
  const terms = content.terms ? findGlossaryKeys(content.body).filter((key) => key !== self).slice(0, MAX_TERMS) : [];

  return createPortal(
    <div
      ref={boxRef}
      id={TIP_ID}
      role="tooltip"
      className={`db-tip db-tip--${content.tone}${placement ? ` db-tip--${placement.side}` : ''}`}
      style={placement
        ? { left: placement.left, top: placement.top, ['--tip-arrow-x' as string]: `${placement.arrowX}px` }
        : { left: 0, top: 0, visibility: 'hidden' }}
    >
      {content.title && (
        <div className="db-tip__title">
          {content.icon && <GameIcon name={content.icon} />}
          <span>{content.title}</span>
        </div>
      )}
      <p className="db-tip__body"><EffectText text={content.body} /></p>
      {terms.length > 0 && (
        <dl className="db-tip__terms">
          {terms.map((key) => (
            <div key={key} className="db-tip__term">
              <dt>{GLOSSARY[key].term}</dt>
              <dd>{GLOSSARY[key].text}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>,
    host,
  );
}
