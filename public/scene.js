import { viewDistance } from './engine.js';

const tau = Math.PI * 2;
const wallColors = ['#9c4260', '#743753', '#bd655e', '#873e59', '#aa5263'];
const shadeColors = ['#653149', '#522c49', '#77374b', '#5d304b', '#67304b'];
const patterns = ['#62c4ae', '#efaa63', '#db6375'];
const stars = Array.from({ length: 44 }, (_, i) => [
  ((i * 41 + 23) % 127) / 127, ((i * 37 + 17) % 109) / 109 * 0.54, i % 5 === 0 ? 1.4 : 0.65,
]);

export function createScene(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let sky;
  let ground;
  let glow;
  let sideFade;
  let horizon;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    w = bounds.width;
    h = bounds.height;
    canvas.width = Math.round(w * pixelRatio);
    canvas.height = Math.round(h * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    horizon = h * 0.52;
    sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#221d46');
    sky.addColorStop(0.52, '#86466a');
    sky.addColorStop(1, '#ffa66d');
    ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, '#955064');
    ground.addColorStop(1, '#302636');
    glow = ctx.createRadialGradient(w * 0.51, horizon * 0.76, 4, w * 0.51, horizon * 0.76, h * 0.38);
    glow.addColorStop(0, '#ffcb7c80');
    glow.addColorStop(1, '#ffaf7300');
    sideFade = ctx.createLinearGradient(0, 0, w, 0);
    sideFade.addColorStop(0, '#25152e85');
    sideFade.addColorStop(0.36, '#25152e00');
    sideFade.addColorStop(0.64, '#25152e00');
    sideFade.addColorStop(1, '#25152e85');
  }

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function polygon(points, color) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ellipse(x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function arch(x, base, width, height, color) {
    const top = base - height;
    ctx.beginPath();
    ctx.moveTo(x - width / 2, base);
    ctx.lineTo(x - width / 2, top + height * 0.38);
    ctx.quadraticCurveTo(x - width / 2, top + height * 0.17, x, top);
    ctx.quadraticCurveTo(x + width / 2, top + height * 0.17, x + width / 2, top + height * 0.38);
    ctx.lineTo(x + width / 2, base);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function project(lane, depth) {
    const progress = Math.max(0, Math.min(1.16, 1 - depth / viewDistance));
    const scale = 0.021 + 0.979 * progress ** 2.1;
    return { x: w * 0.5 + lane * w * 0.26 * scale, y: horizon + h * 0.39 * scale, scale };
  }

  function skyline() {
    rect(0, 0, w, horizon + 1, sky);
    rect(0, 0, w, horizon, glow);
    for (const [x, y, size] of stars) ellipse(x * w, y * h, size, size, '#ffeac2a6');
    const sunX = w * 0.51;
    const sunY = horizon * 0.67;
    const radius = h * 0.089;
    ellipse(sunX, sunY, radius, radius, '#ffcf86');
    for (let i = 0; i < 26; i++) {
      const x = i * w / 25;
      const height = h * (0.027 + ((i * 71) % 9) * 0.0065);
      const width = w / 24;
      rect(x, horizon - height, width + 1, height + 2, '#834660');
      if (i % 4 === 0) {
        ellipse(x + width * 0.5, horizon - height, width * 0.45, height * 0.63, '#834660');
        rect(x + width * 0.47, horizon - height * 1.83, 2, height * 0.27, '#834660');
      }
    }
  }

  function street(distance) {
    rect(0, horizon, w, h - horizon, ground);
    const far = project(1.56, viewDistance);
    const near = project(1.56, -21);
    polygon([[w - far.x, far.y], [far.x, far.y], [near.x, h], [w - near.x, h]], '#95605b');
    for (let i = 12; i >= 0; i--) {
      const depth = i * 11 - distance % 11;
      const a = project(1.53, depth);
      const b = project(1.53, depth + 5.3);
      polygon([[w - b.x, b.y], [b.x, b.y], [a.x, a.y], [w - a.x, a.y]], '#ffc48616');
    }
    for (const lane of [-1.52, -0.5, 0.5, 1.52]) {
      const a = project(lane, viewDistance);
      const b = project(lane, -18);
      const half = Math.abs(lane) > 1 ? 4 : 1.4;
      polygon([[a.x, a.y], [b.x + half, b.y], [b.x - half, b.y]], Math.abs(lane) > 1 ? '#fdb779' : '#f0b1808c');
    }
  }

  function building(side, depth, n) {
    const { x, y, scale } = project(side * 1.67, depth);
    const bw = w * (0.18 + n % 3 * 0.035) * scale + 9;
    const bh = h * (0.37 + (n * 7 % 5) * 0.068) * scale + 11;
    const roof = y - bh;
    const outer = x + side * bw;
    const bevel = Math.min(27, bw * 0.23);
    const left = Math.min(x, outer);
    rect(left, roof, bw, bh, wallColors[n % wallColors.length]);
    polygon([[x, roof], [x - side * bevel, roof + bh * 0.125], [x - side * bevel, y - bh * 0.08], [x, y]], shadeColors[n % shadeColors.length]);
    rect(left - 2, roof + bh * 0.1, bw + 4, Math.max(1, bh * 0.037), '#e08c74');
    for (let k = 0; k < 5; k++) rect(left + k * bw / 5, roof - bh * 0.075, bw * 0.1, bh * 0.085, wallColors[n % wallColors.length]);
    const center = x + side * bw * 0.43;
    arch(center, y, bw * 0.49, bh * 0.46, '#472840');
    arch(center, y, bw * 0.37, bh * 0.4, n % 2 ? '#7a5258' : '#62515d');
    for (const offset of [0.23, 0.61]) {
      arch(x + side * bw * offset, roof + bh * 0.39, bw * 0.18, bh * 0.17, '#512d49');
      arch(x + side * bw * offset, roof + bh * 0.38, bw * 0.1, bh * 0.12, '#ffc073');
    }
    if (scale > 0.18) {
      const awning = roof + bh * 0.58;
      for (let stripe = 0; stripe < 6; stripe++) {
        const anchor = left + bw * (0.07 + stripe * 0.145);
        polygon([[anchor, awning], [anchor + bw * 0.145, awning],
          [anchor + bw * 0.166, awning + bh * 0.14], [anchor - bw * 0.025, awning + bh * 0.14]],
        stripe % 2 ? '#f7bc85' : patterns[n % patterns.length]);
      }
      ellipse(x - side * bevel * 0.55, roof + bh * 0.51, bw * 0.035, bh * 0.047, '#ffd18b');
    }
  }

  function bunting() {
    const y = h * 0.145;
    const sag = h * 0.092;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(w / 2, y + sag * 2, w, y);
    ctx.strokeStyle = '#352039b0';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16;
      const x = t * w;
      const base = y + 4 * sag * t * (1 - t);
      const span = Math.min(15, w / 43);
      polygon([[x - span, base - 2], [x + span, base], [x + 2, base + h * 0.031]], patterns[i % 3]);
    }
  }

  function drawObject(object, depth, time) {
    if (depth < -8 || depth > viewDistance || (object.passed && object.type === 'coin')) return;
    if (object.type === 'gate') {
      for (const lane of [-1, 0, 1]) {
        const { x, y, scale } = project(lane, depth);
        const width = w * 0.22 * scale;
        const height = h * 0.32 * scale;
        arch(x, y, width, height, '#ffd480');
        arch(x, y + 1, width * 0.85, height * 0.9, '#48314a');
        arch(x, y, width * 0.73, height * 0.77, '#80675a');
        ellipse(x, y - height * 0.79, Math.max(1, width * 0.04), Math.max(1, width * 0.04), '#a0f2d6');
      }
      return;
    }

    const { x, y, scale } = project(object.lane, depth);
    const unit = Math.min(w * 0.175, h * 0.2) * scale;
    if (object.type === 'coin') {
      const spin = 0.52 + 0.48 * Math.abs(Math.sin(time * 7 + object.at));
      const center = y - unit * 0.51;
      ellipse(x, center, unit * 0.31 * spin, unit * 0.31, '#fff0a8');
      ellipse(x, center, unit * 0.24 * spin, unit * 0.24, '#f8ac46');
      polygon([[x, center - unit * 0.15], [x + unit * 0.1 * spin, center], [x, center + unit * 0.15],
        [x - unit * 0.1 * spin, center]], '#ffe598');
      return;
    }

    const half = unit * 0.51;
    const height = unit * 0.81;
    ellipse(x, y, half * 1.1, unit * 0.17, '#24192c63');
    if (object.type === 'crate') {
      rect(x - half, y - height, half * 2, height, '#9b553d');
      polygon([[x - half, y - height], [x - half + unit * 0.12, y - height - unit * 0.14],
        [x + half + unit * 0.12, y - height - unit * 0.14], [x + half, y - height]], '#ffd08c');
      rect(x - half, y - height, half * 2, unit * 0.097, '#e9a970');
      rect(x - half, y - unit * 0.1, half * 2, unit * 0.1, '#e9a970');
      polygon([[x - half, y - unit * 0.12], [x - half, y - unit * 0.26],
        [x + half, y - height + unit * 0.07], [x + half, y - height + unit * 0.21]], '#d99262');
    } else {
      rect(x - half, y - height * 1.8, unit * 0.11, height * 1.8, '#ffe3a9');
      rect(x + half - unit * 0.11, y - height * 1.8, unit * 0.11, height * 1.8, '#ffe3a9');
      for (let i = 0; i < 6; i++) {
        rect(x - half + i * unit * 0.17, y - height * 1.8, unit * 0.17, unit * 0.24, i % 2 ? '#f2ab60' : '#aa4261');
      }
    }
  }

  function character(runner, time, moving) {
    const { x, y } = project(runner.position, 0);
    const s = Math.min(h / 480, w / 380) * 1.02;
    const stride = moving ? Math.sin(time * 20) * 7 : 1;
    const lift = runner.jump ? Math.sin(Math.PI * runner.jump / 0.74) * 62 : 0;
    ellipse(x, y + 4 * s, 24 * s, 7 * s, '#24172d79');
    ctx.save();
    ctx.translate(x, y - lift * s);
    ctx.scale(s, s * (runner.slide ? 0.51 : 1));
    ellipse(-9, -9 + stride * 0.42, 6.5, 14, '#31304a');
    ellipse(9, -9 - stride * 0.42, 6.5, 14, '#31304a');
    ellipse(-10, -2 + stride * 0.42, 7, 4, '#efcc96');
    ellipse(10, -2 - stride * 0.42, 7, 4, '#efcc96');
    ellipse(-16, -30 - stride * 0.5, 6, 16, '#299b93');
    ellipse(16, -30 + stride * 0.5, 6, 16, '#299b93');
    ellipse(0, -31, 15, 20, '#6ee0c1');
    ellipse(0, -54, 13, 13, '#e79e72');
    ellipse(0, -59, 14, 11, '#34213a');
    polygon([[-13, -52], [13, -52], [11, -46], [-11, -46]], '#ffba58');
    polygon([[11, -51], [28, -47 + stride / 3], [26, -41 + stride / 3], [12, -47]], '#ffba58');
    ctx.beginPath();
    ctx.roundRect(-10, -43, 20, 22, 6);
    ctx.fillStyle = '#434263';
    ctx.fill();
    rect(-7, -34, 14, 3, '#ffcc75');
    ctx.restore();
  }

  return {
    resize,
    draw(runner, time, moving) {
      if (!w || !h) return;
      skyline();
      street(runner.distance);
      const segment = Math.floor(runner.distance / 19);
      for (let i = 6; i >= 0; i--) {
        const depth = i * 19 - runner.distance % 19;
        building(-1, depth, segment + i + 2);
        building(1, depth + 3.3, segment + i + 4);
      }
      bunting();
      rect(0, 0, w, h, sideFade);
      [...runner.objects].sort((a, b) => b.at - a.at)
        .forEach((object) => drawObject(object, object.at - runner.distance, time));
      character(runner, time, moving);
    },
  };
}
