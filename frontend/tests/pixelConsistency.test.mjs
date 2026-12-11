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

  const enemyArtwork = readFileSync(join(SRC_DIR, 'components/DeckBattle/EnemyArtwork.tsx'), 'utf8');
  assert.match(enemyArtwork, /scanner_tutorial[\s\S]*scanner_bot/, 'scanner_tutorial が scanner_bot 画像へ対応していること');

  const tutorialTs = readFileSync(join(SRC_DIR, 'game/deckbattle/tutorial.ts'), 'utf8');
  assert.equal(tutorialTs.includes('青い球'), false, 'tutorial.ts に旧UI文言「青い球」が残っていないこと');

  const deckCss = readFileSync(join(SRC_DIR, 'components/DeckBattle/DeckBattle.css'), 'utf8');
  const setupCss = readFileSync(join(SRC_DIR, 'components/DeckBattle/RunSetup.css'), 'utf8');
  const missionCss = readFileSync(join(SRC_DIR, 'components/MissionScreen/MissionScreen.css'), 'utf8');
  assert.match(deckCss, /\.db-fighter__human-img\s*\{[^}]*image-rendering:\s*pixelated/s);
  assert.match(setupCss, /\.db-setup-op__portrait img\s*\{[^}]*image-rendering:\s*pixelated/s);
  assert.match(missionCss, /\.ms-logo img\s*\{[^}]*image-rendering:\s*pixelated/s);
});
