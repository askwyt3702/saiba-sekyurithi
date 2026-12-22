// オペレーターの選択バナー・戦闘スプライトの blob URL / デコード済み Image キャッシュと先読み。
import type { CardInstance, LoadoutId } from '../../game/deckbattle/types';
import { preloadCardArtwork } from './cardArtworkCache';
import operatorBalancedImg from '../../assets/operator-balanced.webp';
import operatorRedImg from '../../assets/operator-red.webp';
import operatorBlueImg from '../../assets/operator-blue.webp';
import operatorVirusImg from '../../assets/operator-virus.webp';
import operatorSelectBalancedImg from '../../assets/operator-select-balanced.webp';
import operatorSelectRedImg from '../../assets/operator-select-red.webp';
import operatorSelectBlueImg from '../../assets/operator-select-blue.webp';
import operatorSelectVirusImg from '../../assets/operator-select-virus.webp';

export const LOADOUT_PORTRAIT: Record<LoadoutId, string> = {
  balanced: operatorSelectBalancedImg,
  red_team: operatorSelectRedImg,
  blue_team: operatorSelectBlueImg,
  thermal_ops: operatorSelectVirusImg,
};

export const LOADOUT_IDLE_SRC: Record<LoadoutId, string> = {
  balanced: operatorBalancedImg,
  red_team: operatorRedImg,
  blue_team: operatorBlueImg,
  thermal_ops: operatorVirusImg,
};

// 連番スプライトをblob URL＋デコード済みImageとしてメモリ常駐させ、
// 開発サーバーのno-cache再検証やコマ切替時の再デコードによる一瞬の消失を完全に防ぐ
const spriteBlobUrlCache = new Map<string, string>();
const spriteDecodedCache = new Map<string, HTMLImageElement>();
const spritePreloadInflight = new Map<string, Promise<void>>();

export function resolveSpriteSrc(src: string): string {
  return spriteBlobUrlCache.get(src) ?? src;
}

export function isSpriteReady(src: string): boolean {
  const img = spriteDecodedCache.get(src);
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

export function preloadSpriteSrc(src: string): Promise<void> {
  if (isSpriteReady(src)) return Promise.resolve();
  const existing = spritePreloadInflight.get(src);
  if (existing) return existing;
  if (typeof window === 'undefined' || typeof Image === 'undefined') return Promise.resolve();

  const task = (async () => {
    let resolvedUrl = spriteBlobUrlCache.get(src) ?? src;
    let createdBlobUrl: string | null = null;
    if (
      !spriteBlobUrlCache.has(src) &&
      typeof fetch === 'function' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      try {
        const res = await fetch(src);
        if (res.ok) {
          const blob = await res.blob();
          createdBlobUrl = URL.createObjectURL(blob);
          resolvedUrl = createdBlobUrl;
        }
      } catch {
        // 取得に失敗した場合は元URLのままデコードする
      }
    }
    const img = new Image();
    img.decoding = 'sync';
    img.src = resolvedUrl;
    try {
      await img.decode();
    } catch {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
      }
    }
    if (img.naturalWidth > 0) {
      if (createdBlobUrl) spriteBlobUrlCache.set(src, createdBlobUrl);
      spriteDecodedCache.set(src, img);
    } else if (createdBlobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(createdBlobUrl);
    }
  })().finally(() => {
    spritePreloadInflight.delete(src);
  });

  spritePreloadInflight.set(src, task);
  return task;
}

/** タイトル待機中にキャラクター選択バナーと中断データの待機立ち絵・デッキ画像を先読みする */
export function preloadDeckBattleAssets(
  saved?: { run: { loadoutId: LoadoutId; deck: readonly CardInstance[] } } | null,
): void {
  for (const src of Object.values(LOADOUT_PORTRAIT)) {
    void preloadSpriteSrc(src);
  }
  if (saved?.run) {
    const idleSrc = LOADOUT_IDLE_SRC[saved.run.loadoutId];
    if (idleSrc) void preloadSpriteSrc(idleSrc);
    preloadCardArtwork(saved.run.deck.flatMap((c) => [c.defId, c.branchId]));
  }
}
