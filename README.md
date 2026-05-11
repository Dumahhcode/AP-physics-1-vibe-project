# Pendulum Motion with Air Resistance

## Overview

In AP Physics 1, pendulum problems are often treated as **ideal**: the bob swings without air resistance, so **mechanical energy is conserved** as energy moves between kinetic and gravitational potential forms. That simplification makes the math easier and helps you focus on periods, energy, and simple harmonic motion ideas.

This project is an **interactive simulation** that keeps that **ideal pendulum** for comparison, but also runs a **realistic pendulum** that experiences **fluid drag** (modeled like air resistance). You can change length, mass, release angle, bob size, drag coefficient, gravity, and fluid density—including presets for **Earth air**, **Mars atmosphere**, **water**, or a **custom** density.

## Project Claim

**Air resistance causes a pendulum to lose mechanical energy, and the effect becomes stronger when fluid density, surface area, or speed increases.**

## Features

- **Side-by-side comparison** of an ideal pendulum and a drag pendulum (same starting length, mass, angle, and gravity)
- **Adjustable pendulum length**
- **Adjustable bob mass**
- **Adjustable starting angle**
- **Adjustable bob radius** (used to estimate cross-sectional area)
- **Adjustable drag coefficient** $C_d$
- **Environment presets**: Earth air, Mars atmosphere, water, and custom fluid density
- **Live values**: angle, angular velocity, total mechanical energy, percent energy lost, current area, and density
- **Graphs**: angle vs. time and total mechanical energy vs. time (ideal vs. drag)
- **Pause, play, and reset** controls

## Physics Background

### Ideal pendulum model

For a simple pendulum, the restoring effect comes from gravity. Using $\theta$ as the angle measured from the **bottom** (vertical equilibrium), the angular acceleration of an ideal pendulum (no drag) is:

$$
\alpha = -\frac{g}{L}\sin\theta
$$

Without drag, the pendulum–Earth system’s **mechanical energy stays constant** (ignoring numerical simulation error).

### Realistic drag model

In reality, the bob pushes fluid out of the way as it moves. This project uses a common **quadratic drag** model for the drag force magnitude:

$$
F_{\text{drag}}=\tfrac12 \rho C_d A v^2
$$

where $\rho$ is fluid density, $C_d$ is the drag coefficient, $A$ is cross-sectional area, and $v$ is speed.

Drag **increases** when:

- **Fluid density** $\rho$ increases  
- **Cross-sectional area** $A$ increases  
- **Speed** $v$ increases  
- **Drag coefficient** $C_d$ increases  

### Mechanical energy conservation (ideal vs. realistic)

- **Ideal pendulum**: total mechanical energy $E=KE+PE$ remains approximately **constant** over time.  
- **Drag pendulum**: drag does **negative work**, so total mechanical energy **decreases** over time (energy is transferred to the fluid and dissipated as heat/turbulence in real life—this simulation does not track that internal energy).

### Why larger surface area usually means more drag

If two bobs have the same mass but one is “wider,” it typically presents a **larger cross-sectional area** $A$. Since drag force scales with $A$, the wider bob experiences **more opposing force** at the same speed (other factors equal).

### Why denser fluids cause more drag (same equation)

For the model used here, drag scales with $\rho$. A denser fluid means more mass gets accelerated/deflected per second for the same motion, so the drag force is larger (other factors equal).

### Why water slows the pendulum much faster than air

Water has a fluid density on the order of **~1000 kg/m³**, while air near Earth’s surface is about **~1.2 kg/m³**. Even before considering other effects, the $\rho$ in the drag formula is vastly larger for water—so drag forces can be **orders of magnitude stronger** in water than in air for similar speeds and geometry.

### Why Mars atmosphere produces less drag than Earth air (in this model)

Mars’s atmosphere is **much thinner** than Earth’s. That corresponds to a **much smaller air density** $\rho$, so the modeled drag force is **much smaller**, and the pendulum behaves **closer to ideal** than it would on Earth (other settings equal).

**Note:** Gravity on Mars is also different from Earth in real life; this simulation lets you adjust $g$ separately, while presets mainly illustrate **density differences**.

## Equations Used

**Ideal pendulum angular acceleration:**

$$
\alpha = -\frac{g}{L}\sin\theta
$$

**Tangential speed:**

$$
v = L\omega
$$

**Drag force (quadratic drag model):**

$$
F_{\text{drag}}=\tfrac12 \rho C_d A v^2
$$

**Drag torque (magnitude; direction opposes motion):**

$$
\tau_{\text{drag}} = F_{\text{drag}}\,L
$$

