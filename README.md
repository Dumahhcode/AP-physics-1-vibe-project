# Pendulum Motion with Air Resistance

## Overview

This project is an interactive physics simulation that compares an **ideal pendulum** to a **realistic pendulum experiencing air resistance**.

In AP Physics 1, pendulums are usually modeled as ideal systems. This means air resistance is ignored, mechanical energy is conserved, and the pendulum continues swinging without losing amplitude. In the real world, however, pendulums lose energy over time because of drag from the air or fluid around them.

This simulation goes beyond the normal AP Physics 1 model by adding a drag force based on fluid density, bob surface area, drag coefficient, and speed.

## Project Claim

**Air resistance causes a pendulum to lose mechanical energy, and the effect becomes stronger when fluid density, surface area, or speed increases.**

## Features

- Side-by-side comparison of an ideal pendulum and a drag pendulum
- Adjustable pendulum length
- Adjustable bob mass
- Adjustable initial angle
- Adjustable bob radius / surface area
- Adjustable drag coefficient
- Environment presets:
  - Earth air
  - Mars atmosphere
  - Water
  - Custom
- Live angle and angular velocity values
- Live kinetic, potential, and total mechanical energy values
- Angle vs. time graph
- Total energy vs. time graph
- Pause, play, and reset controls

## Physics Background

### Ideal Pendulum

An ideal pendulum assumes there is no air resistance or friction. Because of this, the pendulum’s total mechanical energy stays constant.

As the pendulum swings downward, gravitational potential energy turns into kinetic energy. As it swings upward, kinetic energy turns back into gravitational potential energy.

In an ideal system:

```math
E_{total} = KE + PE