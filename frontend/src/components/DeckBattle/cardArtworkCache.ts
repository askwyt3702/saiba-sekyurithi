// カードイラスト画像の検索・事前デコードキャッシュ。
// 一覧・報酬ドラフト・カード即チューニングを開いた直後の一時的な黒抜けを防ぐ。

const CARD_ART_MODULES = import.meta.glob<string>('../../assets/cards/*.{webp,jpg,png}', {
  eager: true,
  import: 'default',
});

const CARD_ART_BY_ID: Record<string, string> = {};
for (const [filePath, url] of Object.entries(CARD_ART_MODULES)) {
  const match = /\/([^/]+)\.(?:webp|jpg|png)$/i.exec(filePath);
  if (match) CARD_ART_BY_ID[match[1]] = url;
}

const cardArtDecoded = new Set<string>();
const cardArtInflight = new Set<string>();

export function getCardArtUrl(defId: string, branchId?: string): string | undefined {
  return (branchId && CARD_ART_BY_ID[branchId]) || CARD_ART_BY_ID[defId];
}

export function isCardArtDecoded(url: string): boolean {
  return cardArtDecoded.has(url);
}

export function markCardArtDecoded(url: string): void {
  cardArtDecoded.add(url);
}

/** 指定したカードID群のイラストを事前に取得・デコードし、一覧・報酬・チューニング画面での一時的な黒抜けを防ぐ */
export function preloadCardArtwork(ids: readonly (string | undefined | null)[]): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const id of ids) {
    if (!id) continue;
    const url = CARD_ART_BY_ID[id];
    if (!url || cardArtDecoded.has(url) || cardArtInflight.has(url)) continue;
    cardArtInflight.add(url);
    const img = new Image();
    img.decoding = 'sync';
    img.src = url;
    const done = () => {
      cardArtInflight.delete(url);
      if (img.naturalWidth > 0) cardArtDecoded.add(url);
    };
    if (typeof img.decode === 'function') {
      void img.decode().then(done, () => {
        if (img.complete) done();
        else {
          img.onload = done;
          img.onerror = done;
        }
      });
    } else {
      img.onload = done;
      img.onerror = done;
    }
  }
}
