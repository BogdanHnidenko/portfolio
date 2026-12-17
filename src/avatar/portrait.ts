import type { Gesture } from './gestures';

// Центри очей і нахили ліній повік для кожного малюнка.
const eyes: Record<Gesture, number[]> = {
  idle: [361,230,0.085,458,242,0.23],
  wave: [359,229,0.07,456,242,0.2],
  approve: [359,229,0.07,456,242,0.2],
  point: [358,230,0.07,456,242,0.2],
  think: [354,224,0.12,450,238,0.23],
  speak: [359,230,0.08,456,242,0.22],
  smile: [359,228,0.04,457,239,0.12],
  shrug: [357,222,0.06,454,235,0.2],
  bye: [467,222,-0.2,536,211,-0.13],
};

// Межі проходять через шию. У роздумах кисть повністю лишається на шарі тулуба.
const front = 'M260 -10H584V361L504 366L489 412L394 444L327 409L315 378H260Z';
const thinking = 'M260 -10H584V360L491 365L443 373L399 378L352 390L320 362H260Z'; // над пальцями
const back = 'M266 -10H580V375L495 354L389 315L340 290H266Z'; // над капюшоном у ракурсі зі спини
// Два шари трохи перекриваються під підборіддям.
const base = new Path2D('M0 0H887V1774H0Z');

/** Накладає повіку на око в точці, визначеній для поточної пози.
 * @param ctx Поверхня голови.
 * @param x Центр ока по горизонталі.
 * @param y Центр ока по вертикалі.
 * @param angle Нахил ока.
 * @param lid Частка закриття.
 * @param width Горизонтальний масштаб у профіль.
 */
function blinkEye(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, lid: number, width = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(width, 1);
  const edge = -15 + lid * 30; // траєкторія повіки
  const line = 'M-24 0 Q0 ' + edge + ' 24 1'; // вигин вій
  const skin = ctx.createLinearGradient(0, -10, 0, 9); // тінь повіки
  skin.addColorStop(0, '#883c26');
  skin.addColorStop(0.55, '#df8760');
  skin.addColorStop(1, '#fca877');
  ctx.fillStyle = skin;
  ctx.fill(new Path2D(line + 'Q0 -24 -24 0'));
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3c1913';
  ctx.stroke(new Path2D(line));
  ctx.restore();
}

/** Відображає рух губ на малюнку розмови.
 * @param ctx Поверхня голови.
 * @param amount Відкриття рота.
 */
function lips(ctx: CanvasRenderingContext2D, amount: number) {
  ctx.save();
  ctx.translate(391, 334);
  ctx.rotate(0.105);
  const gap = Math.round(amount * 13); // амплітуда нижньої губи
  ctx.fillStyle = '#f49472';
  ctx.fill(new Path2D('M-30 0Q0 '+(gap*2+12)+' 30 1Z'));
  ctx.fillStyle = '#48191a';
  ctx.fill(new Path2D('M-34 0Q0 -5 34 1Q0 '+(gap*2)+' -34 0'));
  if (gap > 5) {
    ctx.fillStyle = '#f3cfb7';
    ctx.fillRect(-16,-1,32,2);
  }
  ctx.restore();
}

export interface Pose {
  kind: Gesture;
  turn: number;
  tilt: number;
  breath: number;
  nod: number;
  lid: number;
  mouth: number;
}

/** Зберігає силует і положення рук. Окремо рухає голову та плечі.
 * @param ctx Прозора поверхня 887 × 1774.
 * @param image Завершений малюнок поточної пози.
 * @param pose Базові рухи персонажа.
 */
export function draw(ctx: CanvasRenderingContext2D, image: HTMLImageElement, pose: Pose) {
  const {kind, turn, tilt, nod, lid, mouth} = pose; // міміка та напрям
  const contour = kind === 'bye' ? back : kind === 'think' ? thinking : front; // контур голови
  const mask = new Path2D(contour); // обмеження поверхні
  const body = new Path2D(base); // перекриття на шиї запобігає розриву
  body.addPath(mask, new DOMMatrix().translate(0,-6));
  const rise = 5 * pose.breath; // легкий вдих
  ctx.clearRect(0,0,887,1774);
  ctx.drawImage(image,0,997,887,777,0,997,887,777);
  ctx.save();
  ctx.translate(0,-rise);
  ctx.save();
  ctx.clip(body,'evenodd');
  ctx.drawImage(image,0,0,887,1003,0,0,887,1003);
  ctx.restore();
  const pivot = kind === 'bye' ? 335 : 398; // основа шиї
  ctx.translate(409,pivot - tilt + nod * 0.8);
  ctx.rotate((turn * 0.025 + nod * 0.012) * (kind === 'think' ? 0.32 : 1));
  ctx.translate(-409,-pivot);
  ctx.clip(mask);
  ctx.drawImage(image,260,0,324,450,260,0,324,450);
  if (lid > 0) {
    const [x,y,a,u,v,b] = eyes[kind]; // обидві повіки рухаються разом
    blinkEye(ctx,x,y,a,lid);
    blinkEye(ctx,u,v,b,lid,kind === 'bye' ? 0.62 : 1);
  }
  if (kind === 'speak' && mouth > 0.04) lips(ctx,mouth);
  ctx.restore();
}
