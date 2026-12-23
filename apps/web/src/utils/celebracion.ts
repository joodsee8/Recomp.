const COLORES = ['#ffd23f', '#ff5c7a', '#3fd8ff', '#7CFC9A', '#ff9f43', '#b1abe6'];

let audioCtx: AudioContext | null = null;

function sonido(notas: number[]): void {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    notas.forEach((frecuencia, i) => {
      const osc = audioCtx!.createOscillator();
      const gain = audioCtx!.createGain();
      osc.type = 'square';
      osc.frequency.value = frecuencia;
      const inicio = audioCtx!.currentTime + i * 0.09;
      gain.gain.setValueAtTime(0.06, inicio);
      gain.gain.exponentialRampToValueAtTime(0.001, inicio + 0.18);
      osc.connect(gain).connect(audioCtx!.destination);
      osc.start(inicio);
      osc.stop(inicio + 0.2);
    });
  } catch {
    // sin audio, no pasa nada
  }
}

function confeti(cantidad: number): void {
  const canvas = document.createElement('canvas');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  const piezas = Array.from({ length: cantidad }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.3,
    vx: (Math.random() - 0.5) * 3,
    vy: 2.5 + Math.random() * 3.5,
    lado: 6 + Math.random() * 7,
    giro: Math.random() * Math.PI,
    vGiro: (Math.random() - 0.5) * 0.3,
    color: COLORES[Math.floor(Math.random() * COLORES.length)]
  }));
  const inicio = performance.now();
  function cuadro(ahora: number) {
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of piezas) {
      p.x += p.vx;
      p.y += p.vy;
      p.giro += p.vGiro;
      ctx!.save();
      ctx!.translate(p.x, p.y);
      ctx!.rotate(p.giro);
      ctx!.fillStyle = p.color;
      ctx!.fillRect(-p.lado / 2, -p.lado / 2, p.lado, p.lado * 0.6);
      ctx!.restore();
    }
    if (ahora - inicio < 2200) requestAnimationFrame(cuadro);
    else canvas.remove();
  }
  requestAnimationFrame(cuadro);
}

function xpFlotante(texto: string, retrasoMs: number): void {
  const chip = document.createElement('div');
  chip.textContent = texto;
  chip.style.cssText = [
    'position:fixed',
    'left:50%',
    'top:18%',
    'transform:translateX(-50%)',
    'z-index:10000',
    'pointer-events:none',
    'font-family:var(--font-display,monospace)',
    'font-weight:700',
    'font-size:1.15rem',
    'color:#1a0b2e',
    'background:#ffd23f',
    'border:3px solid #07041a',
    'border-radius:10px',
    'padding:6px 14px',
    'box-shadow:0 4px 0 #c98f00',
    'opacity:0',
    'transition:opacity .25s ease, transform 1.4s ease'
  ].join(';');
  document.body.appendChild(chip);
  window.setTimeout(() => {
    chip.style.opacity = '1';
    chip.style.transform = 'translateX(-50%) translateY(-46px)';
  }, retrasoMs);
  window.setTimeout(() => {
    chip.style.opacity = '0';
  }, retrasoMs + 1300);
  window.setTimeout(() => chip.remove(), retrasoMs + 1700);
}

export function celebrarXp(eventos: { xp: number; etiqueta: string }[], grande: boolean): void {
  if (eventos.length === 0) return;
  const total = eventos.reduce((s, e) => s + e.xp, 0);
  xpFlotante(`+${total} XP`, 0);
  eventos
    .filter((e) => e.etiqueta.startsWith('Misión') || e.etiqueta.startsWith('Jefe'))
    .slice(0, 2)
    .forEach((e, i) => xpFlotante(e.etiqueta, 450 * (i + 1)));
  sonido(grande ? [523, 659, 784, 1047] : [659, 880]);
  if (grande) confeti(140);
  else if (total >= 30) confeti(60);
  navigator.vibrate?.(grande ? [60, 40, 60, 40, 120] : 40);
}

export function celebrarCaja(etiqueta: string, xp: number): void {
  xpFlotante(`+${xp} XP`, 0);
  xpFlotante(etiqueta, 450);
  sonido([392, 523, 659, 784, 1047]);
  confeti(160);
  navigator.vibrate?.([60, 40, 60, 40, 120]);
}
