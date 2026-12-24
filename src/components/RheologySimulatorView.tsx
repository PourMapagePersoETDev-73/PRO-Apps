import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Gauge,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Waves,
  Wind,
} from 'lucide-react';
import {
  RHEO_GEOMETRIES,
  RHEO_POLYMERS,
  runRheologySimulation,
  sampleMoldflowColor,
  type RheoGate,
  type RheoGateMode,
  type RheoGeometryId,
  type RheoPolymerId,
  type RheoResultMap,
} from '../utils/rheologySolver';

type RheoTabId = 'map' | 'curves' | 'gates' | 'diagnostic';

const RESULT_MAPS: { id: RheoResultMap; label: string; shortLabel: string; unit: string }[] = [
  { id: 'fill_time', label: 'Temps de remplissage', shortLabel: 'Remplissage', unit: 's' },
  { id: 'pressure', label: 'Pression en fin de remplissage', shortLabel: 'Pression', unit: 'bar' },
  { id: 'temperature', label: 'Température front matière', shortLabel: 'Température', unit: '°C' },
  { id: 'shear_rate', label: 'Taux de cisaillement paroi', shortLabel: 'Cisaillement', unit: 's⁻¹' },
  { id: 'weld_air', label: 'Lignes de soudure & Poches d’air', shortLabel: 'Soudures & Air', unit: '' },
  { id: 'freeze_sink', label: 'Risque figeage & retassures', shortLabel: 'Figeage / Retrait', unit: '%' },
];

interface HoverProbe {
  xMm: number;
  yMm: number;
  hMm: number;
  fillTimeSec: number;
  pressureBar: number;
  tempC: number;
  shearRate: number;
  gateLabel: string;
  isWeld: boolean;
  isAirTrap: boolean;
  riskPct: number;
  clientX: number;
  clientY: number;
}

