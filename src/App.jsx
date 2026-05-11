import { useCallback, useEffect, useRef, useState } from "react";
import {
  crossSectionAreaFromRadius,
  stepPendulumsEulerCromer,
  totalMechanicalEnergy_J,
  wrapAnglePi,
} from "./physics.js";

const DT = 0.0005;
const MAX_CATCH_UP_S = 0.12;
const SCALE_PX = 122;
const MAX_HISTORY_POINTS = 500;
const GRAPH_SAMPLE_INTERVAL_S = 1 / 15;
const UI_UPDATE_INTERVAL_S = 0.1;

const ENV_PRESETS = {
  earth: { label: "Earth air", rho: 1.225 },
  mars: { label: "Mars atmosphere", rho: 0.02 },
  water: { label: "Water", rho: 997 },
  custom: { label: "Custom", rho: 1.225 },
};

function fmt(n, decimals = 3) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  return n.toFixed(decimals);
}

function fmtSci(n, decimals = 2) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1000 || (Math.abs(n) < 0.01 && n !== 0)) return n.toExponential(decimals);
  return n.toFixed(decimals);
}

function drawPendulum(canvas, L_m, thetaIdeal, thetaDrag, paused) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const pivotY = h * 0.12;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(148,163,184,0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(226,232,240,0.9)";
  ctx.font = "13px DM Sans, sans-serif";
  ctx.fillText(paused ? "Paused" : "Running", 12, 22);

  ctx.strokeStyle = "rgba(148,163,184,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 36, pivotY);
  ctx.lineTo(cx + 36, pivotY);
  ctx.stroke();

  function drawArm(theta, color, lineWidth, dash) {
    const xb = cx + L_m * SCALE_PX * Math.sin(theta);
    const yb = pivotY + L_m * SCALE_PX * Math.cos(theta);
    ctx.save();
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    ctx.lineTo(xb, yb);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(xb, yb, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(15,23,42,0.35)";
    ctx.beginPath();
    ctx.arc(xb - 3, yb - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawArm(thetaIdeal, "#38bdf8", 2.5, [6, 5]);
  drawArm(thetaDrag, "#fb923c", 2.5, []);
}

function drawSeriesChart(canvas, series, colors) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 44, r: 8, t: 10, b: 22 };
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;

  ctx.fillStyle = "rgba(15,23,42,0.5)";
  ctx.fillRect(pad.l, pad.t, innerW, innerH);

  if (!series.some((s) => s.points.length >= 2)) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px DM Sans, sans-serif";
    ctx.fillText("Collecting data...", pad.l + 10, pad.t + innerH / 2);
    return;
  }

  let tMin = Infinity;
  let tMax = -Infinity;
  series.forEach((s) => {
    s.points.forEach(([t]) => {
      tMin = Math.min(tMin, t);
      tMax = Math.max(tMax, t);
    });
  });
  if (tMax <= tMin) tMax = tMin + 1;

  let yMin = Infinity;
  let yMax = -Infinity;
  series.forEach((s) => {
    s.points.forEach(([, v]) => {
      yMin = Math.min(yMin, v);
      yMax = Math.max(yMax, v);
    });
  });
  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }
  const padY = (yMax - yMin) * 0.08 || 0.1;
  yMin -= padY;
  yMax += padY;

  function xScale(t) {
    return pad.l + ((t - tMin) / (tMax - tMin)) * innerW;
  }
  function yScale(v) {
    return pad.t + innerH - ((v - yMin) / (yMax - yMin)) * innerH;
  }

  if (yMin < 0 && yMax > 0) {
    ctx.strokeStyle = "rgba(148,163,184,0.25)";
    ctx.lineWidth = 1;
    const y0 = yScale(0);
    ctx.beginPath();
    ctx.moveTo(pad.l, y0);
    ctx.lineTo(pad.l + innerW, y0);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(148,163,184,0.15)";
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.l, pad.t, innerW, innerH);

  series.forEach((s, i) => {
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 2;
    ctx.beginPath();
    s.points.forEach(([t, v], idx) => {
      const px = xScale(t);
      const py = yScale(v);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  });

  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px JetBrains Mono, monospace";
  ctx.fillText(`${fmt(tMin, 2)} s`, pad.l, h - 6);
  const tw = ctx.measureText(`${fmt(tMax, 2)} s`).width;
  ctx.fillText(`${fmt(tMax, 2)} s`, pad.l + innerW - tw, h - 6);
}

export default function App() {
  const [lengthM, setLengthM] = useState(1.2);
  const [massKg, setMassKg] = useState(1);
  const [angleDeg, setAngleDeg] = useState(30);
  const [radiusM, setRadiusM] = useState(0.045);
  const [dragCoeff, setDragCoeff] = useState(0.47);
  const [environment, setEnvironment] = useState("earth");
  const [fluidDensity, setFluidDensity] = useState(ENV_PRESETS.earth.rho);
  const [gravity, setGravity] = useState(9.81);
  const [paused, setPaused] = useState(false);

  const [idealReadout, setIdealReadout] = useState({ theta: 0, omega: 0 });
  const [dragReadout, setDragReadout] = useState({ theta: 0, omega: 0 });
  const [energyReadout, setEnergyReadout] = useState({
    idealTotal: 0,
    dragTotal: 0,
    dragLossPct: 0,
    area: crossSectionAreaFromRadius(radiusM),
  });

  const sim = useRef({
    t: 0,
    thetaIdeal: 0,
    omegaIdeal: 0,
    thetaDrag: 0,
    omegaDrag: 0,
  });
  const initialDragEnergyRef = useRef(0);

  const historyRef = useRef({
    times: [],
    angIdeal: [],
    angDrag: [],
    energyIdeal: [],
    energyDrag: [],
  });

  const canvasPend = useRef(null);
  const canvasAng = useRef(null);
  const canvasEn = useRef(null);

  const paramsRef = useRef({
    lengthM,
    massKg,
    gravity,
    radiusM,
    dragCoeff,
    fluidDensity,
    paused,
  });

  useEffect(() => {
    paramsRef.current = {
      lengthM,
      massKg,
      gravity,
      radiusM,
      dragCoeff,
      fluidDensity,
      paused,
    };
  }, [lengthM, massKg, gravity, radiusM, dragCoeff, fluidDensity, paused]);

  const lastFrameMsRef = useRef(null);
  const rafRef = useRef(null);
  const lastGraphSampleTRef = useRef(0);
  const lastUiUpdateMsRef = useRef(0);
  const graphDirtyRef = useRef(true);

  const hardResetAngles = useCallback((deg) => {
    const th0 = (deg * Math.PI) / 180;
    sim.current = {
      t: 0,
      thetaIdeal: th0,
      omegaIdeal: 0,
      thetaDrag: th0,
      omegaDrag: 0,
    };
    historyRef.current = { times: [], angIdeal: [], angDrag: [], energyIdeal: [], energyDrag: [] };
    lastFrameMsRef.current = null;
    lastGraphSampleTRef.current = 0;
    lastUiUpdateMsRef.current = 0;
    graphDirtyRef.current = true;

    const pr = paramsRef.current;
    const area = crossSectionAreaFromRadius(pr.radiusM);
    const e0 = totalMechanicalEnergy_J(pr.massKg, pr.gravity, pr.lengthM, th0, 0);
    initialDragEnergyRef.current = e0;

    setIdealReadout({ theta: wrapAnglePi(th0), omega: 0 });
    setDragReadout({ theta: wrapAnglePi(th0), omega: 0 });
    setEnergyReadout({
      idealTotal: e0,
      dragTotal: e0,
      dragLossPct: 0,
      area,
    });
  }, []);

  useEffect(() => {
    hardResetAngles(angleDeg);
  }, [lengthM, massKg, angleDeg, gravity, radiusM, dragCoeff, fluidDensity, hardResetAngles]);

  const resetManual = () => {
    hardResetAngles(angleDeg);
    setPaused(false);
  };

  const applyEnvironment = (envKey) => {
    setEnvironment(envKey);
    if (envKey !== "custom") {
      setFluidDensity(ENV_PRESETS[envKey].rho);
    }
  };

  useEffect(() => {
    const pend = canvasPend.current;
    const cAng = canvasAng.current;
    const cEn = canvasEn.current;
    if (!pend || !cAng || !cEn) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function sizeCanvas(el, cssW, cssH) {
      el.width = Math.floor(cssW * dpr);
      el.height = Math.floor(cssH * dpr);
      el.style.width = `${cssW}px`;
      el.style.height = `${cssH}px`;
      const ctx = el.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function layout() {
      const w = pend.parentElement.clientWidth;
      sizeCanvas(pend, w, Math.min(360, Math.max(260, w * 0.55)));
      sizeCanvas(cAng, w, 180);
      sizeCanvas(cEn, w, 180);
      graphDirtyRef.current = true;
    }

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(pend.parentElement);

    const frame = (nowMs) => {
      const pr = paramsRef.current;
      if (lastFrameMsRef.current === null) lastFrameMsRef.current = nowMs;
      let dtReal = (nowMs - lastFrameMsRef.current) / 1000;
      lastFrameMsRef.current = nowMs;
      if (dtReal > MAX_CATCH_UP_S) dtReal = MAX_CATCH_UP_S;

      if (!pr.paused) {
        let remaining = dtReal;
        const s = sim.current;
        const hist = historyRef.current;
        while (remaining > 0) {
          const h = Math.min(DT, remaining);
          const next = stepPendulumsEulerCromer(
            s,
            {
              L_m: pr.lengthM,
              g_mps2: pr.gravity,
              mass_kg: pr.massKg,
              rho_kgpm3: pr.fluidDensity,
              Cd: pr.dragCoeff,
              area_m2: crossSectionAreaFromRadius(pr.radiusM),
            },
            h
          );
          s.thetaIdeal = next.thetaIdeal;
          s.omegaIdeal = next.omegaIdeal;
          s.thetaDrag = next.thetaDrag;
          s.omegaDrag = next.omegaDrag;
          s.t += h;

          if (s.t - lastGraphSampleTRef.current >= GRAPH_SAMPLE_INTERVAL_S) {
            lastGraphSampleTRef.current = s.t;
            hist.times.push(s.t);
            hist.angIdeal.push(s.thetaIdeal);
            hist.angDrag.push(s.thetaDrag);
            hist.energyIdeal.push(
              totalMechanicalEnergy_J(pr.massKg, pr.gravity, pr.lengthM, s.thetaIdeal, s.omegaIdeal)
            );
            hist.energyDrag.push(
              totalMechanicalEnergy_J(pr.massKg, pr.gravity, pr.lengthM, s.thetaDrag, s.omegaDrag)
            );
            if (hist.times.length > MAX_HISTORY_POINTS) {
              const trim = hist.times.length - MAX_HISTORY_POINTS;
              hist.times.splice(0, trim);
              hist.angIdeal.splice(0, trim);
              hist.angDrag.splice(0, trim);
              hist.energyIdeal.splice(0, trim);
              hist.energyDrag.splice(0, trim);
            }
            graphDirtyRef.current = true;
          }

          remaining -= h;
        }
      }

      const s = sim.current;
      const pr2 = paramsRef.current;
      const idealTotal = totalMechanicalEnergy_J(
        pr2.massKg,
        pr2.gravity,
        pr2.lengthM,
        s.thetaIdeal,
        s.omegaIdeal
      );
      const dragTotal = totalMechanicalEnergy_J(
        pr2.massKg,
        pr2.gravity,
        pr2.lengthM,
        s.thetaDrag,
        s.omegaDrag
      );
      const e0 = Math.max(initialDragEnergyRef.current, 1e-9);
      const dragLossPct = Math.max(0, ((e0 - dragTotal) / e0) * 100);

      if (nowMs - lastUiUpdateMsRef.current >= UI_UPDATE_INTERVAL_S * 1000) {
        lastUiUpdateMsRef.current = nowMs;
        setIdealReadout({ theta: wrapAnglePi(s.thetaIdeal), omega: s.omegaIdeal });
        setDragReadout({ theta: wrapAnglePi(s.thetaDrag), omega: s.omegaDrag });
        setEnergyReadout({
          idealTotal,
          dragTotal,
          dragLossPct,
          area: crossSectionAreaFromRadius(pr2.radiusM),
        });
      }

      drawPendulum(pend, pr2.lengthM, s.thetaIdeal, s.thetaDrag, pr2.paused);

      if (graphDirtyRef.current) {
        const hist = historyRef.current;
        const ptsIdealAngle = hist.times.map((t, i) => [t, hist.angIdeal[i]]);
        const ptsDragAngle = hist.times.map((t, i) => [t, hist.angDrag[i]]);
        drawSeriesChart(cAng, [{ points: ptsIdealAngle }, { points: ptsDragAngle }], ["#38bdf8", "#fb923c"]);

        const ptsIdealE = hist.times.map((t, i) => [t, hist.energyIdeal[i]]);
        const ptsDragE = hist.times.map((t, i) => [t, hist.energyDrag[i]]);
        drawSeriesChart(cEn, [{ points: ptsIdealE }, { points: ptsDragE }], ["#7dd3fc", "#fdba74"]);
        graphDirtyRef.current = false;
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <header>
        <h1>Pendulum Lab: Ideal vs Drag</h1>
        <p className="subtitle">
          Compare an ideal pendulum (no air resistance) against a pendulum moving through a fluid
          with quadratic drag.
        </p>
      </header>

      <div className="grid-main">
        <div>
          <div className="card">
            <h2>Simulation</h2>
            <div className="canvas-wrap">
              <canvas ref={canvasPend} aria-label="Pendulum animation" />
            </div>
            <div className="legend">
              <span>
                <i className="swatch lin" /> Ideal pendulum (no drag)
              </span>
              <span>
                <i className="swatch non" /> Drag pendulum (<code>F_d = 1/2 rho C_d A v^2</code>)
              </span>
            </div>
          </div>

          <div className="card">
            <h2>Graphs</h2>
            <p className="graph-title">Angle theta vs time (rad)</p>
            <div className="canvas-wrap">
              <canvas ref={canvasAng} aria-label="Angle versus time chart" />
            </div>
            <p className="graph-title" style={{ marginTop: "0.75rem" }}>
              Total mechanical energy vs time (J)
            </p>
            <div className="canvas-wrap">
              <canvas ref={canvasEn} aria-label="Energy versus time chart" />
            </div>
          </div>

          <div className="card prose">
            <h2>Physics Explanation</h2>
            <h3>Ideal AP Physics 1 model</h3>
            <p>
              In an ideal AP Physics 1 pendulum, we ignore air resistance and friction. That
              means total mechanical energy stays about constant as energy shifts between
              kinetic and potential forms.
            </p>
            <h3>Realistic model with drag</h3>
            <p>
              In the realistic model, the bob experiences drag force from the fluid it moves
              through. We model this with <code>F_d = (1/2) rho C_d A v^2</code>.
            </p>
            <h3>What makes drag stronger</h3>
            <ul>
              <li>higher fluid density (<code>rho</code>)</li>
              <li>larger cross-sectional area (<code>A</code>)</li>
              <li>higher speed (<code>v</code>)</li>
              <li>higher drag coefficient (<code>C_d</code>)</li>
            </ul>
            <h3>What that means in this simulation</h3>
            <p>
              This is why a pendulum in water slows down much faster than one in air. Water has
              much greater density, so drag force is much larger.
            </p>
            <p>
              A larger bob with the same mass can also slow down faster, because it has more
              cross-sectional area pushing through the fluid.
            </p>
            <p>
              Mars has a much thinner atmosphere than Earth, so the same pendulum experiences
              less air drag on Mars.
            </p>
            <p>
              The energy graph shows this clearly: the ideal pendulum stays roughly constant in
              total mechanical energy, while the drag pendulum loses mechanical energy over time.
            </p>
          </div>

          <div className="card prose">
            <h2>Project Claim</h2>
            <p>
              Air resistance causes a pendulum to lose mechanical energy, and the effect becomes
              stronger when fluid density, surface area, or speed increases.
            </p>
          </div>
        </div>

        <aside>
          <div className="card">
            <h2>Controls</h2>
            <div className="controls-grid">
              <div className="control-row">
                <label>
                  <span>Length <strong>L</strong></span>
                  <span className="value-pill">{fmt(lengthM, 2)} m</span>
                </label>
                <input type="range" min={0.3} max={2.5} step={0.01} value={lengthM} onChange={(e) => setLengthM(Number(e.target.value))} />
              </div>

              <div className="control-row">
                <label>
                  <span>Mass <strong>m</strong></span>
                  <span className="value-pill">{fmt(massKg, 2)} kg</span>
                </label>
                <input type="range" min={0.2} max={5} step={0.05} value={massKg} onChange={(e) => setMassKg(Number(e.target.value))} />
              </div>

              <div className="control-row">
                <label>
                  <span>Initial angle <strong>theta0</strong></span>
                  <span className="value-pill">{fmt(angleDeg, 1)} deg</span>
                </label>
                <input type="range" min={2} max={88} step={1} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} />
              </div>

              <div className="control-row">
                <label>
                  <span>Bob radius <strong>r</strong></span>
                  <span className="value-pill">{fmt(radiusM, 3)} m</span>
                </label>
                <input type="range" min={0.01} max={0.12} step={0.001} value={radiusM} onChange={(e) => setRadiusM(Number(e.target.value))} />
              </div>

              <div className="control-row">
                <label>
                  <span>Drag coefficient <strong>Cd</strong></span>
                  <span className="value-pill">{fmt(dragCoeff, 2)}</span>
                </label>
                <input type="range" min={0.05} max={1.5} step={0.01} value={dragCoeff} onChange={(e) => setDragCoeff(Number(e.target.value))} />
              </div>

              <div className="control-row">
                <label>
                  <span>Environment / fluid</span>
                </label>
                <select
                  value={environment}
                  onChange={(e) => applyEnvironment(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.5rem",
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    background: "var(--bg-elevated)",
                    color: "var(--text)",
                  }}
                >
                  <option value="earth">{ENV_PRESETS.earth.label}</option>
                  <option value="mars">{ENV_PRESETS.mars.label}</option>
                  <option value="water">{ENV_PRESETS.water.label}</option>
                  <option value="custom">{ENV_PRESETS.custom.label}</option>
                </select>
              </div>

              <div className="control-row">
                <label>
                  <span>Fluid density <strong>rho</strong></span>
                  <span className="value-pill">{fmt(fluidDensity, 3)} kg/m^3</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1100}
                  step={0.5}
                  value={fluidDensity}
                  onChange={(e) => {
                    setEnvironment("custom");
                    setFluidDensity(Number(e.target.value));
                  }}
                />
              </div>

              <div className="control-row">
                <label>
                  <span>Gravity <strong>g</strong></span>
                  <span className="value-pill">{fmt(gravity, 2)} m/s^2</span>
                </label>
                <input type="range" min={1.62} max={15} step={0.01} value={gravity} onChange={(e) => setGravity(Number(e.target.value))} />
              </div>

              <div className="btn-row">
                <button type="button" className="btn-primary" onClick={() => setPaused((p) => !p)}>
                  {paused ? "Play" : "Pause"}
                </button>
                <button type="button" className="btn-secondary" onClick={resetManual}>
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Live values</h2>
            <p className="note" style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 0 }}>
              Environment: <strong style={{ color: "#a5b4fc" }}>{ENV_PRESETS[environment].label}</strong>
              {" • "}rho = <strong style={{ color: "#a5b4fc" }}>{fmt(fluidDensity, 3)} kg/m^3</strong>
              {" • "}A = <strong style={{ color: "#a5b4fc" }}>{fmtSci(energyReadout.area, 4)} m^2</strong>
            </p>

            <h3 className="graph-title">Ideal pendulum</h3>
            <div className="stats-grid">
              <div className="stat linear">
                <div className="k">Angle theta</div>
                <div className="v">{fmt(idealReadout.theta, 4)} rad</div>
              </div>
              <div className="stat linear">
                <div className="k">Angular velocity omega</div>
                <div className="v">{fmt(idealReadout.omega, 4)} rad/s</div>
              </div>
              <div className="stat linear">
                <div className="k">Total energy</div>
                <div className="v">{fmtSci(energyReadout.idealTotal)} J</div>
              </div>
            </div>

            <h3 className="graph-title" style={{ marginTop: "0.85rem" }}>Drag pendulum</h3>
            <div className="stats-grid">
              <div className="stat nonlinear">
                <div className="k">Angle theta</div>
                <div className="v">{fmt(dragReadout.theta, 4)} rad</div>
              </div>
              <div className="stat nonlinear">
                <div className="k">Angular velocity omega</div>
                <div className="v">{fmt(dragReadout.omega, 4)} rad/s</div>
              </div>
              <div className="stat nonlinear">
                <div className="k">Total energy</div>
                <div className="v">{fmtSci(energyReadout.dragTotal)} J</div>
              </div>
              <div className="stat nonlinear">
                <div className="k">Percent energy lost</div>
                <div className="v">{fmt(energyReadout.dragLossPct, 2)} %</div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <footer className="note">
        Both models use <code>alpha = -(g/L)sin(theta)</code>. Drag model adds
        <code> alpha_drag = -sign(omega) * (0.5 * rho * Cd * A * omega^2) / m</code>.
      </footer>
    </>
  );
}
