import { useEffect, useRef } from 'react';

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pulseOffset: number;
  isHub: boolean;
}

interface Signal {
  fromIndex: number;
  toIndex: number;
  progress: number;
  speed: number;
}

export function HeroNetworkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    let signals: Signal[] = [];
    const startTime = performance.now();
    const fadeDuration = 700;

    const initNodes = () => {
      const count = Math.min(64, Math.max(32, Math.floor((width * height) / 24000)));
      nodes = Array.from({ length: count }, (_, idx) => {
        const isHub = idx % 7 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * (isHub ? 0.16 : 0.28),
          vy: (Math.random() - 0.5) * (isHub ? 0.16 : 0.28),
          radius: isHub ? 3 + Math.random() * 1.4 : 1.4 + Math.random() * 1.3,
          pulseOffset: Math.random() * Math.PI * 2,
          isHub,
        };
      });
      signals = [];
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const elapsed = now - startTime;
      const opacity = Math.min(1, elapsed / fadeDuration);
      canvas.style.opacity = String(opacity);

      ctx.clearRect(0, 0, width, height);

      // Electric-blue ambient lighting pools (horizon and soft atmospheric depth)
      const bottomGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.92,
        width * 0.04,
        width * 0.5,
        height * 0.92,
        Math.max(width, height) * 0.72
      );
      bottomGlow.addColorStop(0, 'rgba(37, 99, 235, 0.30)');
      bottomGlow.addColorStop(0.32, 'rgba(14, 165, 233, 0.13)');
      bottomGlow.addColorStop(0.65, 'rgba(29, 78, 216, 0.04)');
      bottomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, width, height);

      const leftGlow = ctx.createRadialGradient(
        width * 0.18,
        height * 0.62,
        10,
        width * 0.18,
        height * 0.62,
        width * 0.42
      );
      leftGlow.addColorStop(0, 'rgba(59, 130, 246, 0.12)');
      leftGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, width, height);

      const rightGlow = ctx.createRadialGradient(
        width * 0.84,
        height * 0.48,
        10,
        width * 0.84,
        height * 0.48,
        width * 0.42
      );
      rightGlow.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
      rightGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle abstract mapping grid & concentric coordinate rings
      const cx = width * 0.5;
      const cy = height * 0.62;
      const maxR = Math.max(width, height) * 0.58;

      ctx.save();
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.055)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR / 4) * i, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Faint meridian/axis lines
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.035)';
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();

      // Subtle rotating orbital mapping arc
      const arcAngle = now * 0.00012;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.52, arcAngle, arcAngle + Math.PI * 0.35);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(96, 165, 250, 0.10)';
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.76, -arcAngle * 0.8, -arcAngle * 0.8 + Math.PI * 0.25);
      ctx.stroke();
      ctx.restore();

      // Update nodes
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < -30) n.x = width + 30;
        if (n.x > width + 30) n.x = -30;
        if (n.y < -30) n.y = height + 30;
        if (n.y > height + 30) n.y = -30;
      }

      // Draw network edges
      const maxDist = Math.min(210, Math.max(135, width * 0.14));
      const connectedPairs: Array<[number, number]> = [];

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDist) {
            const strength = 1 - dist / maxDist;
            const alpha = strength * (a.isHub || b.isHub ? 0.28 : 0.16);
            ctx.strokeStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
            ctx.lineWidth = a.isHub || b.isHub ? 1.05 : 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            if (strength > 0.35 && connectedPairs.length < 40) {
              connectedPairs.push([i, j]);
            }
          }
        }
      }

      // Spawn subtle glowing data pulses along edges
      if (signals.length < 10 && connectedPairs.length > 0 && Math.random() < 0.06) {
        const [fromIndex, toIndex] =
          connectedPairs[Math.floor(Math.random() * connectedPairs.length)];
        signals.push({
          fromIndex,
          toIndex,
          progress: 0,
          speed: 0.008 + Math.random() * 0.01,
        });
      }

      // Draw & advance pulses
      signals = signals.filter((s) => {
        s.progress += s.speed;
        if (s.progress >= 1) return false;
        const a = nodes[s.fromIndex];
        const b = nodes[s.toIndex];
        if (!a || !b) return false;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > maxDist * 1.15) return false;

        const px = a.x + (b.x - a.x) * s.progress;
        const py = a.y + (b.y - a.y) * s.progress;

        const glow = ctx.createRadialGradient(px, py, 0, px, py, 10);
        glow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
        glow.addColorStop(0.4, 'rgba(56, 189, 248, 0.45)');
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();

        return true;
      });

      // Draw nodes
      for (const n of nodes) {
        const pulse = 0.65 + 0.35 * Math.sin(now * 0.0018 + n.pulseOffset);

        if (n.isHub) {
          const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius * 6.5);
          halo.addColorStop(0, `rgba(56, 189, 248, ${(0.34 * pulse).toFixed(3)})`);
          halo.addColorStop(0.5, `rgba(37, 99, 235, ${(0.12 * pulse).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * 6.5, 0, Math.PI * 2);
          ctx.fill();

          // Outer coordinate ring around hub node
          ctx.strokeStyle = `rgba(147, 197, 253, ${(0.25 * pulse).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = n.isHub
          ? `rgba(224, 242, 254, ${(0.88 * pulse).toFixed(3)})`
          : `rgba(147, 197, 253, ${(0.45 + 0.3 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft bottom vignette fade into pure black for seamless section transition
      const bottomFade = ctx.createLinearGradient(0, height * 0.72, 0, height);
      bottomFade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      bottomFade.addColorStop(1, 'rgba(0, 0, 0, 0.96)');
      ctx.fillStyle = bottomFade;
      ctx.fillRect(0, height * 0.72, width, height * 0.28);

      animationFrameId = requestAnimationFrame(draw);
    };

    animationFrameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: 0 }}
    />
  );
}