export function RheologySimulatorView() {
  const [activeTab, setActiveTab] = useState<RheoTabId>('map');
  const [geometryId, setGeometryId] = useState<RheoGeometryId>('bumper');
  const [polymerId, setPolymerId] = useState<RheoPolymerId>('pp_epdm');
  const [thicknessMm, setThicknessMm] = useState(2.8);
  const [tMeltC, setTMeltC] = useState(235);
  const [tMoldC, setTMoldC] = useState(45);
  const [targetFillTimeSec, setTargetFillTimeSec] = useState(2.4);
  const [maxPressBar, setMaxPressBar] = useState(1800);
  const [gateMode, setGateMode] = useState<RheoGateMode>('sequential');
  const [gates, setGates] = useState<RheoGate[]>(() =>
    RHEO_GEOMETRIES.bumper.defaultGates.map((g) => ({ ...g }))
  );

  const [resultMap, setResultMap] = useState<RheoResultMap>('fill_time');
  const [showIsoContours, setShowIsoContours] = useState(true);
  const [showWeldOverlay, setShowWeldOverlay] = useState(true);
  const [showMesh, setShowMesh] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [fillProgress, setFillProgress] = useState(1.0);
  const [addGateMode, setAddGateMode] = useState(false);
  const [hoverProbe, setHoverProbe] = useState<HoverProbe | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const polymer = RHEO_POLYMERS[polymerId];
  const geom = RHEO_GEOMETRIES[geometryId];

  // Switch geometry defaults cleanly
  const handleSelectGeometry = (id: RheoGeometryId) => {
    const next = RHEO_GEOMETRIES[id];
    const nextPoly = RHEO_POLYMERS[next.recommendedPolymer];
    setGeometryId(id);
    setPolymerId(next.recommendedPolymer);
    setThicknessMm(next.defaultThicknessMm);
    setTMeltC(nextPoly.tMeltDefault);
    setTMoldC(nextPoly.tMoldDefault);
    setGates(next.defaultGates.map((g) => ({ ...g })));
    setGateMode(next.defaultGates.length > 1 ? 'sequential' : 'simultaneous');
    setTargetFillTimeSec(id === 'bumper' ? 2.4 : id === 'dogbone' ? 1.4 : 1.1);
    setFillProgress(0.05);
    setPlaying(true);
  };

  // Switch polymer defaults cleanly
  const handleSelectPolymer = (id: RheoPolymerId) => {
    const nextPoly = RHEO_POLYMERS[id];
    setPolymerId(id);
    setTMeltC(nextPoly.tMeltDefault);
    setTMoldC(nextPoly.tMoldDefault);
  };

  // Run physics simulation
  const sim = useMemo(
    () =>
      runRheologySimulation({
        polymerId,
        geometryId,
        thicknessMm,
        tMeltC,
        tMoldC,
        targetFillTimeSec,
        maxPressBar,
        gateMode,
        gates,
      }),
    [polymerId, geometryId, thicknessMm, tMeltC, tMoldC, targetFillTimeSec, maxPressBar, gateMode, gates]
  );

  // Smooth fill wavefront animation loop
  useEffect(() => {
    if (!playing || activeTab !== 'map') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      setFillProgress((prev) => {
        const next = prev + dt * 0.34;
        return next > 1.12 ? 0.0 : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, activeTab]);

  // Compute map min/max legend bounds
  const mapBounds = useMemo(() => {
    let minV = 0;
    let maxV = 1;
    if (resultMap === 'fill_time') {
      minV = 0;
      maxV = sim.totalFillTimeSec;
    } else if (resultMap === 'pressure') {
      minV = 0;
      maxV = Math.max(100, sim.maxPressureBar);
    } else if (resultMap === 'temperature') {
      minV = Math.min(sim.minFrontTempC, polymer.tFreeze);
      maxV = Math.max(tMeltC + 8, sim.minFrontTempC + 20);
    } else if (resultMap === 'shear_rate') {
      minV = 0;
      maxV = Math.max(polymer.maxShearRate * 1.1, sim.maxShearRate);
    } else if (resultMap === 'freeze_sink') {
      minV = 0;
      maxV = 100;
    }
    return { minV, maxV };
  }, [resultMap, sim, polymer, tMeltC]);

  // Pre-compute smooth high-resolution pixel buffer (bilinear interpolation + anti-aliased isochrones)
  const renderCacheRef = useRef<{
    baseImageData: ImageData | null;
    fillTimeBuf: Float32Array | null;
    ox: number;
    oy: number;
    drawW: number;
    drawH: number;
  }>({ baseImageData: null, fillTimeBuf: null, ox: 0, oy: 0, drawW: 1, drawH: 1 });

  // Bilinear sampler for a Float32Array field over valid cavity cells (thickness > 0)
  const sampleFieldBilinear = (
    field: Float32Array,
    fx: number,
    fy: number,
    fallback: number
  ): { val: number; coverage: number } => {
    const x0 = Math.max(0, Math.min(sim.cols - 1, Math.floor(fx)));
    const y0 = Math.max(0, Math.min(sim.rows - 1, Math.floor(fy)));
    const x1 = Math.min(sim.cols - 1, x0 + 1);
    const y1 = Math.min(sim.rows - 1, y0 + 1);
    const tx = Math.max(0, Math.min(1, fx - x0));
    const ty = Math.max(0, Math.min(1, fy - y0));

    const ids = [
      y0 * sim.cols + x0,
      y0 * sim.cols + x1,
      y1 * sim.cols + x0,
      y1 * sim.cols + x1,
    ];
    const ws = [
      (1 - tx) * (1 - ty),
      tx * (1 - ty),
      (1 - tx) * ty,
      tx * ty,
    ];

    let vSum = 0;
    let wValid = 0;
    for (let k = 0; k < 4; k++) {
      if (sim.thicknessGrid[ids[k]] > 0 && Number.isFinite(field[ids[k]]) && field[ids[k]] >= -0.5) {
        vSum += field[ids[k]] * ws[k];
        wValid += ws[k];
      }
    }
    return {
      val: wValid > 1e-4 ? vSum / wValid : fallback,
      coverage: wValid,
    };
  };

  // Pre-build high-res continuous static colormap (rebuilt only when simulation or display options change, NOT every animation frame)
  useEffect(() => {
    if (activeTab !== 'map') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const padX = 32;
    const padY = 28;
    const availW = W - padX * 2;
    const availH = H - padY * 2;

    const aspect = geom.widthMm / geom.heightMm;
    let drawW = availW;
    let drawH = drawW / aspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * aspect;
    }
    const ox = Math.floor((W - drawW) / 2);
    const oy = Math.floor((H - drawH) / 2);
    const dW = Math.round(drawW);
    const dH = Math.round(drawH);

    // Base CAD studio ImageData buffer
    const img = ctx.createImageData(W, H);
    const data = img.data;

    // Fill studio background + subtle grid lines
    for (let y = 0; y < H; y++) {
      const gridY = y % 36 === 0;
      for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4;
        const isGrid = gridY || x % 36 === 0;
        data[p] = isGrid ? 21 : 9;
        data[p + 1] = isGrid ? 32 : 18;
        data[p + 2] = isGrid ? 48 : 32;
        data[p + 3] = 255;
      }
    }

    const totalT = Math.max(1e-4, sim.totalFillTimeSec);
    const maxP = Math.max(1, mapBounds.maxV);
    const tempSpan = Math.max(1, mapBounds.maxV - mapBounds.minV);
    const invDW = 1 / Math.max(1, dW);
    const invDH = 1 / Math.max(1, dH);
    const fillTimeBuf = new Float32Array(dW * dH).fill(-1);

    // Smooth per-pixel continuous contour synthesis
    for (let py = 0; py < dH; py++) {
      const ny = (py + 0.5) * invDH;
      const fy = ny * (sim.rows - 1);
      const outY = oy + py;
      if (outY < 0 || outY >= H) continue;

      for (let px = 0; px < dW; px++) {
        const nx = (px + 0.5) * invDW;
        const fx = nx * (sim.cols - 1);
        const outX = ox + px;
        if (outX < 0 || outX >= W) continue;

        // Crisp 2x2 sub-pixel edge anti-aliasing on exact analytic part silhouette
        let insideHits = 0;
        for (let sy = -0.25; sy <= 0.25; sy += 0.5) {
          for (let sx = -0.25; sx <= 0.25; sx += 0.5) {
            if (geom.sampleThickness(nx + sx * invDW, ny + sy * invDH) > 0) {
              insideHits++;
            }
          }
        }
        if (insideHits === 0) continue;
        const alpha = insideHits / 4;
        fillTimeBuf[py * dW + px] = sampleFieldBilinear(sim.fillTimeGrid, fx, fy, 0).val;

        let cr = 30;
        let cg = 41;
        let cb = 59;

        // Compute normalized scalar value smoothly for rainbow contour & isochrones
        let contourNorm = -1;

        if (resultMap === 'fill_time') {
          const tS = sampleFieldBilinear(sim.fillTimeGrid, fx, fy, 0).val;
          contourNorm = Math.max(0, Math.min(1, tS / totalT));
          [cr, cg, cb] = sampleMoldflowColor(contourNorm);
        } else if (resultMap === 'pressure') {
          const pS = sampleFieldBilinear(sim.pressureGrid, fx, fy, 0).val;
          contourNorm = Math.max(0, Math.min(1, pS / maxP));
          [cr, cg, cb] = sampleMoldflowColor(contourNorm);
        } else if (resultMap === 'temperature') {
          const tS = sampleFieldBilinear(sim.tempGrid, fx, fy, mapBounds.minV).val;
          contourNorm = Math.max(0, Math.min(1, (tS - mapBounds.minV) / tempSpan));
          [cr, cg, cb] = sampleMoldflowColor(contourNorm);
        } else if (resultMap === 'shear_rate') {
          const gS = sampleFieldBilinear(sim.shearGrid, fx, fy, 0).val;
          contourNorm = Math.max(0, Math.min(1, gS / maxP));
          [cr, cg, cb] = sampleMoldflowColor(contourNorm);
        } else if (resultMap === 'freeze_sink') {
          const rS = sampleFieldBilinear(sim.riskGrid, fx, fy, 0).val;
          contourNorm = Math.max(0, Math.min(1, rS));
          [cr, cg, cb] = sampleMoldflowColor(contourNorm);
        } else if (resultMap === 'weld_air') {
          const wS = sampleFieldBilinear(sim.weldGrid, fx, fy, 0).val;
          const aS = sampleFieldBilinear(sim.airTrapGrid, fx, fy, 0).val;
          // Smooth metallic slate base + soft glowing weld bands
          cr = 52;
          cg = 68;
          cb = 90;
          if (wS > 0.14) {
            const k = Math.min(1, (wS - 0.14) / 0.55);
            cr = Math.round(cr * (1 - k) + 251 * k);
            cg = Math.round(cg * (1 - k) + 146 * k);
            cb = Math.round(cb * (1 - k) + 60 * k);
          }
          if (aS > 0.15) {
            const k = Math.min(1, (aS - 0.15) / 0.45);
            cr = Math.round(cr * (1 - k) + 232 * k);
            cg = Math.round(cg * (1 - k) + 121 * k);
            cb = Math.round(cb * (1 - k) + 249 * k);
          }
        }

        // Smooth anti-aliased isochrone contour lines (thin Moldflow bands)
        if (showIsoContours && contourNorm >= 0 && (resultMap === 'fill_time' || resultMap === 'pressure')) {
          const bands = 12;
          const phase = contourNorm * bands;
          const distToLine = Math.min(phase - Math.floor(phase), Math.ceil(phase) - phase);
          if (distToLine < 0.055) {
            const lineAlpha = (1 - distToLine / 0.055) * 0.42;
            cr = Math.round(cr * (1 - lineAlpha));
            cg = Math.round(cg * (1 - lineAlpha));
            cb = Math.round(cb * (1 - lineAlpha));
          }
        }

        // Smooth weld line overlay on other result maps
        if (showWeldOverlay && resultMap !== 'weld_air') {
          const wS = sampleFieldBilinear(sim.weldGrid, fx, fy, 0).val;
          if (wS > 0.42) {
            const wAlpha = Math.min(0.75, (wS - 0.42) * 1.45);
            cr = Math.round(cr * (1 - wAlpha) + 15 * wAlpha);
            cg = Math.round(cg * (1 - wAlpha) + 23 * wAlpha);
            cb = Math.round(cb * (1 - wAlpha) + 42 * wAlpha);
          }
        }

        // Subtle rim highlight along exact cavity border (3D Moldflow shaded look)
        if (insideHits > 0 && insideHits < 4) {
          cr = Math.min(255, Math.round(cr * 0.72 + 190 * 0.28));
          cg = Math.min(255, Math.round(cg * 0.72 + 215 * 0.28));
          cb = Math.min(255, Math.round(cb * 0.72 + 240 * 0.28));
        }

        // Alpha blend over studio background
        const p = (outY * W + outX) * 4;
        data[p] = Math.round(data[p] * (1 - alpha) + cr * alpha);
        data[p + 1] = Math.round(data[p + 1] * (1 - alpha) + cg * alpha);
        data[p + 2] = Math.round(data[p + 2] * (1 - alpha) + cb * alpha);
        data[p + 3] = 255;
      }
    }

    renderCacheRef.current = { baseImageData: img, fillTimeBuf, ox, oy, drawW: dW, drawH: dH };
  }, [activeTab, sim, resultMap, showIsoContours, showWeldOverlay, geom, mapBounds]);

  // Composite smooth animated fill wavefront + crisp vector overlays at 60 fps
  useEffect(() => {
    if (activeTab !== 'map') return;
    const canvas = canvasRef.current;
    const cache = renderCacheRef.current;
    if (!canvas || !cache.baseImageData) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const { ox, oy, drawW, drawH, baseImageData, fillTimeBuf } = cache;

    if (resultMap === 'fill_time' && fillTimeBuf && fillProgress < 0.999) {
      // Fast flat-array composite with glowing feathered melt front
      const frame = new ImageData(new Uint8ClampedArray(baseImageData.data), W, H);
      const data = frame.data;
      const totalT = Math.max(1e-4, sim.totalFillTimeSec);
      const frontT = fillProgress * totalT;
      const featherT = totalT * 0.026;

      for (let py = 0; py < drawH; py++) {
        const outY = oy + py;
        const rowOff = py * drawW;
        for (let px = 0; px < drawW; px++) {
          const tS = fillTimeBuf[rowOff + px];
          if (tS < 0) continue;
          const diff = tS - frontT;
          if (diff <= -featherT) continue;

          const p = (outY * W + ox + px) * 4;
          if (diff > featherT) {
            data[p] = 28;
            data[p + 1] = 39;
            data[p + 2] = 56;
          } else {
            const u = 1 - Math.abs(diff) / featherT;
            const glow = u * u * 0.85;
            if (diff > 0) {
              data[p] = Math.round(28 * (1 - glow) + 255 * glow);
              data[p + 1] = Math.round(39 * (1 - glow) + 245 * glow);
              data[p + 2] = Math.round(56 * (1 - glow) + 215 * glow);
            } else {
              data[p] = Math.min(255, Math.round(data[p] * (1 - glow * 0.7) + 255 * (glow * 0.7)));
              data[p + 1] = Math.min(255, Math.round(data[p + 1] * (1 - glow * 0.7) + 245 * (glow * 0.7)));
              data[p + 2] = Math.min(255, Math.round(data[p + 2] * (1 - glow * 0.7) + 215 * (glow * 0.7)));
            }
          }
        }
      }
      ctx.putImageData(frame, 0, 0);
    } else {
      ctx.putImageData(baseImageData, 0, 0);
    }

    // Optional clean triangular/quad mesh hairlines overlay
    if (showMesh) {
      ctx.save();
      ctx.strokeStyle = 'rgba(226,232,240,0.16)';
      ctx.lineWidth = 0.6;
      const stepX = drawW / 48;
      const stepY = drawH / 27;
      ctx.beginPath();
      for (let gx = ox; gx <= ox + drawW; gx += stepX) {
        ctx.moveTo(gx, oy);
        ctx.lineTo(gx, oy + drawH);
      }
      for (let gy = oy; gy <= oy + drawH; gy += stepY) {
        ctx.moveTo(ox, gy);
        ctx.lineTo(ox + drawW, gy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Air trap smooth magenta glowing markers on weld_air map
    if (resultMap === 'weld_air') {
      sim.airTraps.forEach((trap) => {
        const tx = ox + (trap.xMm / geom.widthMm) * drawW;
        const ty = oy + (trap.yMm / geom.heightMm) * drawH;
        ctx.save();
        ctx.beginPath();
        ctx.arc(tx, ty, 11, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(217, 70, 239, 0.28)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tx, ty, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(217, 70, 239, 0.95)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      });
    }

    // Dimension labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${geom.widthMm} mm`, ox + drawW / 2, oy + drawH + 18);
    ctx.save();
    ctx.translate(ox - 14, oy + drawH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${geom.heightMm} mm`, 0, 0);
    ctx.restore();

    // Draw crisp clickable HotRunner Gate Pins
    gates.forEach((g) => {
      const gx = ox + g.nx * drawW;
      const gy = oy + g.ny * drawH;
      ctx.save();
      if (g.enabled) {
        ctx.beginPath();
        ctx.arc(gx, gy, 15, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(gx, gy, g.enabled ? 11 : 8, 0, Math.PI * 2);
      ctx.fillStyle = g.enabled ? '#f97316' : '#475569';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, gx, gy + 0.5);

      if (gateMode === 'sequential' && g.enabled && g.delaySec > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.beginPath();
        ctx.roundRect(gx - 19, gy - 28, 38, 13, 3);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(`+${g.delaySec.toFixed(2)}s`, gx, gy - 21.5);
      }
      ctx.restore();
    });

    canvas.dataset.ox = String(ox);
    canvas.dataset.oy = String(oy);
    canvas.dataset.dw = String(drawW);
    canvas.dataset.dh = String(drawH);
  }, [activeTab, sim, resultMap, fillProgress, showIsoContours, showWeldOverlay, showMesh, gates, gateMode, geom, mapBounds]);

  // Convert pointer event -> normalized part coordinates (nx, ny)
  const pointerToPart = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const ox = Number(canvas.dataset.ox || 0);
    const oy = Number(canvas.dataset.oy || 0);
    const dw = Number(canvas.dataset.dw || 1);
    const dh = Number(canvas.dataset.dh || 1);
    const nx = (mx - ox) / dw;
    const ny = (my - oy) / dh;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    return { nx, ny };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = pointerToPart(e);
    if (!pt) return;

    // Check if user clicked on an existing gate -> toggle enable/disable
    const hitIdx = gates.findIndex((g) => Math.hypot(g.nx - pt.nx, g.ny - pt.ny) < 0.036);
    if (hitIdx >= 0) {
      const enabledCount = gates.filter((g) => g.enabled).length;
      if (gates[hitIdx].enabled && enabledCount <= 1) return; // keep at least 1 gate
      setGates((prev) =>
        prev.map((g, i) => (i === hitIdx ? { ...g, enabled: !g.enabled } : g))
      );
      return;
    }

    // Add a new gate if clicking inside cavity and addGateMode is active
    if (addGateMode && gates.length < 8) {
      const rel = geom.sampleThickness(pt.nx, pt.ny);
      if (rel <= 0) return;
      const nextNum = gates.length + 1;
      setGates((prev) => [
        ...prev,
        {
          id: `g-${Date.now()}`,
          label: `B${nextNum}`,
          nx: pt.nx,
          ny: pt.ny,
          delaySec: gateMode === 'sequential' ? 0.3 : 0,
          enabled: true,
        },
      ]);
      setAddGateMode(false);
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = pointerToPart(e);
    if (!pt) {
      setHoverProbe(null);
      return;
    }
    const c = Math.max(0, Math.min(sim.cols - 1, Math.floor(pt.nx * sim.cols)));
    const r = Math.max(0, Math.min(sim.rows - 1, Math.floor(pt.ny * sim.rows)));
    const i = r * sim.cols + c;
    if (sim.thicknessGrid[i] <= 0) {
      setHoverProbe(null);
      return;
    }
    const srcIdx = sim.sourceGrid[i];
    const enabledGates = gates.filter((g) => g.enabled);
    setHoverProbe({
      xMm: Math.round(pt.nx * geom.widthMm),
      yMm: Math.round(pt.ny * geom.heightMm),
      hMm: sim.thicknessGrid[i],
      fillTimeSec: sim.fillTimeGrid[i],
      pressureBar: Math.round(sim.pressureGrid[i]),
      tempC: sim.tempGrid[i],
      shearRate: Math.round(sim.shearGrid[i]),
      gateLabel: enabledGates[srcIdx]?.label ?? 'B1',
      isWeld: sim.weldGrid[i] > 0.5,
      isAirTrap: sim.airTrapGrid[i] > 0.5,
      riskPct: Math.round(sim.riskGrid[i] * 100),
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  const currentMapMeta = RESULT_MAPS.find((m) => m.id === resultMap)!;

  // Quick gate preset helper
  const applyGatePreset = (count: 1 | 2 | 3 | 5) => {
    const presets: Record<number, RheoGate[]> = {
      1: [{ id: 'p1', label: 'B1', nx: 0.5, ny: geometryId === 'bumper' ? 0.24 : 0.5, delaySec: 0, enabled: true }],
      2: [
        { id: 'p1', label: 'B1', nx: 0.26, ny: geometryId === 'bumper' ? 0.28 : 0.5, delaySec: 0, enabled: true },
        { id: 'p2', label: 'B2', nx: 0.74, ny: geometryId === 'bumper' ? 0.28 : 0.5, delaySec: 0, enabled: true },
      ],
      3: [
        { id: 'p1', label: 'B1', nx: 0.18, ny: geometryId === 'bumper' ? 0.30 : 0.5, delaySec: 0.55, enabled: true },
        { id: 'p2', label: 'B2', nx: 0.5, ny: geometryId === 'bumper' ? 0.22 : 0.5, delaySec: 0, enabled: true },
        { id: 'p3', label: 'B3', nx: 0.82, ny: geometryId === 'bumper' ? 0.30 : 0.5, delaySec: 0.55, enabled: true },
      ],
      5: RHEO_GEOMETRIES.bumper.defaultGates.map((g) => ({
        ...g,
        ny: geometryId === 'bumper' ? g.ny : 0.5,
      })),
    };
    setGates(presets[count]);
    if (count >= 3) setGateMode('sequential');
  };

  // Log-log Viscosity SVG coordinates
  const renderViscositySvg = () => {
    const W = 540;
    const H = 250;
    const padL = 54;
    const padR = 20;
    const padT = 20;
    const padB = 38;
    const pw = W - padL - padR;
    const ph = H - padT - padB;

    const minLogX = 1; // 10 s^-1
    const maxLogX = 5; // 100,000 s^-1
    const allVals = sim.viscosityCurve.flatMap((p) => [p.etaLow, p.etaNom, p.etaHigh]);
    const minLogY = Math.floor(Math.log10(Math.max(1, Math.min(...allVals))));
    const maxLogY = Math.ceil(Math.log10(Math.max(10, Math.max(...allVals))));

    const xOf = (sr: number) => padL + ((Math.log10(Math.max(10, sr)) - minLogX) / (maxLogX - minLogX)) * pw;
    const yOf = (eta: number) => padT + ph - ((Math.log10(Math.max(1, eta)) - minLogY) / Math.max(0.5, maxLogY - minLogY)) * ph;

    const buildPath = (key: 'etaLow' | 'etaNom' | 'etaHigh') =>
      sim.viscosityCurve
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.shearRate).toFixed(1)} ${yOf(p[key]).toFixed(1)}`)
        .join(' ');

    const opX = xOf(Math.min(100000, Math.max(10, sim.operatingShearRate)));
    const opY = yOf(sim.operatingViscosityPas);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
        {/* Grid */}
        {[1, 2, 3, 4, 5].map((lx) => (
          <g key={`gx-${lx}`}>
            <line x1={xOf(Math.pow(10, lx))} y1={padT} x2={xOf(Math.pow(10, lx))} y2={padT + ph} stroke="#1e293b" strokeWidth="1" />
            <text x={xOf(Math.pow(10, lx))} y={H - 16} fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">
              10^{lx}
            </text>
          </g>
        ))}
        {Array.from({ length: maxLogY - minLogY + 1 }, (_, k) => minLogY + k).map((ly) => (
          <g key={`gy-${ly}`}>
            <line x1={padL} y1={yOf(Math.pow(10, ly))} x2={padL + pw} y2={yOf(Math.pow(10, ly))} stroke="#1e293b" strokeWidth="1" />
            <text x={padL - 8} y={yOf(Math.pow(10, ly)) + 3} fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="end">
              {Math.pow(10, ly) >= 1000 ? `${Math.pow(10, ly) / 1000}k` : Math.pow(10, ly)}
            </text>
          </g>
        ))}

        {/* Max shear rate vertical alert line */}
        <line
          x1={xOf(Math.min(100000, polymer.maxShearRate))}
          y1={padT}
          x2={xOf(Math.min(100000, polymer.maxShearRate))}
          y2={padT + ph}
          stroke="#ef4444"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text
          x={xOf(Math.min(100000, polymer.maxShearRate)) - 4}
          y={padT + 12}
          fill="#f87171"
          fontSize="9"
          fontFamily="monospace"
          textAnchor="end"
        >
          γ̇ max
        </text>

        {/* 3 temperature curves */}
        <path d={buildPath('etaLow')} fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 3" />
        <path d={buildPath('etaNom')} fill="none" stroke="#fb923c" strokeWidth="2.8" />
        <path d={buildPath('etaHigh')} fill="none" stroke="#34d399" strokeWidth="2" strokeDasharray="5 3" />

        {/* Live operating point */}
        <circle cx={opX} cy={opY} r="6.5" fill="#fbbf24" stroke="#ffffff" strokeWidth="2" />
        <text x={Math.min(W - 95, opX + 10)} y={Math.max(padT + 14, opY - 8)} fill="#fde047" fontSize="10" fontWeight="bold" fontFamily="monospace">
          {Math.round(sim.operatingViscosityPas)} Pa·s
        </text>

        {/* Axes titles */}
        <text x={padL + pw / 2} y={H - 3} fill="#cbd5e1" fontSize="10" textAnchor="middle">
          Taux de cisaillement γ̇ (s⁻¹)
        </text>
        <text x="14" y={padT + ph / 2} fill="#cbd5e1" fontSize="10" textAnchor="middle" transform={`rotate(-90 14 ${padT + ph / 2})`}>
          Viscosité η (Pa·s)
        </text>
      </svg>
    );
  };

  // Pressure & Clamp Force Time Series SVG
  const renderPressureSvg = () => {
    const W = 540;
    const H = 250;
    const padL = 52;
    const padR = 52;
    const padT = 20;
    const padB = 38;
    const pw = W - padL - padR;
    const ph = H - padT - padB;

    const maxP = Math.max(maxPressBar, sim.maxPressureBar * 1.12);
    const maxF = Math.max(50, sim.clampForceTonnes * 1.25);

    const xOf = (t: number) => padL + (t / Math.max(0.1, sim.totalFillTimeSec)) * pw;
    const yP = (p: number) => padT + ph - (p / maxP) * ph;
    const yF = (f: number) => padT + ph - (f / maxF) * ph;

    const pPath = sim.timeSeries.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.t).toFixed(1)} ${yP(pt.pressureBar).toFixed(1)}`).join(' ');
    const fPath = sim.timeSeries.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.t).toFixed(1)} ${yF(pt.clampTonnes).toFixed(1)}`).join(' ');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
        {[0, 0.25, 0.5, 0.75, 1].map((u) => {
          const y = padT + ph * (1 - u);
          return (
            <g key={`pg-${u}`}>
              <line x1={padL} y1={y} x2={padL + pw} y2={y} stroke="#1e293b" strokeWidth="1" />
              <text x={padL - 8} y={y + 3} fill="#fb923c" fontSize="9.5" fontFamily="monospace" textAnchor="end">
                {Math.round(maxP * u)}
              </text>
              <text x={padL + pw + 8} y={y + 3} fill="#38bdf8" fontSize="9.5" fontFamily="monospace" textAnchor="start">
                {Math.round(maxF * u)} T
              </text>
            </g>
          );
        })}

        {/* Press max bar limit */}
        <line x1={padL} y1={yP(maxPressBar)} x2={padL + pw} y2={yP(maxPressBar)} stroke="#ef4444" strokeWidth="1.5" strokeDasharray="5 3" />
        <text x={padL + 6} y={yP(maxPressBar) - 5} fill="#f87171" fontSize="9" fontFamily="monospace">
          Limite presse {maxPressBar} bar
        </text>

        <path d={pPath} fill="none" stroke="#f97316" strokeWidth="2.8" />
        <path d={fPath} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeDasharray="6 3" />

        <text x={padL + pw / 2} y={H - 8} fill="#cbd5e1" fontSize="10" textAnchor="middle">
          Temps d&apos;injection (0 → {sim.totalFillTimeSec.toFixed(2)} s)
        </text>
        <text x="14" y={padT + ph / 2} fill="#fb923c" fontSize="10" textAnchor="middle" transform={`rotate(-90 14 ${padT + ph / 2})`}>
          Pression (bar)
        </text>
      </svg>
    );
  };

  return (
    <div className="w-full max-w-[1640px] mx-auto px-3 sm:px-5 py-4 space-y-4">
      {/* Header Banner */}
      <section className="bg-[#0B192C] border border-[#1E3A5F] rounded-2xl p-4 sm:p-5 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Waves className="w-5 h-5 text-sky-400" />
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
              Simulateur Rhéologie (style Moldflow)
            </h1>
            <span className="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-sky-500/20 text-sky-200 border border-sky-400/30">
              Hele-Shaw 2D · Cross-WLF
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300">
            Remplissage, pression, température front, cisaillement, lignes de soudure, poches d&apos;air et dimensionnement automatique des buses HotRunner.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {([
            { id: 'map', label: 'Carte Moldflow 2D', icon: Layers },
            { id: 'curves', label: 'Courbes η(γ̇) & P', icon: Activity },
            { id: 'gates', label: `Buses & Cascade (${sim.gateStats.length})`, icon: Flame },
            { id: 'diagnostic', label: 'Diagnostic', icon: CheckCircle2 },
          ] as { id: RheoTabId; label: string; icon: typeof Layers }[]).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-500 text-white border-sky-400 shadow-xs'
                    : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className={`rounded-xl border p-3 bg-white shadow-2xs ${sim.isShortShot ? 'border-red-400 bg-red-50/40' : sim.isHighPressure ? 'border-amber-400' : 'border-slate-200'}`}>
          <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
            <span>Pression max</span>
            <Gauge className={`w-3.5 h-3.5 ${sim.isShortShot ? 'text-red-600' : 'text-orange-600'}`} />
          </div>
          <div className="text-lg font-black font-mono text-slate-950 mt-0.5">{sim.maxPressureBar} bar</div>
          <div className={`text-[10px] font-bold ${sim.pressureMarginPct < 10 ? 'text-red-700' : 'text-emerald-700'}`}>
            {sim.pressureMarginPct >= 0 ? `Marge ${sim.pressureMarginPct.toFixed(0)} %` : `Dépassement +${Math.abs(sim.pressureMarginPct).toFixed(0)} %`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-3 bg-white shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Force fermeture</div>
          <div className="text-lg font-black font-mono text-slate-950 mt-0.5">{sim.clampForceTonnes} T</div>
          <div className="text-[10px] text-slate-500 font-mono">Volume {sim.volumeCm3.toFixed(0)} cm³ · {sim.massG.toFixed(0)} g</div>
        </div>

        <div className="rounded-xl border border-slate-200 p-3 bg-white shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Temps remplissage</div>
          <div className="text-lg font-black font-mono text-slate-950 mt-0.5">{sim.totalFillTimeSec.toFixed(2)} s</div>
          <div className="text-[10px] text-slate-500 font-mono">Débit {sim.flowRateCm3s.toFixed(0)} cm³/s</div>
        </div>

        <div className={`rounded-xl border p-3 bg-white shadow-2xs ${sim.leRatio > polymer.maxLE ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200'}`}>
          <div className="text-[11px] font-bold text-slate-500">Ratio L/e max</div>
          <div className="text-lg font-black font-mono text-slate-950 mt-0.5">{sim.leRatio.toFixed(0)}</div>
          <div className="text-[10px] text-slate-500 font-mono">L={sim.maxFlowLengthMm} mm · repère {polymer.maxLE}</div>
        </div>

        <div className={`rounded-xl border p-3 bg-white shadow-2xs ${sim.minFrontTempC < polymer.tFreeze + 10 ? 'border-red-400 bg-red-50/40' : 'border-slate-200'}`}>
          <div className="text-[11px] font-bold text-slate-500">T° front mini</div>
          <div className="text-lg font-black font-mono text-slate-950 mt-0.5">{sim.minFrontTempC.toFixed(0)} °C</div>
          <div className="text-[10px] text-slate-500 font-mono">Figeage {polymer.tFreeze} °C</div>
        </div>

        <div className="rounded-xl border border-slate-200 p-3 bg-white shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">Cycle estimé</div>
          <div className="text-lg font-black font-mono text-slate-950 mt-0.5">{sim.cycleTimeSec.toFixed(1)} s</div>
          <div className="text-[10px] text-slate-500 font-mono">Refroid. {sim.coolingTimeSec.toFixed(1)} s · {sim.weldClusters.length} soud.</div>
        </div>
      </section>

      {/* Main Split Layout: Controls Sidebar + Active View */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Parameters Panel */}
        <aside className="xl:col-span-3 bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-sky-700" />
              <span>Paramètres injection</span>
            </h2>
            <button
              type="button"
              onClick={() => handleSelectGeometry(geometryId)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-sky-700 cursor-pointer"
              title="Réinitialiser les paramètres de cette pièce"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Geometry selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-slate-700">Géométrie pièce</label>
            <select
              value={geometryId}
              onChange={(e) => handleSelectGeometry(e.target.value as RheoGeometryId)}
              className="w-full h-9 px-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30"
            >
              {Object.values(RHEO_GEOMETRIES).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} ({g.widthMm}×{g.heightMm} mm)
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500">{geom.subtitle}</p>
          </div>

          {/* Polymer selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-slate-700">Polymère / Matière</label>
            <select
              value={polymerId}
              onChange={(e) => handleSelectPolymer(e.target.value as RheoPolymerId)}
              className="w-full h-9 px-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30"
            >
              {Object.values(RHEO_POLYMERS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · MFI {p.mfiLabel}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-600">
              <span className="px-1.5 py-0.5 bg-slate-100 rounded">{polymer.family}</span>
              <span className="px-1.5 py-0.5 bg-slate-100 rounded">Retrait {polymer.shrinkagePct}%</span>
              <span className="px-1.5 py-0.5 bg-sky-50 text-sky-800 rounded font-bold">{polymer.tipFamily}</span>
            </div>
          </div>

          {/* Injection Mode */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-slate-700">Stratégie bloc chaud</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setGateMode('simultaneous')}
                className={`py-1.5 px-2 text-[11px] font-bold rounded-lg border cursor-pointer ${
                  gateMode === 'simultaneous'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Simultané
              </button>
              <button
                type="button"
                onClick={() => setGateMode('sequential')}
                className={`py-1.5 px-2 text-[11px] font-bold rounded-lg border cursor-pointer ${
                  gateMode === 'sequential'
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Séquentiel
              </button>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                <span>Épaisseur nominale</span>
                <span className="font-mono text-sky-800">{thicknessMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={5.0}
                step={0.1}
                value={thicknessMm}
                onChange={(e) => setThicknessMm(Number(e.target.value))}
                className="w-full accent-sky-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                <span>T° matière fondue</span>
                <span className="font-mono text-orange-700">{tMeltC} °C</span>
              </div>
              <input
                type="range"
                min={polymer.tMeltMin}
                max={polymer.tMeltMax}
                step={5}
                value={tMeltC}
                onChange={(e) => setTMeltC(Number(e.target.value))}
                className="w-full accent-orange-600"
              />
              <div className="flex justify-between text-[9px] font-mono text-slate-400">
                <span>{polymer.tMeltMin} °C</span>
                <span>{polymer.tMeltMax} °C</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                <span>T° moule</span>
                <span className="font-mono text-sky-700">{tMoldC} °C</span>
              </div>
              <input
                type="range"
                min={polymer.tMoldMin}
                max={polymer.tMoldMax}
                step={5}
                value={tMoldC}
                onChange={(e) => setTMoldC(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                <span>Temps d&apos;injection cible</span>
                <span className="font-mono text-slate-900">{targetFillTimeSec.toFixed(1)} s</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={5.0}
                step={0.1}
                value={targetFillTimeSec}
                onChange={(e) => setTargetFillTimeSec(Number(e.target.value))}
                className="w-full accent-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                <span>Pression max presse</span>
                <span className="font-mono text-slate-900">{maxPressBar} bar</span>
              </div>
              <input
                type="range"
                min={800}
                max={2600}
                step={100}
                value={maxPressBar}
                onChange={(e) => setMaxPressBar(Number(e.target.value))}
                className="w-full accent-slate-800"
              />
            </div>
          </div>

          {/* Quick Gate Presets */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="text-[11px] font-extrabold text-slate-700">Implantation rapide buses</div>
            <div className="grid grid-cols-4 gap-1.5">
              {([1, 2, 3, 5] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => applyGatePreset(cnt)}
                  className="py-1.5 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 hover:text-sky-900 border border-slate-300 rounded-lg cursor-pointer"
                >
                  {cnt} pt{cnt > 1 ? 's' : ''}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('map');
                setAddGateMode((v) => !v);
              }}
              className={`w-full py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
                addGateMode
                  ? 'bg-orange-600 text-white border-orange-500'
                  : 'bg-slate-900 text-white border-slate-900 hover:bg-sky-700 hover:border-sky-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addGateMode ? 'Cliquez sur la pièce…' : 'Ajouter un point d’injection'}</span>
            </button>
          </div>
        </aside>

        {/* Right Main Content Area */}
        <section className="xl:col-span-9 space-y-4">
          {/* TAB 1: Interactive Moldflow 2D Canvas */}
          {activeTab === 'map' && (
            <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3">
              {/* Result Map Selector Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {RESULT_MAPS.map((rm) => (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => setResultMap(rm.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                        resultMap === rm.id
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {rm.shortLabel}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-700">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showIsoContours}
                      onChange={(e) => setShowIsoContours(e.target.checked)}
                      className="accent-sky-700"
                    />
                    <span>Isochrones</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showWeldOverlay}
                      onChange={(e) => setShowWeldOverlay(e.target.checked)}
                      className="accent-orange-600"
                    />
                    <span>Soudures</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showMesh}
                      onChange={(e) => setShowMesh(e.target.checked)}
                      className="accent-slate-700"
                    />
                    <span>Maillage</span>
                  </label>
                </div>
              </div>

              {/* Canvas + Classic Moldflow Rainbow Colorbar */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                <div className="lg:col-span-11 relative rounded-xl overflow-hidden border border-slate-800 bg-[#091220]">
                  <canvas
                    ref={canvasRef}
                    width={1080}
                    height={600}
                    onClick={handleCanvasClick}
                    onMouseMove={handleCanvasMove}
                    onMouseLeave={() => setHoverProbe(null)}
                    className={`w-full h-auto block ${addGateMode ? 'cursor-crosshair' : 'cursor-pointer'}`}
                  />

                  {/* Top-left HUD badge */}
                  <div className="absolute top-2.5 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-[11px] text-white font-bold backdrop-blur-xs pointer-events-none">
                    {currentMapMeta.label} · {polymer.name}
                    {gateMode === 'sequential' && gates.filter((g) => g.enabled).length > 1 ? ' · Cascade' : ''}
                  </div>

                  {/* Interactive Hover Probe */}
                  {hoverProbe && (
                    <div
                      className="fixed z-40 pointer-events-none px-3 py-2 rounded-lg bg-slate-950/95 border border-sky-400/50 text-white shadow-xl text-[11px] font-mono space-y-0.5"
                      style={{
                        left: Math.min(window.innerWidth - 220, hoverProbe.clientX + 14),
                        top: Math.max(12, hoverProbe.clientY - 12),
                      }}
                    >
                      <div className="text-sky-300 font-bold">
                        X {hoverProbe.xMm} · Y {hoverProbe.yMm} mm (e={hoverProbe.hMm.toFixed(1)})
                      </div>
                      <div>t_remp : {hoverProbe.fillTimeSec.toFixed(2)} s · {hoverProbe.gateLabel}</div>
                      <div>P : {hoverProbe.pressureBar} bar · T° : {hoverProbe.tempC.toFixed(0)} °C</div>
                      <div>γ̇ : {hoverProbe.shearRate.toLocaleString('fr-FR')} s⁻¹ · Risque {hoverProbe.riskPct}%</div>
                      {hoverProbe.isWeld && <div className="text-orange-400 font-bold">⚠ Ligne de soudure</div>}
                      {hoverProbe.isAirTrap && <div className="text-fuchsia-400 font-bold">● Poche d&apos;air (évent)</div>}
                    </div>
                  )}

                  {/* Alerts overlay */}
                  {(sim.isShortShot || sim.isHighShear) && (
                    <div className="absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-600/90 text-white text-[11px] font-bold shadow-md pointer-events-none">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        {sim.isShortShot
                          ? 'Alerte court-shot / figeage'
                          : 'Alerte cisaillement critique'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Vertical Moldflow Legend */}
                <div className="lg:col-span-1 flex lg:flex-col items-center justify-between gap-2 py-1 px-2 bg-slate-950 rounded-xl border border-slate-800 text-white font-mono text-[10px]">
                  <span className="font-bold text-red-400">
                    {resultMap === 'weld_air'
                      ? 'Air'
                      : resultMap === 'shear_rate'
                        ? `${Math.round(mapBounds.maxV / 1000)}k`
                        : `${mapBounds.maxV.toFixed(resultMap === 'fill_time' ? 2 : 0)}`}
                    {currentMapMeta.unit && resultMap !== 'shear_rate' ? ` ${currentMapMeta.unit}` : ''}
                  </span>
                  <div
                    className="h-3.5 w-full lg:w-4 lg:h-full lg:min-h-[160px] rounded-full border border-white/20"
                    style={{
                      background:
                        resultMap === 'weld_air'
                          ? 'linear-gradient(to top, #334155 0%, #fb923c 55%, #e879f9 100%)'
                          : 'linear-gradient(to top, #1d4ed8 0%, #06b6d4 25%, #22c55e 50%, #facc15 75%, #dc2626 100%)',
                    }}
                  />
                  <span className="font-bold text-sky-400">
                    {resultMap === 'weld_air'
                      ? 'Sain'
                      : `${mapBounds.minV.toFixed(resultMap === 'fill_time' ? 2 : 0)}`}
                  </span>
                </div>
              </div>

              {/* Playback Timeline Scrubber */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setResultMap('fill_time');
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-600 rounded-lg cursor-pointer"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{playing ? 'Pause' : 'Animer'}</span>
                </button>
                <div className="flex-1 min-w-[160px] flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={Math.min(1, fillProgress)}
                    onChange={(e) => {
                      setPlaying(false);
                      setResultMap('fill_time');
                      setFillProgress(Number(e.target.value));
                    }}
                    className="w-full accent-sky-700"
                  />
                  <span className="text-xs font-mono font-bold text-slate-800 w-14 text-right tabular-nums">
                    {Math.min(100, Math.round(fillProgress * 100))}%
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  Astuce : cliquez une buse orange pour l&apos;activer/désactiver.
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: Rheology Viscosity & Pressure Curves */}
          {activeTab === 'curves' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Courbe de viscosité η(γ̇, T) · Modèle Cross
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">Log-Log</span>
                </div>
                {renderViscositySvg()}
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-sky-400 inline-block" /> {Math.max(polymer.tFreeze + 15, tMeltC - 20)} °C
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-1 bg-orange-500 inline-block" /> {tMeltC} °C (actif)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> {Math.min(polymer.tDegrad + 10, tMeltC + 20)} °C
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    ● Point ({Math.round(sim.operatingShearRate)} s⁻¹, {Math.round(sim.operatingViscosityPas)} Pa·s)
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Pression d&apos;injection &amp; Force de fermeture
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">0 → {sim.totalFillTimeSec.toFixed(2)} s</span>
                </div>
                {renderPressureSvg()}
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-1 bg-orange-500 inline-block" /> Pression injection (max {sim.maxPressureBar} bar)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Tonnage fermeture ({sim.clampForceTonnes} T)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Gates & Sequential Cascade Balancing */}
          {activeTab === 'gates' && (
            <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Équilibrage des buses, retards séquentiels &amp; sélection HotRunner
                  </h3>
                  <p className="text-xs text-slate-600">
                    Ajustez les retards d&apos;ouverture (s) en mode séquentiel ou désactivez une buse pour voir l&apos;impact immédiat sur le L/e et la pression.
                  </p>
                </div>
                <div className="text-[11px] font-mono font-bold px-2.5 py-1 rounded bg-sky-50 text-sky-900 border border-sky-200">
                  Mode : {gateMode === 'sequential' ? 'Cascade Séquentielle' : 'Ouverture Simultanée'}
                </div>
              </div>

              <table className="w-full text-xs border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    <th className="py-2 px-3 rounded-l-lg font-extrabold">Buse</th>
                    <th className="py-2 px-3 font-extrabold">Position (mm)</th>
                    <th className="py-2 px-3 font-extrabold">Retard cascade</th>
                    <th className="py-2 px-3 font-extrabold">Part volume</th>
                    <th className="py-2 px-3 font-extrabold">L/e max</th>
                    <th className="py-2 px-3 font-extrabold">Série HotRunner</th>
                    <th className="py-2 px-3 font-extrabold">Ø seuil conseillé</th>
                    <th className="py-2 px-3 rounded-r-lg font-extrabold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sim.gateStats.map((gs) => {
                    const sourceGate = gates.find((g) => g.id === gs.id);
                    return (
                      <tr key={gs.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-black text-orange-600">{gs.label}</td>
                        <td className="py-2 px-3 font-mono text-slate-700">X {gs.xMm} · Y {gs.yMm}</td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={3}
                              step={0.05}
                              disabled={gateMode !== 'sequential'}
                              value={sourceGate?.delaySec ?? 0}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value));
                                setGates((prev) =>
                                  prev.map((g) => (g.id === gs.id ? { ...g, delaySec: val } : g))
                                );
                              }}
                              className="w-16 h-7 px-1.5 text-xs font-mono border border-slate-300 rounded disabled:bg-slate-100 disabled:text-slate-400"
                            />
                            <span className="text-[10px] text-slate-500">s</span>
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div className="h-full bg-sky-600" style={{ width: `${Math.min(100, gs.volumeSharePct)}%` }} />
                            </div>
                            <span className="font-bold">{gs.volumeSharePct.toFixed(0)}%</span>
                            <span className="text-slate-400">({gs.volumeCm3.toFixed(0)} cm³)</span>
                          </div>
                        </td>
                        <td className={`py-2 px-3 font-mono font-bold ${gs.leRatio > polymer.maxLE ? 'text-red-700' : 'text-slate-800'}`}>
                          {gs.leRatio.toFixed(0)}
                        </td>
                        <td className="py-2 px-3 font-bold text-sky-900">{gs.recommendedNozzle}</td>
                        <td className="py-2 px-3 font-mono text-slate-700">{gs.recommendedTipMm}</td>
                        <td className="py-2 px-3 text-right">
                          {gates.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setGates((prev) => prev.filter((g) => g.id !== gs.id))}
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                              title={`Supprimer ${gs.label}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: Engineering Diagnostic & Recommendations */}
          {activeTab === 'diagnostic' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Rapport automatique process</span>
                </h3>
                <div className="space-y-2.5">
                  {sim.recommendations.map((rec, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        rec.severity === 'critical'
                          ? 'bg-red-50 border-red-300 text-red-950'
                          : rec.severity === 'warn'
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      }`}
                    >
                      <div className="font-extrabold">{rec.title}</div>
                      <p className="text-[11px] leading-relaxed opacity-90">{rec.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
                  <Wind className="w-4 h-4 text-fuchsia-600" />
                  <span>Lignes de soudure ({sim.weldClusters.length}) &amp; Poches d&apos;air ({sim.airTraps.length})</span>
                </h3>

                {sim.weldClusters.length > 0 ? (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {sim.weldClusters.map((wc, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]">
                        <span className="font-bold text-slate-800">
                          Soudure {wc.sourceA} ↔ {wc.sourceB}
                        </span>
                        <span className="font-mono text-slate-600">
                          ({Math.round(wc.xMm)}, {Math.round(wc.yMm)} mm)
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold uppercase text-[9px] ${
                            wc.severity === 'critique'
                              ? 'bg-red-100 text-red-800'
                              : wc.severity === 'moderee'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {wc.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Aucune ligne de soudure majeure détectée avec cette configuration.</p>
                )}

                {sim.airTraps.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <div className="text-[11px] font-bold text-fuchsia-900">Évents conseillés (0,02 – 0,04 mm) :</div>
                    <div className="flex flex-wrap gap-1.5">
                      {sim.airTraps.map((at, i) => (
                        <span key={i} className="px-2 py-1 rounded bg-fuchsia-50 border border-fuchsia-200 text-[10px] font-mono text-fuchsia-900">
                          X {Math.round(at.xMm)} · Y {Math.round(at.yMm)} mm ({at.fillTimeSec.toFixed(2)}s)
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                  <strong>Note métier :</strong> Ce simulateur résout un champ d&apos;écoulement Hele-Shaw 2D (Loi Cross-WLF) pour pré-dimensionner rapidement les points d&apos;injection, le séquençage bloc chaud et le choix des buses avant validation éléments finis 3D complète.
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
