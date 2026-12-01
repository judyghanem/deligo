// Interactive "night city delivery network" backdrop (canvas).
// Zone pins connected by curved routes; glowing parcels travel along them.
// The cursor is a spotlight: nearby pins light up and link to it, parcels speed up.
// Pauses when the tab is hidden; draws a single still frame for reduced motion.
import { useEffect, useRef } from 'react';

type Node = { x: number; y: number; r: number; pulse: number };
type Route = { a: number; b: number; cx: number; cy: number };
type Parcel = { route: number; t: number; speed: number; color: string; dir: 1 | -1 };

const PARCEL_COLORS = ['#2DD4BF', '#FF7A8E', '#FFC23D', '#C4B5FD', '#93C5FD'];

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function DeliveryNetwork({ className, density = 1 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let nodes: Node[] = [];
    let routes: Route[] = [];
    let parcels: Parcel[] = [];
    const mouse = { x: -9999, y: -9999, active: false };
    let raf = 0;

    const build = () => {
      const r = rand(128);
      const count = Math.max(8, Math.round(((w * h) / 52000) * density));
      nodes = Array.from({ length: count }, () => ({
        x: 40 + r() * (w - 80),
        y: 40 + r() * (h - 80),
        r: 2.5 + r() * 2.5,
        pulse: r() * Math.PI * 2,
      }));
      routes = [];
      nodes.forEach((n, i) => {
        const near = nodes
          .map((m, j) => ({ j, d: (m.x - n.x) ** 2 + (m.y - n.y) ** 2 }))
          .filter((o) => o.j !== i)
          .sort((p, q) => p.d - q.d)
          .slice(0, 2);
        for (const { j } of near) {
          if (routes.some((rt) => (rt.a === j && rt.b === i) || (rt.a === i && rt.b === j))) continue;
          const m = nodes[j];
          const mx = (n.x + m.x) / 2;
          const my = (n.y + m.y) / 2;
          const bend = (r() - 0.5) * 120;
          routes.push({ a: i, b: j, cx: mx + bend * (m.y - n.y) / 200, cy: my - bend * (m.x - n.x) / 200 });
        }
      });
      parcels = Array.from({ length: Math.round(routes.length * 0.8) }, (_, k) => ({
        route: k % routes.length,
        t: r(),
        speed: 0.0015 + r() * 0.0025,
        color: PARCEL_COLORS[k % PARCEL_COLORS.length],
        dir: r() > 0.5 ? 1 : -1,
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduce) draw(0);
    };

    const point = (rt: Route, t: number) => {
      const a = nodes[rt.a];
      const b = nodes[rt.b];
      const u = 1 - t;
      return { x: u * u * a.x + 2 * u * t * rt.cx + t * t * b.x, y: u * u * a.y + 2 * u * t * rt.cy + t * t * b.y };
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);

      // cursor spotlight
      if (mouse.active) {
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 260);
        g.addColorStop(0, 'rgba(167,139,250,0.28)');
        g.addColorStop(1, 'rgba(167,139,250,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // routes
      ctx.lineWidth = 1.2;
      for (const rt of routes) {
        const a = nodes[rt.a];
        const b = nodes[rt.b];
        ctx.strokeStyle = 'rgba(196,181,253,0.16)';
        ctx.setLineDash([3, 7]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(rt.cx, rt.cy, b.x, b.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // links to cursor
      for (const n of nodes) {
        const d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        if (mouse.active && d < 200) {
          ctx.strokeStyle = `rgba(45,212,191,${0.5 * (1 - d / 200)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      // parcels
      for (const p of parcels) {
        const rt = routes[p.route];
        if (!rt) continue;
        const pos = point(rt, p.t);
        const boost = mouse.active && Math.hypot(pos.x - mouse.x, pos.y - mouse.y) < 180 ? 2.4 : 1;
        if (!reduce) {
          p.t += p.speed * p.dir * boost;
          if (p.t > 1 || p.t < 0) {
            p.route = Math.floor(Math.random() * routes.length);
            p.t = p.dir === 1 ? 0 : 1;
          }
        }
        const tail = point(rt, Math.min(1, Math.max(0, p.t - 0.05 * p.dir)));
        const grad = ctx.createLinearGradient(tail.x, tail.y, pos.x, pos.y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, p.color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // zone pins
      for (const n of nodes) {
        const d = mouse.active ? Math.hypot(n.x - mouse.x, n.y - mouse.y) : 9999;
        const near = d < 200 ? 1 - d / 200 : 0;
        const pulse = reduce ? 0.5 : (Math.sin(time / 900 + n.pulse) + 1) / 2;
        ctx.fillStyle = `rgba(196,181,253,${0.12 + 0.18 * pulse + 0.4 * near})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 3 + 4 * pulse + 6 * near, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = near > 0.2 ? '#2DD4BF' : '#E9E3FF';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + near * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= w && mouse.y <= h;
      if (reduce) draw(0);
    };
    const onLeave = () => {
      mouse.active = false;
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVis);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [density]);

  return <canvas ref={ref} className={className} aria-hidden />;
}

/** Deep violet "night" surface: aurora blobs + delivery network + grain. */
export function NightBackdrop({ className, density }: { className?: string; density?: number }) {
  return (
    <div className={className} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_10%_0%,#3B1D8F_0%,#1F1250_45%,#120B33_100%)]" />
      <div className="aurora absolute -left-32 -top-40 size-[38rem] rounded-full bg-[#7C3AED]/40 blur-[110px]" />
      <div className="aurora aurora-2 absolute -right-40 top-10 size-[30rem] rounded-full bg-[#14B8A6]/25 blur-[110px]" />
      <div className="aurora aurora-3 absolute bottom-[-12rem] left-1/3 size-[34rem] rounded-full bg-[#F2546B]/20 blur-[120px]" />
      <DeliveryNetwork className="absolute inset-0 size-full" density={density} />
      <div className="bg-grid absolute inset-0 opacity-[0.07]" />
    </div>
  );
}
