import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const SRC_DIR = fileURLToPath(new URL('../src', import.meta.url));

function walk(dir, extFilter) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full, extFilter));
    else if (extFilter(full)) out.push(full);
  }
  return out;
}

function loadTsModule(relPath) {
  const src = readFileSync(join(SRC_DIR, relPath), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const mod = { exports: {} };
  runInNewContext('(function(module, exports) {' + outputText + '\n})', {})(mod, mod.exports);
  return mod.exports;
}

test('全レリック（tactical_processor含む）が固有の16x16ドット絵グリッドを持つ', () => {
  const {
    RELIC_SPRITES,
    RELIC_SPRITE_SIZE,
    RELIC_SPRITE_MATERIALS,
    RELIC_SPRITE_FLAT,
    relicSpriteRuns,
  } = loadTsModule('game/deckbattle/relicSprites.ts');

  assert.ok(RELIC_SPRITES.tactical_processor, 'tactical_processor の専用ドット絵が存在すること');
  assert.notEqual(
    RELIC_SPRITES.tactical_processor.join('\n'),
    RELIC_SPRITES.adaptive_filter.join('\n'),
    'tactical_processor が adaptive_filter の流用でないこと',
  );

  const validChars = new Set([
    '.',
    ...Object.keys(RELIC_SPRITE_MATERIALS),
    ...Object.keys(RELIC_SPRITE_FLAT),
  ]);

  for (const [id, grid] of Object.entries(RELIC_SPRITES)) {
    assert.equal(grid.length, RELIC_SPRITE_SIZE, `${id} は16行であること`);
    for (let y = 0; y < grid.length; y++) {
      assert.equal(grid[y].length, RELIC_SPRITE_SIZE, `${id} row ${y} は16文字であること`);
      for (const ch of grid[y]) {
        assert.ok(validChars.has(ch), `${id} row ${y} に未定義文字 "${ch}" が含まれないこと`);
      }
    }
    assert.ok(relicSpriteRuns(grid).length > 0, `${id} が空でないこと`);
  }
});

test('追加アイコン（音量・ペン・警告・ヒント）を含む全 GameIconName が 16x16 ドット絵グリッドを持つ', () => {
  const { GAME_ICON_NAMES } = loadTsModule('game/deckbattle/icons.ts');
  const { GAME_ICON_BITMAPS, GAME_ICON_GRID_SIZE, GAME_ICON_SHAPES } = loadTsModule(
    'components/GameIcon/gameIconShapes.ts',
  );
  assert.equal(GAME_ICON_GRID_SIZE, 16, 'GameIcon は 16x16 格子であること');
  for (const name of ['volumeOn', 'volumeOff', 'pencil', 'warning', 'hint']) {
    assert.ok(GAME_ICON_NAMES.includes(name), `${name} が GAME_ICON_NAMES にあること`);
  }
  for (const name of GAME_ICON_NAMES) {
    const bitmap = GAME_ICON_BITMAPS[name];
    assert.ok(Array.isArray(bitmap) && bitmap.length === 16, `${name} が 16 行のドット配列であること`);
    for (let y = 0; y < 16; y++) {
      assert.equal(bitmap[y].length, 16, `${name} row ${y} は 16 文字であること`);
      assert.match(bitmap[y], /^[.#]+$/, `${name} row ${y} は "." と "#" のみで構成されること`);
    }
    const nodes = GAME_ICON_SHAPES[name];
    assert.ok(Array.isArray(nodes) && nodes.length > 0, `${name} の図形定義が存在すること`);
    for (const [tag] of nodes) {
      assert.equal(tag, 'rect', `${name} は滑らかな曲線ではなく rect ドットのみで構成されること`);
    }
  }

  const gameIconTsx = readFileSync(join(SRC_DIR, 'components/GameIcon/GameIcon.tsx'), 'utf8');
  assert.match(gameIconTsx, /shapeRendering="crispEdges"/, 'GameIcon.tsx が crispEdges で描画すること');
});

test('UI本体（カード・HPバー・モーダル・ツールチップ・各画面）に斜体・斜め変形・ぼかし・角丸が残っていない', () => {
  const cssFiles = walk(SRC_DIR, (p) => p.endsWith('.css'));
  for (const f of cssFiles) {
    const content = readFileSync(f, 'utf8');
    assert.equal(/font-style\s*:\s*italic/i.test(content), false, `合成斜体が残っている: ${f}`);
    assert.equal(/skew[XY]?\s*\(/i.test(content), false, `斜め変形(skew)が残っている: ${f}`);
    assert.equal(/backdrop-filter\s*:\s*[^;]*blur/i.test(content), false, `すりガラスぼかしが残っている: ${f}`);
  }

  const zeroRadiusCssFiles = [
    'components/DeckBattle/CyberCard.css',
    'components/DeckBattle/BattleHealthBar.css',
    'components/DeckBattle/DialogFrame.css',
    'components/DeckBattle/TerminalTheme.css',
    'components/DeckBattle/GameTooltip.css',
    'components/DeckBattle/GameMenuModal.css',
    'components/DeckBattle/HowToPlayModal.css',
    'components/DeckBattle/ProtocolSwitch.css',
    'components/DeckBattle/ProtocolChoiceDialog.css',
    'components/DeckBattle/PrivilegePrompt.css',
    'components/DeckBattle/StatusBadge.css',
    'components/DeckBattle/StoryOverlay.css',
    'components/DeckBattle/Review.css',
    'components/DeckBattle/CardGrowth.css',
    'components/DeckBattle/CardUpgradePicker.css',
    'components/DeckBattle/RunSetup.css',
    'components/DeckBattle/RunMap.css',
    'components/DeckBattle/Act4Ending.css',
    'components/DeckBattle/GameOverSequence.css',
    'components/MissionScreen/MissionScreen.css',
    'components/StoryIntro/StoryIntro.css',
    'components/TitleScreen/TitleScreen.css',
    'index.css',
  ];
  const radiusRe = /border-radius\s*:\s*([^;]+);/g;
  for (const rel of zeroRadiusCssFiles) {
    const content = readFileSync(join(SRC_DIR, rel), 'utf8');
    for (const match of content.matchAll(radiusRe)) {
      const val = match[1].trim();
      assert.match(val, /^0(px)?(\s*!important)?$/, `${rel} に非ゼロの border-radius (${val}) が残っている`);
    }
  }

  const hpTsx = readFileSync(join(SRC_DIR, 'components/DeckBattle/BattleHealthBar.tsx'), 'utf8');
  assert.equal(hpTsx.includes('skewX('), false, 'BattleHealthBar.tsx に skewX が残っていないこと');
  assert.match(hpTsx, /shapeRendering="crispEdges"/, 'BattleHealthBar.tsx の盾アイコンが crispEdges であること');
});

test('ドット調の即効整合ルール（フォント漏れゼロ・OS絵文字ゼロ・チュートリアル敵/文言・pixelated指定）を維持する', () => {
  const cssFiles = walk(SRC_DIR, (p) => p.endsWith('.css'));
  const badFontRe = /system-ui|sans-serif|Apple Color Emoji|Segoe UI Emoji|Noto Color Emoji/i;
  for (const f of cssFiles) {
    const content = readFileSync(f, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      if (line.trim().startsWith('/*') || line.trim().startsWith('*')) continue;
      assert.equal(badFontRe.test(line), false, `非ドットフォント指定が残っている: ${f} -> ${line.trim()}`);
    }
  }

  const tsxFiles = walk(SRC_DIR, (p) => p.endsWith('.tsx'));
  const colorEmojiRe = /[🔊🔇💡✏⚠]/u;
  for (const f of tsxFiles) {
    const content = readFileSync(f, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      if (line.trim().startsWith('//')) continue;
      assert.equal(colorEmojiRe.test(line), false, `OS絵文字が残っている: ${f} -> ${line.trim()}`);
    }
  }

  const enemyArtworkMeta = readFileSync(join(SRC_DIR, 'components/DeckBattle/enemyArtworkMeta.ts'), 'utf8');
  assert.match(enemyArtworkMeta, /scanner_tutorial[\s\S]*scanner_bot/, 'scanner_tutorial が scanner_bot 画像へ対応していること');

  const tutorialTs = readFileSync(join(SRC_DIR, 'game/deckbattle/tutorial.ts'), 'utf8');
  assert.equal(tutorialTs.includes('青い球'), false, 'tutorial.ts に旧UI文言「青い球」が残っていないこと');

  const deckCss = readFileSync(join(SRC_DIR, 'components/DeckBattle/DeckBattle.css'), 'utf8');
  const setupCss = readFileSync(join(SRC_DIR, 'components/DeckBattle/RunSetup.css'), 'utf8');
  const missionCss = readFileSync(join(SRC_DIR, 'components/MissionScreen/MissionScreen.css'), 'utf8');
  assert.match(deckCss, /\.db-fighter__human-img\s*\{[^}]*image-rendering:\s*pixelated/s);
  assert.match(setupCss, /\.db-setup-op__portrait img\s*\{[^}]*image-rendering:\s*pixelated/s);
  assert.match(missionCss, /\.ms-logo img\s*\{[^}]*image-rendering:\s*pixelated/s);
});

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));

function parseWebpHeader(filePath) {
  const buf = readFileSync(filePath);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${filePath} は RIFF であること`);
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${filePath} は WEBP であること`);
  const firstChunk = buf.subarray(12, 16).toString('ascii');
  if (firstChunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (firstChunk === 'VP8X') {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height };
  }
  if (firstChunk === 'VP8 ') {
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  return { width: 0, height: 0 };
}

test('全アート素材（敵・BEAST・ORACLE・カード・全背景・マップSVG）が高画質WebP・整合形式で揃っている', () => {
  // 1. 敵スプライト（全件 高画質WebP）
  const enemyDir = join(SRC_DIR, 'assets/enemies');
  const enemyFiles = readdirSync(enemyDir).filter((f) => /\.(webp|png|jpg)$/i.test(f));
  assert.ok(enemyFiles.length >= 59, '敵アセットが59件以上あること');
  for (const fn of enemyFiles) {
    assert.ok(fn.endsWith('.webp'), `敵アセットはWebPであること: ${fn}`);
    const info = parseWebpHeader(join(enemyDir, fn));
    assert.ok(info.width >= 256 && info.height >= 256, `敵アセット ${fn} が高画質(${info.width}x${info.height})であること`);
  }

  // 2. カードイラスト（全件 高画質WebP）
  const cardDir = join(SRC_DIR, 'assets/cards');
  const cardFiles = readdirSync(cardDir).filter((f) => /\.(webp|png|jpg)$/i.test(f));
  assert.ok(cardFiles.length >= 218, 'カードアセットが218件以上あること');
  for (const fn of cardFiles) {
    assert.ok(fn.endsWith('.webp'), `カードイラストはWebPであること: ${fn}`);
    const info = parseWebpHeader(join(cardDir, fn));
    assert.ok(info.width >= 320 && info.height >= 180, `カードイラスト ${fn} が高画質(${info.width}x${info.height})であること`);
  }

  // 3. BEAST スプライト（全8件、高画質WebP）
  for (const fn of [
    'beast-idle.webp', 'beast-attack.webp', 'beast-guard.webp', 'beast-hurt.webp',
    'beast-crimson-idle.webp', 'beast-crimson-attack.webp', 'beast-crimson-guard.webp', 'beast-crimson-hurt.webp',
  ]) {
    const info = parseWebpHeader(join(SRC_DIR, 'assets', fn));
    assert.ok(info.width >= 256 && info.height >= 256, `${fn} が高画質WebPであること`);
  }

  // 4. ORACLE コア（高画質WebP）
  const oracleInfo = parseWebpHeader(join(SRC_DIR, 'assets/oracle-core.webp'));
  assert.ok(oracleInfo.width >= 256 && oracleInfo.height >= 256, 'oracle-core.webp が高画質WebPであること');

  // 5. 全フルスクリーン背景（高画質WebP）
  const backgrounds = [
    join(SRC_DIR, 'assets/battle-background.webp'),
    join(SRC_DIR, 'assets/battle-bg-early-2.webp'),
    join(SRC_DIR, 'assets/battle-bg-mid-1.webp'),
    join(SRC_DIR, 'assets/battle-bg-mid-2.webp'),
    join(SRC_DIR, 'assets/battle-bg-late-1.webp'),
    join(SRC_DIR, 'assets/battle-bg-late-2.webp'),
    join(SRC_DIR, 'assets/battle-bg-elite.webp'),
    join(SRC_DIR, 'assets/boss-background.webp'),
    join(SRC_DIR, 'assets/oracle-chamber-bg.webp'),
    join(PUBLIC_DIR, 'images/backgrounds/beast/beast_phase1.webp'),
    join(PUBLIC_DIR, 'images/backgrounds/beast/beast_phase2.webp'),
    join(PUBLIC_DIR, 'title-bg.webp'),
    join(PUBLIC_DIR, 'game-bg.webp'),
  ];
  for (const bgPath of backgrounds) {
    const info = parseWebpHeader(bgPath);
    assert.ok(info.width >= 800 && info.height >= 450, `${bgPath} が高画質WebP(${info.width}x${info.height})であること`);
  }

  // 6. マップ背景SVG 3種が存在すること
  for (const fn of ['map-bg-red.svg', 'map-bg-blue.svg', 'map-bg-virus.svg']) {
    const svg = readFileSync(join(SRC_DIR, 'assets', fn), 'utf8');
    assert.match(svg, /<svg\b/, `${fn} が有効なSVGであること`);
  }

  // 7. インラインアートSVGが crispEdges を持つこと
  for (const rel of [
    'components/DeckBattle/CardArtwork.tsx',
    'components/DeckBattle/EnemyArtwork.tsx',
    'components/DeckBattle/EndingCore.tsx',
    'components/DeckBattle/BeastAttackEffects.tsx',
    'components/Achievements/AchievementEmblem.tsx',
    'components/Achievements/AchievementComplete.tsx',
    'components/TitleScreen/TitleScreen.tsx',
  ]) {
    const tsx = readFileSync(join(SRC_DIR, rel), 'utf8');
    assert.match(tsx, /shapeRendering="crispEdges"/, `${rel} が crispEdges 指定を持つこと`);
  }

  // 8. 旧JPEG背景参照が残っていないこと
  const allSrcFiles = walk(SRC_DIR, (p) => /\.(ts|tsx|css)$/.test(p));
  for (const f of allSrcFiles) {
    const txt = readFileSync(f, 'utf8');
    assert.equal(/oracle-chamber-bg\.jpg|game-bg\.jpg/.test(txt), false, `旧JPEG参照が残っている: ${f}`);
  }
});
