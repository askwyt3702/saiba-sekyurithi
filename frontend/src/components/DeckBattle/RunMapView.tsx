// 分岐マップの表示。ノード間の接続と進行条件は run.ts のルールを参照する。
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { BOSS_BRIEFINGS, bossDisplayName, describeEnemyGroup } from '../../game/deckbattle/enemies';
import type { GameIconName } from '../../game/deckbattle/icons';
import { floorName, MAP_TOTAL_FLOORS } from '../../game/deckbattle/map';
import { getCurrentNode, getNextNodes, getRunBoss, START_BONUS_CHOICES } from '../../game/deckbattle/run';
import { getTutorialMapSlides } from '../../game/deckbattle/tutorial';
import type { RunMap, RunNode, RunNodeKind, RunState } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { getVirtualLandscape } from '../../uiScale';
import { GameIcon } from '../GameIcon/GameIcon';
import { BossCore } from './BossCore';
import { EnemyArtwork } from './EnemyArtwork';
import { hasEnemyArtwork } from './enemyArtworkMeta';
import { TutorialSlideGuide } from './TutorialStepperModal';
import './RunMap.css';

const NODE_INFO: Record<RunNodeKind, { icon: GameIconName; label: string; detail: string; reward: string }> = {
  start: { icon: 'start', label: '起動', detail: '出発前の準備をする。', reward: `${START_BONUS_CHOICES}つの候補から、ランの開始時に受け取る強化を1つ選ぶ。` },
  battle: { icon: 'battle', label: '戦闘', detail: '通常の敵とカードで戦う。', reward: '勝利するとカード報酬と、使ったカードの経験値を獲得。解析コインが落ちることもある。' },
  elite: { icon: 'elite', label: '強敵', detail: '通常より手強い敵と戦う。', reward: '勝利すると経験値2倍、レアカードを含む報酬候補、解析コイン1枚。' },
  event: { icon: 'quiz', label: 'クイズ', detail: 'セキュリティに関する3択問題に答える。', reward: 'カードの経験値など。正解を重ねるほど報酬が増える。' },
  mystery: { icon: 'mystery', label: 'ハプニング', detail: '予期せぬ出来事が起こる。内容を見て行動を選ぶ。', reward: 'カードやコインなど、出来事と選択によって変わる。' },
  shop: { icon: 'shop', label: '闇市', detail: '解析コインを使って補給する。', reward: 'HP回復、ツール、カード削除、常駐ツールなどと交換できる。' },
  cache: { icon: 'cache', label: 'データキャッシュ', detail: '機密データ保管領域。', reward: 'レリックと、まれに追加報酬を回収できる。' },
  rest: { icon: 'rest', label: '休憩', detail: '戦闘を休んで、回線やデッキを整える。', reward: 'HP回復・カード強化・カード削除から1つ選ぶ。' },
  boss: { icon: 'boss', label: 'ボス', detail: '最上階のボスに挑む。ボスはランごとに3体から選ばれ、弱点がそれぞれ違う。', reward: '撃破するとランをクリア。' },
};

const FLOOR_LABELS: Record<string, string> = {
  BOOT: '起動', EARLY: '序盤', MID: '中盤', SUPPLY: '補給', CACHE: '保管',
  LATE: '終盤', FINAL: '最終線', REST: '休憩', BOSS: '最終戦',
};
const GRAPH_WIDTH = 1000;
const ROW_HEIGHT = 102;
const NODE_HALF_HEIGHT = 29;
const MOVE_MS = 180;
const x = (node: RunNode) => 152 + node.col * 125;
// 段の数はマップごとに違う(本編は16段、チュートリアルは2段)ので、高さと縦位置は段の数から出す
const graphHeight = (floorCount: number) => ROW_HEIGHT * floorCount;
const yAt = (floorCount: number, floor: number) => graphHeight(floorCount) - (floor + .5) * ROW_HEIGHT;
/** ACT 2 の入口は、起動ノードでも強化を選ばない */
const ACT2_START_INFO = { icon: 'start' as GameIconName, label: '深層への入口', detail: 'ACT 2 の入口。ここから深層ネットワークを進む。', reward: '強化の選択はない(ECHO で権限を選び済み)。' };

const STATUS = {
  current: '現在地', next: '選択可能', visited: '通過済み', future: '未到達',
} as const;
type NodeStatus = keyof typeof STATUS;

interface SketchPoint {
  x: number;
  y: number;
}