**Moment of inertia for a point-mass pendulum bob (about the pivot):**

$$
I = mL^2
$$

**Angular acceleration caused by drag torque:**

$$
\alpha_{\text{drag}} = \frac{\tau_{\text{drag}}}{I}
$$

**Height of the bob above the lowest point of the swing:**

$$
h = L(1-\cos\theta)
$$

**Potential energy:**

$$
PE = mgh
$$

**Kinetic energy:**

$$
KE = \tfrac12 mv^2
$$

**Total mechanical energy:**

$$
E = KE + PE
$$

## How This Goes Beyond AP Physics 1

AP Physics 1 spends a lot of time on **idealized models** so you can learn core ideas cleanly. This project adds a **real-world energy-loss mechanism**: drag depends on $\rho$, $C_d$, $A$, and speed, so you can see **how quickly “realistic” motion diverges from ideal motion** when fluid conditions change.

## How to Use the Simulation

1. Start from defaults or **choose an environment preset** (this sets a representative fluid density in the app).  
2. Adjust **mass**, **length**, **starting angle**, **bob radius** (area), **drag coefficient**, and **gravity** as needed.  
3. Press **Play** and watch the two pendulums diverge.  
4. Compare the **ideal pendulum** (no drag) to the **drag pendulum** (fluid resistance).  
5. Watch the **energy graph**: ideal total energy should stay nearly flat, while drag total energy trends downward.

## Environment Presets

These presets are meant as **classroom-friendly reference values** for comparison. In the app, **fluid density** updates with the preset, while **gravity** is controlled separately via the gravity slider.

| Environment | Fluid density $\rho$ | Suggested gravity $g$ (example) |
|-------------|------------------------|-----------------------------------|
| **Earth air** | $1.225\ \mathrm{kg/m}^3$ | $9.81\ \mathrm{m/s}^2$ |
| **Mars atmosphere** | about $0.020\ \mathrm{kg/m}^3$ | $3.71\ \mathrm{m/s}^2$ |
| **Water** | $1000\ \mathrm{kg/m}^3$ | $9.81\ \mathrm{m/s}^2$ |
| **Custom** | user-controlled | user-controlled |

## What the Graphs Show

- **Angle vs. time**: The drag pendulum typically **loses amplitude** faster than the ideal case because energy is removed from the mechanical system by drag.  
- **Energy vs. time**: The ideal pendulum’s **total energy** should stay **roughly constant** (with tiny wiggles from numerical integration). The drag pendulum’s **total energy decreases** over time.  
- **Water vs. air**: With water’s much larger density, the modeled drag is much stronger, so the **energy curve drops faster** than in air (for similar geometry and motion).

## How to Run the Project

From the project folder:

```bash
npm install
npm run dev
```

Then open the local address shown in the terminal (commonly `http://localhost:5173`) in your web browser.

Optional production build:

```bash
npm run build
npm run preview
```

## File Structure

```text
apphysics_sim/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── physics.js
    └── index.css
```

## Limitations

- The bob is modeled using a **point-mass pendulum** style $I=mL^2$ for the rotational part used here; real spheres have more detailed rotational inertia if you spin them, but this project focuses on **swing motion** with a simplified bob model.
- The **drag model is simplified** (quadratic drag with constant $C_d$); real drag can depend strongly on flow conditions.
- Real pendulums also lose energy from **pivot friction**, string stretch, and other effects not modeled here.
- **Water** (and fluids in general) involves added mass, buoyancy, and complex flow; this simulation is a **learning tool**, not a full fluid simulation.
- **Numerical integration** can introduce small energy drift even in the ideal case; that’s normal in computer simulations.

## Future Improvements

- Add **pivot friction** and other dissipative effects  
- Add different **bob shapes** (sphere vs. flat plate) with different effective area  
- Add **Reynolds number** ideas and richer laminar/turbulent drag models  
- **Export graph data** (CSV) for lab write-ups  
- Add **slow-motion mode** for clearer classroom demos  

## Presentation Summary

In this project, I compared an **ideal AP Physics 1 pendulum** (no air resistance) to a more realistic pendulum with **fluid drag**. Using the same starting length, mass, and release angle, the ideal pendulum keeps **roughly constant total mechanical energy**, while the drag pendulum **loses energy over time** because the fluid does negative work on the bob. By switching environments—like **Earth air**, **Mars’s thin atmosphere**, or **water**—you can see how **density and bob size** change how quickly energy is removed, which shows up directly on the **energy vs. time** graph.
#   A P - p h y s i c s - 1 - v i b e - p r o j e c t  
 