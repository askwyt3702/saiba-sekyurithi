const LAST_FRAGMENT = 1.72;
const DISPERSE = 1.85;
export const BEAST_DISSOLVE_SECONDS = 3.5;

interface Fragment {
  left: number; top: number; width: number; height: number;
  x: number; y: number; when: number;
  radius: number; dx: number; dy: number; life: number; phase: number; color: string; star: boolean;
}

const palette = ['#fff4d0', '#ffe29a', '#fffdf3', '#ffc889', '#ffae76', '#ff7466'];

function makeFragments(pixels: ImageData, step: number): Fragment[] {
  const { width, height, data } = pixels;
  let seed = 0x061ab501;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const fragments: Fragment[] = [];
  for (let top = 0; top < height;) {
    const h = Math.min(height - top, Math.max(2, Math.round(step * (.8 + random() * .4))));
    for (let left = 0; left < width;) {
      const w = Math.min(width - left, Math.max(2, Math.round(step * (.54 + random() * .92))));
      // 断片の中で実際にアルファを持つ場所を選び、同じ断片だけを消す。
      const centerX = left + w * (.26 + random() * .48);
      const centerY = top + h * (.26 + random() * .48);
      let x = 0;
      let y = 0;
      let distance = Infinity;
      for (let py = top; py < top + h; py++) {
        for (let px = left; px < left + w; px++) {
          if (data[(py * width + px) * 4 + 3] < 32) continue;
          const d = (px - centerX) ** 2 + (py - centerY) ** 2;
          if (d < distance) { distance = d; x = px + .5; y = py + .5; }
        }
      }
      if (distance < Infinity) {
        const patch = (Math.sin(x * .066 + Math.cos(y * .071) * 2) * Math.cos(y * .052 - x * .031) + 1) / 2;
        const when = .4 + (.62 * patch + .38 * random()) * (LAST_FRAGMENT - .4);
        const star = random() < .065;
        fragments.push({
          left, top, width: w, height: h, x, y, when,
          radius: (star ? 1.55 : .48) + random() * (star ? 1.4 : .8),
          dx: (x / width - .5) * (27 + random() * 125) + (random() - .5) * 85,
          dy: -(32 + random() * 138), life: .76 + random() * .86,
          phase: random() * Math.PI * 2,
          color: palette[Math.floor(random() * (random() < .12 ? palette.length : 4))], star,
        });
      }
      left += w;
    }
    top += h;
  }
  return fragments.sort((a, b) => a.when - b.when);
}

function fit(image: HTMLImageElement, canvas: HTMLCanvasElement) {
  const viewport = canvas.getBoundingClientRect();
  const box = image.getBoundingClientRect();
  const scaleX = canvas.clientWidth / viewport.width;
  const scaleY = canvas.clientHeight / viewport.height;
  const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return {
    x: (box.left - viewport.left + (box.width - width) / 2) * scaleX,
    y: (box.top - viewport.top + (box.height - height) / 2) * scaleY,
    width: width * scaleX, height: height * scaleY,
  };
}

export function prepareBeastDissolve(image: HTMLImageElement, canvas: HTMLCanvasElement, light: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !image.naturalWidth) return;
  const body = document.createElement('canvas');
  const scale = Math.min(1, 375 / image.naturalWidth, 480 / image.naturalHeight);
  body.width = Math.round(image.naturalWidth * scale);
  body.height = Math.round(image.naturalHeight * scale);
  const ink = body.getContext('2d', { willReadFrequently: true });
  if (!ink) return;
  const imageStyle = getComputedStyle(image);
  const flip = imageStyle.scale.startsWith('-') ||
    (imageStyle.transform !== 'none' && new DOMMatrixReadOnly(imageStyle.transform).a < 0);
  if (flip) {
    ink.translate(body.width, 0);
    ink.scale(-1, 1);
  }
  ink.drawImage(image, 0, 0, body.width, body.height);
  ink.resetTransform();
  const fragments = makeFragments(ink.getImageData(0, 0, body.width, body.height), light ? 11 : 6);
  if (!fragments.length) return;
  const glow = document.createElement('canvas');
  glow.width = glow.height = 32;
  const glowInk = glow.getContext('2d');
  if (glowInk) {
    const wash = glowInk.createRadialGradient(16, 16, 0, 16, 16, 16);
    wash.addColorStop(0, '#fff7d6be');
    wash.addColorStop(.28, '#ffd48969');
    wash.addColorStop(1, '#ffaa5800');
    glowInk.fillStyle = wash;
    glowInk.fillRect(0, 0, 32, 32);
  }
  let erased = 0;
  let box = fit(image, canvas);
  let ratio = 1;

  const resize = () => {
    ratio = Math.min(window.devicePixelRatio || 1, light ? 1 : 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    box = fit(image, canvas);
  };
  resize();

  const draw = (time: number) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    while (erased < fragments.length && fragments[erased].when <= time) {
      const { left, top, width, height } = fragments[erased++];
      ink.clearRect(left, top, width, height);
    }

    if (time < LAST_FRAGMENT) {
      ctx.shadowBlur = light ? 0 : 13 * ratio;
      ctx.shadowColor = '#ffc370bb';
      ctx.filter = `brightness(${1.35 - Math.min(.3, time * .6)})`;
      ctx.drawImage(body, box.x, box.y, box.width, box.height);
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255, 217, 152, ${Math.min(.72, time * 1.35)})`;
      ctx.fillRect(box.x, box.y, box.width, box.height);
      ctx.globalCompositeOperation = 'source-over';
    }

    const unit = box.height / body.height;
    for (let i = 0; i < fragments.length; i++) {
      const fragment = fragments[i];
      const age = time - fragment.when;
      const imminent = age < 0 && age > -.23 && (fragment.star || i % 11 === 0);
      if (age < 0 && !imminent) continue;
      // 粒子だけの輪郭を一拍残し、その後位置・速度に差をつけて離す。
      const release = DISPERSE + Math.sin(fragment.phase) * .23;
      const travel = Math.max(0, time - release);
      const fade = Math.min(1 - travel / fragment.life, (BEAST_DISSOLVE_SECONDS - time) / .26);
      if (fade <= 0) continue;
      const drift = travel * (.32 + travel * .64);
      const x = box.x + fragment.x / body.width * box.width + fragment.dx * drift * unit;
      const y = box.y + fragment.y / body.height * box.height + fragment.dy * drift * unit;
      const radius = Math.max(.45, fragment.radius * unit);
      const shimmer = .77 + Math.sin(time * (6 + i % 8) + fragment.phase) * .21;
      ctx.globalAlpha = shimmer * Math.min(1, fade) * (imminent ? (age + .23) * 3 : 1);
      ctx.fillStyle = fragment.color;

      if (fragment.star) {
        if (!light) ctx.drawImage(glow, x - radius * 4, y - radius * 4, radius * 8, radius * 8);
        ctx.globalAlpha *= .62;
        ctx.fillRect(x - radius * 2, y - radius * .33, radius * 4, radius * .66);
        ctx.fillRect(x - radius * .33, y - radius * 2, radius * .66, radius * 4);
        if (!light && travel > .08) {
          ctx.strokeStyle = fragment.color;
          ctx.lineWidth = radius * .5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - fragment.dx * .085 * drift * unit, y - fragment.dy * .085 * drift * unit);
          ctx.stroke();
        }
        ctx.globalAlpha = Math.min(1, fade);
      }
      ctx.fillRect(x - radius * .5, y - radius * .5, radius, radius);
    }
    ctx.globalAlpha = 1;
  };

  return { draw, resize };
}