interface SketchStroke {
  id: number;
  color: string;
  points: SketchPoint[];
}

const PEN_COLORS = [
  { id: 'yellow', hex: '#fde047', label: '黄（本命ルート）' },
  { id: 'green', hex: '#34f5a8', label: '緑（安全・回復）' },
  { id: 'red', hex: '#fb7185', label: '赤（強敵・注意）' },
] as const;

const DRAG_THRESHOLD_PX = 6;

interface MapPanState {
  pointerId: number;
  startX: number;
  startY: number;
  startScrollLeft: number;
  startScrollTop: number;
  scaleX: number;
  scaleY: number;
  moved: boolean;
}

// 同じラン・現在地で開き直したときだけ、直前の表示位置や攻略メモ線を復元する。
const scrollPositions = new WeakMap<RunMap, Map<string, { top: number; left: number }>>();
const savedSketches = new WeakMap<RunMap, SketchStroke[]>();
let nextSketchStrokeId = 1;

function strokeToPath(points: SketchPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} l 0.1 0.1`;
  }
  return points
    .map((p, index) => `${index === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

function nodeDetail(node: RunNode) {
  if (node.enemyIds?.length) return describeEnemyGroup(node.enemyIds);
  if (node.kind === 'event') return node.eventId === 'patch' ? 'パッチ適用（修正プログラム）' : '脆弱性診断（弱点の見つけ方）';
  return '';
}

function revealFloor(box: HTMLDivElement, floorCount: number, floor: number, smooth = false) {
  const top = yAt(floorCount, floor) - box.clientHeight * .69;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.scrollTo({ top, behavior: smooth && !reduceMotion ? 'smooth' : 'instant' });
}

interface RunMapViewProps {
  run: RunState;
  onChoose?: (nodeId: string) => void;
  onClose?: () => void;
}

export function RunMapView({ run, onChoose, onClose }: RunMapViewProps) {
  const { map } = run;
  const floorCount = map.floorCount;
  const floors = Array.from({ length: floorCount }, (_, floor) => floor);
  const GRAPH_HEIGHT = graphHeight(floorCount);
  const y = (floor: number) => yAt(floorCount, floor);
  // 本編(16段)は段の役割の名前を出す。チュートリアルのような短いマップは、最後をボス、それ以外を序盤として出す
  const floorLabel = (floor: number) => floorCount === MAP_TOTAL_FLOORS ? floorName(floor)
    : floor === floorCount - 1 ? 'BOSS' : 'EARLY';
  const current = getCurrentNode(run);
  const boss = getRunBoss(run);
  const canChoose = Boolean(onChoose) && run.status === 'playing' &&
    run.startBonusChoices.length === 0 && run.pendingEvolutions.length === 0;
  const reachable = useMemo(
    () => new Set(canChoose ? getNextNodes(run).map(({ id }) => id) : []),
    [canChoose, run],
  );
  const visited = useMemo(() => new Set(run.visitedNodeIds), [run.visitedNodeIds]);
  const taken = useMemo(
    () => new Set(run.visitedNodeIds.slice(1).map((id, i) => `${run.visitedNodeIds[i]}>${id}`)),
    [run.visitedNodeIds],
  );

  // 現在地から先にたどり着ける未来のノード集合（もう行けない分岐を薄くして見やすくする）
  const forwardReachable = useMemo(() => {
    const reached = new Set<string>([current.id]);
    const queue = [current.id];
    while (queue.length > 0) {
      const id = queue.shift()!;
      const node = map.nodes[id];
      if (!node) continue;
      for (const nextId of node.next) {
        if (!reached.has(nextId)) {
          reached.add(nextId);
          queue.push(nextId);
        }
      }
    }
    return reached;
  }, [map, current.id]);

  const statusOf = (id: string): NodeStatus => id === current.id ? 'current'
    : reachable.has(id) ? 'next' : visited.has(id) ? 'visited' : 'future';

  const [selectedId, setSelectedId] = useState(current.id);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [inspectOnly, setInspectOnly] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0].hex);
  const [sketchState, setSketchState] = useState<{ map: RunMap; strokes: SketchStroke[] }>(() => ({
    map,
    strokes: savedSketches.get(map) ?? [],
  }));
  const strokes = sketchState.map === map ? sketchState.strokes : (savedSketches.get(map) ?? []);
  const [activeStrokeState, setActiveStrokeState] = useState<{ map: RunMap; stroke: SketchStroke } | null>(null);
  const activeStroke = activeStrokeState?.map === map ? activeStrokeState.stroke : null;
  const sketchSvgRef = useRef<SVGSVGElement>(null);

  const [moving, setMoving] = useState<{ id: string; deadline: number } | null>(null);
  const [moveError, setMoveError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const moveLocked = useRef(false);
  const panStateRef = useRef<MapPanState | null>(null);
  const suppressNextClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const selected = map.nodes[selectedId] ?? current;
  const inspected = hoveredId ? map.nodes[hoveredId] ?? selected : selected;
  const info = inspected.kind === 'start' && run.act === 2 ? ACT2_START_INFO : NODE_INFO[inspected.kind];
  const detail = nodeDetail(inspected);
  const infoId = useId();
  const arrowId = useId();
  const focusArrowId = useId();
  const previewArrowId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const readOnly = Boolean(onClose);
  const scrollKey = `${readOnly ? 'view' : 'route'}:${current.id}`;

  const updateStrokes = useCallback((updater: (prev: SketchStroke[]) => SketchStroke[]) => {
    setSketchState((prev) => {
      const base = prev.map === map ? prev.strokes : (savedSketches.get(map) ?? []);
      const next = updater(base);
      savedSketches.set(map, next);
      return { map, strokes: next };
    });
  }, [map]);

  // ホバー中の到達可能マスから先に続くルート線をハイライト表示する
  const previewEdgeIds = useMemo(() => {
    const edgeSet = new Set<string>();
    if (!hoveredId || drawMode || !forwardReachable.has(hoveredId) || hoveredId === current.id) {
      return edgeSet;
    }
    if (reachable.has(hoveredId)) {
      edgeSet.add(`${current.id}>${hoveredId}`);
    }
    const visitedLocal = new Set<string>([hoveredId]);
    const queue = [hoveredId];
    while (queue.length > 0) {
      const id = queue.shift()!;
      const node = map.nodes[id];
      if (!node) continue;
      for (const nextId of node.next) {
        edgeSet.add(`${id}>${nextId}`);
        if (!visitedLocal.has(nextId)) {
          visitedLocal.add(nextId);
          queue.push(nextId);
        }
      }
    }
    return edgeSet;
  }, [hoveredId, drawMode, forwardReachable, current.id, reachable, map]);

  useLayoutEffect(() => {
    if (!readOnly) return;
    const opener = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [readOnly]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let positions = scrollPositions.get(map);
    if (!positions) {
      positions = new Map();
      scrollPositions.set(map, positions);
    }
    const saved = positions.get(scrollKey);
    if (saved === undefined) {
      revealFloor(box, floorCount, current.floor);
    } else {
      box.scrollTop = saved.top;
      box.scrollLeft = saved.left;
    }
    return () => { positions.set(scrollKey, { top: box.scrollTop, left: box.scrollLeft }); };
  }, [map, scrollKey, current.floor, floorCount]);

  useEffect(() => () => {
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
    }
  }, []);

  // #root の zoom 環境下でもマウスホイール・タッチパッド二本指スクロールを確実に効かせる
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let remX = 0;
    let remY = 0;
    let cachedScaleX = 1;
    let cachedScaleY = 1;
    let scaleDirty = true;
    const markScaleDirty = () => { scaleDirty = true; };
    window.addEventListener('resize', markScaleDirty, { passive: true });
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const maxTop = Math.max(0, box.scrollHeight - box.clientHeight);
      const maxLeft = Math.max(0, box.scrollWidth - box.clientWidth);
      if (maxTop <= 0 && maxLeft <= 0) return;

      const unitY = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? box.clientHeight : 1;
      const unitX = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? box.clientWidth : 1;
      if (scaleDirty) {
        const rect = box.getBoundingClientRect();
        cachedScaleX = box.clientWidth > 0 && rect.width > 0 ? rect.width / box.clientWidth : 1;
        cachedScaleY = box.clientHeight > 0 && rect.height > 0 ? rect.height / box.clientHeight : 1;
        scaleDirty = false;
      }

      const dx = (event.deltaX * unitX) / cachedScaleX;
      const dy = (event.deltaY * unitY) / cachedScaleY;
      if (dx === 0 && dy === 0) return;

      event.preventDefault();
      remX += dx;
      remY += dy;
      const stepX = Math.trunc(remX);
      const stepY = Math.trunc(remY);
      remX -= stepX;
      remY -= stepY;

      if (maxLeft > 0 && stepX !== 0) {
        const nextLeft = Math.min(maxLeft, Math.max(0, box.scrollLeft + stepX));
        if (nextLeft === box.scrollLeft) remX = 0;
        box.scrollLeft = nextLeft;
      }
      if (maxTop > 0 && stepY !== 0) {
        const nextTop = Math.min(maxTop, Math.max(0, box.scrollTop + stepY));
        if (nextTop === box.scrollTop) remY = 0;
        box.scrollTop = nextTop;
      }
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      box.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', markScaleDirty);
    };
  }, []);

  const clearPanState = () => {
    panStateRef.current = null;
    setIsDragging(false);
  };

  const onMapPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drawMode || event.button !== 0 || moveLocked.current || event.pointerType === 'touch') return;
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
    }
    suppressNextClickRef.current = false;
    const box = event.currentTarget;
    const rect = box.getBoundingClientRect();
    const scaleX = box.clientWidth > 0 && rect.width > 0 ? rect.width / box.clientWidth : 1;
    const scaleY = box.clientHeight > 0 && rect.height > 0 ? rect.height / box.clientHeight : 1;
    // スクロールバー操作時はドラッグ移動を開始しない
    if ((event.clientX - rect.left) / scaleX > box.clientWidth || (event.clientY - rect.top) / scaleY > box.clientHeight) {
      return;
    }
    panStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: box.scrollLeft,
      startScrollTop: box.scrollTop,
      scaleX,
      scaleY,
      moved: false,
    };
  };

  const endMapPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panStateRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    const didMove = pan.moved;
    panStateRef.current = null;
    if (didMove) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setIsDragging(false);
      suppressNextClickRef.current = true;
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
      }
      suppressClickTimerRef.current = window.setTimeout(() => {
        suppressNextClickRef.current = false;
        suppressClickTimerRef.current = null;
      }, 0);
    }
  };

  const onMapPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panStateRef.current;
    if (!pan || pan.pointerId !== event.pointerId || drawMode) return;
    if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) {
      endMapPan(event);
      return;
    }
    const dx = event.clientX - pan.startX;
    const dy = event.clientY - pan.startY;
    const box = event.currentTarget;
    if (!pan.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      pan.moved = true;
      box.setPointerCapture(event.pointerId);
      setIsDragging(true);
      setHoveredId(null);
    }
    const maxLeft = Math.max(0, box.scrollWidth - box.clientWidth);
    const maxTop = Math.max(0, box.scrollHeight - box.clientHeight);
    box.scrollLeft = Math.min(maxLeft, Math.max(0, pan.startScrollLeft - dx / pan.scaleX));
    box.scrollTop = Math.min(maxTop, Math.max(0, pan.startScrollTop - dy / pan.scaleY));
  };

  const onMapClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressNextClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressNextClickRef.current = false;
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
    }
  };

  const reveal = (floor: number) => {
    if (boxRef.current) revealFloor(boxRef.current, floorCount, floor, true);
  };

  const finishMove = useCallback((nodeId: string) => {
    try {
      onChoose?.(nodeId);
    } catch {
      moveLocked.current = false;
      setMoving(null);
      setMoveError(true);
    }
  }, [onChoose]);

  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(() => finishMove(moving.id), Math.max(0, moving.deadline - performance.now()));
    return () => window.clearTimeout(timer);
  }, [moving, finishMove]);

  const activateNode = (nodeId: string) => {
    if (drawMode || moveLocked.current) return;
    setSelectedId(nodeId);
    setHoveredId(null);
    if (inspectOnly || !reachable.has(nodeId)) {
      playSound('uiTab');
      setInfoOpen(true);
      return;
    }
    moveLocked.current = true;
    setMoveError(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finishMove(nodeId);
    else setMoving({ id: nodeId, deadline: performance.now() + MOVE_MS });
  };

  // SVG座標へ変換（画面幅・スクロール・仮想90°横画面に関係なくマスに追従）
  const toGraphPoint = (event: ReactPointerEvent<SVGSVGElement>): SketchPoint | null => {
    const svg = sketchSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const vl = getVirtualLandscape();
    if (vl === 'cw') {
      return {
        x: ((event.clientY - rect.top) / rect.height) * GRAPH_WIDTH,
        y: ((rect.right - event.clientX) / rect.width) * GRAPH_HEIGHT,
      };
    }
    if (vl === 'ccw') {
      return {
        x: ((rect.bottom - event.clientY) / rect.height) * GRAPH_WIDTH,
        y: ((event.clientX - rect.left) / rect.width) * GRAPH_HEIGHT,
      };
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * GRAPH_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * GRAPH_HEIGHT,
    };
  };

  const onSketchPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawMode || event.button !== 0) return;
    const pt = toGraphPoint(event);
    if (!pt) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveStrokeState({ map, stroke: { id: nextSketchStrokeId++, color: penColor, points: [pt] } });
  };

  const onSketchPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawMode || !activeStroke) return;
    const pt = toGraphPoint(event);
    if (!pt) return;
    const last = activeStroke.points[activeStroke.points.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 3) return;
    setActiveStrokeState((prev) => (prev && prev.map === map
      ? { map, stroke: { ...prev.stroke, points: [...prev.stroke.points, pt] } }
      : null));
  };

  const commitActiveStroke = () => {
    if (!activeStroke) return;
    const completed = activeStroke;
    setActiveStrokeState(null);
    updateStrokes((prev) => [...prev, completed]);
  };

  const hoveredNextId = !drawMode && hoveredId && reachable.has(hoveredId) ? hoveredId : null;
  const nodes = useMemo(
    () => Object.values(map.nodes).sort((a, b) => a.floor - b.floor || a.col - b.col),
    [map],
  );
  const baseEdges = useMemo(
    () => nodes.flatMap((from) => from.next.map((nextId) => {
      const to = map.nodes[nextId];
      const start = yAt(floorCount, from.floor) - NODE_HALF_HEIGHT;
      const endBase = yAt(floorCount, to.floor) + NODE_HALF_HEIGHT;
      const makeD = (endOffset: number) => {
        const end = endBase + endOffset;
        const mid = (start + end) / 2;
        return `M ${x(from)} ${start} C ${x(from)} ${mid}, ${x(to)} ${mid}, ${x(to)} ${end}`;
      };
      return {
        id: `${from.id}>${to.id}`,
        fromId: from.id,
        toId: nextId,
        dDefault: makeD(0),
        dPreview: makeD(2),
        dNext: makeD(5),
      };
    })),
    [nodes, map, floorCount],
  );
  const edges = useMemo(() => baseEdges.map((edge) => {
    const isTaken = taken.has(edge.id);
    const isNext = edge.fromId === current.id && reachable.has(edge.toId);
    const isReachableEdge = forwardReachable.has(edge.fromId) && forwardReachable.has(edge.toId);
    const isPreview = !isTaken && previewEdgeIds.has(edge.id);
    const style = isTaken
      ? 'taken'
      : isNext
        ? 'next'
        : isPreview
          ? 'preview'
          : isReachableEdge
            ? 'future'
            : 'unreachable';
    const focus = isNext && hoveredNextId === edge.toId;
    const dim = isNext && hoveredNextId !== null && hoveredNextId !== edge.toId;
    return {
      id: edge.id,
      style,
      focus,
      dim,
      moving: edge.fromId === current.id && moving?.id === edge.toId,
      d: style === 'next' ? edge.dNext : style === 'preview' ? edge.dPreview : edge.dDefault,
    };
  }), [baseEdges, taken, current.id, reachable, forwardReachable, previewEdgeIds, hoveredNextId, moving?.id]);

  return (
    <main className={`rm-wrap${infoOpen ? ' rm-wrap--sidebar' : ''}`} data-team={run.loadoutId ?? 'balanced'} aria-label="分岐マップ"
      onKeyDown={(event) => {
        if (!onClose) return;
        if (event.key === 'Escape') {
          event.stopPropagation();
          event.nativeEvent.stopPropagation();
          playSound('uiCancel');
          onClose();
        }
        if (event.key === 'Tab') {
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
            .filter((button) => !button.closest('[hidden]'));
          const first = buttons[0];
          const last = buttons.at(-1);
          if (event.shiftKey ? event.target === first : event.target === last) {
            event.preventDefault();
            (event.shiftKey ? last : first)?.focus();
          }
        }
      }}>
      {Object.entries(NODE_INFO).map(([kind, content]) => (
        <span hidden key={kind} id={`${infoId}-${kind}`}>{content.detail} {content.reward}</span>
      ))}
      <section className="rm-panel rm-map-panel">
        <header className="rm-head">
          <h2 className="rm-label">{run.tutorial ? 'TUTORIAL // 訓練ルートマップ'
            : run.act === 3 ? 'ACT 03 // ZERO CORE · 零域中枢'
            : run.act === 2 ? 'ACT 02 // DEEP NETWORK · 深層ネットワーク' : 'ACT 01 // ルートマップ'}</h2>
          <strong className="rm-floor">FLOOR {current.floor + 1} / {run.map.floorCount}</strong>
          <button
            type="button"
            className={`db-btn db-btn--ghost rm-draw-toggle${drawMode ? ' rm-draw-toggle--on' : ''}`}
            aria-pressed={drawMode}
            disabled={moving !== null}
            title="マップ上に攻略予定ルートをフリーハンドで描けます"
            onClick={() => {
              playSound('uiTab');
              clearPanState();
              setDrawMode((prev) => !prev);
            }}
          >
            <GameIcon name="pencil" /> {drawMode ? '描画終了' : '線を描く'}
          </button>
          {!drawMode && strokes.length > 0 && (
            <button
              type="button"
              className="db-btn db-btn--ghost"
              title="マップに描いた攻略線をすべて消します"
              onClick={() => {
                playSound('uiCancel');
                updateStrokes(() => []);
              }}
            >
              線を消す ({strokes.length})
            </button>
          )}
          <button type="button" className="db-btn db-btn--ghost" onClick={() => { playSound('uiTab'); reveal(current.floor); }}>
            <GameIcon name="target" /> 現在地へ戻る
          </button>
          <button type="button" className="db-btn db-btn--ghost" aria-expanded={infoOpen} aria-controls={infoId}
            onClick={() => { playSound('uiTab'); setInfoOpen(!infoOpen); }}>
            {infoOpen ? '詳細をたたむ' : '詳細を開く'}
          </button>
          {canChoose && (
            <button type="button" className="db-btn db-btn--ghost rm-inspect-toggle"
              aria-pressed={inspectOnly} disabled={moving !== null || drawMode}
              onClick={() => {
                playSound('uiTab');
                setInspectOnly(!inspectOnly);
                if (!inspectOnly) setInfoOpen(true);
              }}>
              詳細モード
            </button>
          )}
          {onClose && <button ref={closeRef} type="button" className="db-btn db-btn--ghost" onClick={() => { playSound('uiCancel'); onClose(); }}>閉じる</button>}
        </header>

        {drawMode && (
          <div className="rm-drawbar" role="toolbar" aria-label="攻略ルート線の描画ツール">
            <span className="rm-drawbar__hint"><GameIcon name="pencil" /> マップ上をドラッグして攻略ルートを描けます（マス移動は描画終了後）</span>
            <div className="rm-drawbar__colors" role="radiogroup" aria-label="ペンの色">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={penColor === c.hex}
                  aria-label={c.label}
                  title={c.label}
                  className={`rm-pen-dot${penColor === c.hex ? ' rm-pen-dot--active' : ''}`}
                  style={{ '--pen': c.hex } as CSSProperties}
                  onClick={() => {
                    playSound('click');
                    setPenColor(c.hex);
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="db-btn db-btn--ghost rm-drawbar__btn"
              disabled={strokes.length === 0}
              onClick={() => {
                playSound('uiCancel');
                updateStrokes((prev) => prev.slice(0, -1));
              }}
            >
              ↩ 1本戻す
            </button>
            <button
              type="button"
              className="db-btn db-btn--ghost rm-drawbar__btn"
              disabled={strokes.length === 0}
              onClick={() => {
                playSound('uiCancel');
                updateStrokes(() => []);
              }}
            >
              全消去
            </button>
            <button
              type="button"
              className="db-btn rm-drawbar__done"
              onClick={() => {
                playSound('uiTab');
                setDrawMode(false);
              }}
            >
              完了
            </button>
          </div>
        )}

        {run.tutorial && !readOnly && (
          <TutorialSlideGuide
            guideKey={`map:${current.id}`}
            deck={getTutorialMapSlides(getNextNodes(run)[0]?.kind, MAP_TOTAL_FLOORS)}
          />
        )}
        <details className="rm-boss-brief">
          <summary onClick={() => playSound('uiTab')}><GameIcon name={boss.icon} /> {bossDisplayName(boss.id)}</summary>
          <p className="rm-boss-brief__body">
            {hasEnemyArtwork(boss.id, run.loadoutId, run.securityLevel) ? (
              <EnemyArtwork defId={boss.id} compact loadoutId={run.loadoutId} securityLevel={run.securityLevel} />
            ) : (
              <BossCore id={boss.id} />
            )}
            <span>{BOSS_BRIEFINGS[boss.id] ?? NODE_INFO.boss.detail}</span>
          </p>
        </details>
        <div className="rm-overview">
          <ol className="rm-progress" aria-label="全階層の進捗">
            {floors.map((floor) => (
              <li key={floor}>
                <button type="button" aria-current={floor === current.floor ? 'step' : undefined}
                  className={floor < current.floor ? 'rm-progress__passed' : undefined}
                  aria-label={`${floor + 1}階層 ${FLOOR_LABELS[floorLabel(floor)]}を表示`}
                  onClick={() => { playSound('uiTab'); reveal(floor); }}>{floor + 1}</button>
              </li>
            ))}
          </ol>
          <span className="rm-direction">↕ 上の階層番号 / ホイール・ドラッグで移動 · {floorCount}Fがボス</span>
        </div>

        <div
          className={`rm-box${isDragging ? ' rm-box--dragging' : ''}${drawMode ? ' rm-box--drawing' : ''}`}
          ref={boxRef}
          aria-label="階層マップ"
          onPointerDown={onMapPointerDown}
          onPointerMove={onMapPointerMove}
          onPointerUp={endMapPan}
          onPointerCancel={endMapPan}
          onClickCapture={onMapClickCapture}
        >
          <div className="rm-graph" style={{ height: GRAPH_HEIGHT }}>
            <div className="rm-depth-stage" aria-hidden="true" />
            {floors.map((floor) => (
              <div
                key={floor}
                className={`rm-band${floor === current.floor ? ' rm-band--current' : canChoose && floor === current.floor + 1 ? ' rm-band--next' : ''}`}
                style={{ top: y(floor) - ROW_HEIGHT / 2, height: ROW_HEIGHT }}
                aria-hidden="true"
              >
                <span><strong>{String(floor + 1).padStart(2, '0')}</strong>{FLOOR_LABELS[floorLabel(floor)]}</span>
              </div>
            ))}
            <svg className="rm-edges" viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <marker id={arrowId} viewBox="0 0 10 10" refX="8.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto-start-reverse">
                  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#34f5a8" />
                </marker>
                <marker id={focusArrowId} viewBox="0 0 10 10" refX="8.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" orient="auto-start-reverse">
                  <path d="M 0.8 1.2 L 9.4 5 L 0.8 8.8 z" fill="#e6fff7" />
                </marker>
                <marker id={previewArrowId} viewBox="0 0 10 10" refX="8.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
                  <path d="M 1 2 L 8.5 5 L 1 8 z" fill="#7dd3fc" />
                </marker>
              </defs>
              <g className="rm-edges__shadow" transform="translate(0, 7)">
                {edges.filter((edge) => edge.style !== 'unreachable').map(({ id, d, style, dim }) => (
                  <path
                    key={`sh-${id}`}
                    className={style === 'next' ? (dim ? 'rm-edges__shadow--dim' : 'rm-edges__shadow--next') : undefined}
                    d={d}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </g>
              {(['unreachable', 'future', 'taken', 'preview', 'next'] as const).map((style) => (
                <g key={style} className={`rm-edge--${style}`}>
                  {edges.filter((edge) => edge.style === style).map(({ id, d, focus, dim, moving: active }) => (
                    <path
                      key={id}
                      className={[active && 'rm-edge--moving', focus && 'rm-edge--focus', dim && 'rm-edge--dim'].filter(Boolean).join(' ') || undefined}
                      d={d}
                      vectorEffect="non-scaling-stroke"
                      markerEnd={style === 'next'
                        ? `url(#${focus ? focusArrowId : arrowId})`
                        : style === 'preview'
                          ? `url(#${previewArrowId})`
                          : undefined}
                    />
                  ))}
                </g>
              ))}
            </svg>
            {nodes.map((node) => {
              const status = statusOf(node.id);
              const unreachableNode = status === 'future' && !forwardReachable.has(node.id);
              const dimmedNext = status === 'next' && hoveredNextId !== null && hoveredNextId !== node.id;
              const { icon, label } = NODE_INFO[node.kind];
              const specifics = nodeDetail(node);
              return (
                <button key={node.id} type="button"
                  className={`rm-node rm-node--${node.kind} rm-node--${status}${unreachableNode ? ' rm-node--unreachable' : ''}${dimmedNext ? ' rm-node--dim' : ''}${selected.id === node.id ? ' rm-node--inspected' : ''}${moving?.id === node.id ? ' rm-node--moving' : ''}`}
                  style={{ left: `${x(node) / GRAPH_WIDTH * 100}%`, top: y(node.floor) }}
                  aria-current={status === 'current' ? 'location' : undefined}
                  aria-disabled={moving || drawMode ? true : undefined}
                  aria-label={`${node.floor + 1}階層 ${label} ${STATUS[status]} ${specifics}${inspectOnly ? ' · 詳細を表示' : ''}`.trim()}
                  aria-describedby={`${infoId}-${node.kind}`}
                  onPointerEnter={(event) => {
                    if (drawMode || event.pointerType !== 'mouse' || moveLocked.current) return;
                    setHoveredId(node.id);
                    setSelectedId(node.id);
                  }}
                  onPointerLeave={() => {
                    if (!drawMode) setHoveredId(null);
                  }}
                  onFocus={() => {
                    if (drawMode || moveLocked.current) return;
                    setHoveredId(node.id);
                    setSelectedId(node.id);
                  }}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => activateNode(node.id)}>
                  <span className="rm-node__type"><GameIcon name={icon} />{label}</span>
                  <span className="rm-node__status">
                    {status === 'current' && <GameIcon name="target" />}
                    {status === 'visited' && <GameIcon name="check" />}
                    {status === 'next' && <span aria-hidden="true">▲</span>}
                    {STATUS[status]}
                  </span>
                </button>
              );
            })}
            <svg
              ref={sketchSvgRef}
              className={`rm-sketch${drawMode ? ' rm-sketch--active' : ''}`}
              viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
              preserveAspectRatio="none"
              aria-hidden={!drawMode}
              onPointerDown={onSketchPointerDown}
              onPointerMove={onSketchPointerMove}
              onPointerUp={commitActiveStroke}
              onPointerCancel={commitActiveStroke}
            >
              {strokes.map((stroke) => (
                <path
                  key={stroke.id}
                  d={strokeToPath(stroke.points)}
                  stroke={stroke.color}
                  className="rm-sketch__line"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {activeStroke && (
                <path
                  d={strokeToPath(activeStroke.points)}
                  stroke={activeStroke.color}
                  className="rm-sketch__line"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
          </div>
        </div>

        {!infoOpen && hoveredId && !drawMode && (
          <div className="rm-peek">
            <strong>{inspected.floor + 1}階層 · {info.label}{detail ? ` · ${detail}` : ''}</strong>
            <span>{info.detail} {info.reward}</span>
          </div>
        )}
        <footer className="rm-footer">
          {moveError ? (
            <span className="rm-move-error" role="alert">移動できませんでした。選択可能なマスをもう一度選んでください。</span>
          ) : (
            <span role="status">{moving ? '接続中…' : drawMode ? '描画モード中 · ドラッグで攻略線を描けます（右上の「完了」で移動に戻る）' : inspectOnly ? '詳細モード中 · タップで確認。移動するにはモードを解除' :
              canChoose ? '左ドラッグでマップ移動 · 光っている「選択可能」マスを1回選ぶと移動' : onClose ? '閲覧モード · 左ドラッグでマップ移動' : '左ドラッグでマップ移動 · ノードにカーソルを合わせると詳細を表示'}</span>
          )}
          <ul className="rm-legend" aria-label="マップの凡例">
            <li><GameIcon name="target" /> 現在地</li>
            <li className="rm-legend--next">次のルート</li>
            <li className="rm-legend--taken"><GameIcon name="check" /> 通過済み</li>
            <li className="rm-legend--future">到達可能</li>
          </ul>
        </footer>
      </section>

      <aside className="rm-side" hidden={!infoOpen}>
        <section className="rm-panel rm-info" id={infoId} hidden={!infoOpen} aria-label="ノード詳細">
          <h2 className="rm-label">ノード詳細</h2>
          <div className="rm-focus">
            <span className={`rm-badge rm-badge--${statusOf(inspected.id)}`}>{STATUS[statusOf(inspected.id)]} · {inspected.floor + 1}階層</span>
            <h3 className="rm-focus__name"><GameIcon name={info.icon} />{info.label}</h3>
            {detail && <p className="rm-focus__detail">{detail}</p>}
            <p>{info.detail}</p>
            <h4>報酬・メリット</h4>
            <p>{info.reward}</p>
          </div>
        </section>
      </aside>
    </main>
  );
}
