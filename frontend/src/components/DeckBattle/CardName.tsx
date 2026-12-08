// カード名の共通表示。どの画面でもカード名を途中で改行せず1行で表示する。
// 枠に入らないときは文字を小さくし(最小72%)、それでも入らない分は末尾を「…」にする。
// 正式名称はマウスを重ねたとき(title)と読み上げで確認できる。カード全体の高さは名前の長さで変わらない。
import { memo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { cardNameScale } from '../../game/deckbattle/cardName';
import './CardName.css';

interface CardNameProps {
  name: string;
  /** 外側の要素に付けるクラス(既存の文字の大きさ・色の指定をそのまま使う) */
  className?: string;
  /** 表示する要素。見出しなどで使うときに変える */
  as?: 'span' | 'strong' | 'div' | 'h3';
  /** 文中で使う(アイコンや番号と同じ行に並べる) */
  inline?: boolean;
}

export const CardName = memo(function CardName({ name, className = '', as: Tag = 'span', inline = false }: CardNameProps) {
  const outer = useRef<HTMLElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);
  const scaleRef = useRef(1);
  const lastMeasureRef = useRef<{ name: string; width: number }>({ name: '', width: -1 });

  useLayoutEffect(() => {
    const box = outer.current;
    const text = inner.current;
    if (!box || !text) return;
    let alive = true;
    const fit = (force = false) => {
      if (!alive) return;
      const boxWidth = box.clientWidth;
      if (!force && lastMeasureRef.current.name === name && lastMeasureRef.current.width === boxWidth) {
        return;
      }
      lastMeasureRef.current = { name, width: boxWidth };
      const style = getComputedStyle(box);
      const available = boxWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0');
      const natural = text.offsetWidth / scaleRef.current;
      const next = cardNameScale(natural, available);
      if (Math.abs(next - scaleRef.current) > 0.004) {
        scaleRef.current = next;
        setScale(next);
      }
    };
    fit(true);
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => fit(true)).catch(() => {});
    }
    if (typeof ResizeObserver === 'undefined') {
      return () => { alive = false; };
    }
    const observer = new ResizeObserver(() => fit(false));
    observer.observe(box);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [name]);

  return (
    <Tag
      ref={outer as never}
      className={`card-name${inline ? ' card-name--inline' : ''}${className ? ` ${className}` : ''}`}
      title={name}
      style={{ '--card-name-scale': scale } as CSSProperties}
    >
      <span ref={inner} className="card-name__text">{name}</span>
    </Tag>
  );
});
