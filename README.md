<div align="center">
  <img src="./public/icon.svg" alt="Prism Sling Logo" width="88" height="88" />
  <h1>Prism Sling</h1>
  <p>
    <strong>A one-thumb 2D optical physics roguelite built with React, TypeScript, HTML5 Canvas 2D, and Motion.</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/React-19-30343B?style=flat-square&logo=react&logoColor=A9CBE8" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-30343B?style=flat-square&logo=typescript&logoColor=A9CBE8" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Canvas_2D-4x_Substepped-30343B?style=flat-square" alt="Canvas 2D" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-30343B?style=flat-square&logo=tailwindcss&logoColor=B7DCCB" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Vite-8-30343B?style=flat-square&logo=vite&logoColor=F0D99A" alt="Vite 8" />
    <img src="https://img.shields.io/badge/CrazyGames_SDK-v3-30343B?style=flat-square" alt="CrazyGames SDK v3" />
  </p>
</div>

Arrange and rotate frosted-glass prisms on a **4×4 optical grid**, fuse compatible crystals into higher-tier hybrids, level up mid-run with tactical boons and Relics, pull back to sling your orb through high-combo ricochet chains, and conquer a **12-wave campaign** or **deterministic Daily Challenges**.

Designed in a **warm porcelain & frosted pastel aesthetic** (`#F7F6F2` / `#EEECE6`) with zero external image or audio sprite dependencies—every prism, orb, particle effect, and Web Audio chime is rendered and synthesized in real time, packaged cleanly with relative paths (`base: './'`) for CrazyGames iframes, desktop browsers, mobile portrait/landscape viewports, and Capacitor Android exports.

---

## Table of Contents

- [Core Features](#core-features)
- [Gameplay Loop](#gameplay-loop)
- [Prisms, Fusions, Shells & Relics](#prisms-fusions-shells--relics)
- [Controls](#controls)
- [CrazyGames HTML5 SDK v3 Integration](#crazygames-html5-sdk-v3-integration)
- [Architecture](#architecture)
- [Getting Started & Build](#getting-started--build)
- [Verification Checklist](#verification-checklist)

---

## Core Features

- **Warm-Ivory Optical Arena (`ArenaRenderer.ts`)**: HiDPI HTML5 Canvas 2D renderer featuring drifting pastel light washes, subtle optical caustics, wrapping frosted fragments, floating motes, pointer parallax, and full `reducedMotion` accessibility support.
- **4× Substepped 2D Physics (`PhysicsController.ts`)**: Accurate wall reflections, predictive dotted trajectory aiming, radial area blasts, chain lightning arcs, portal warps, and continuous field tick effects.
- **24 Polymorphic Optical Prisms (`Prism.ts` & `PrismRegistry.ts`)**: ScriptableObject-style `PrismDataAsset` metadata paired with polymorphic `onOrbHit(ctx)` and `onFieldTick(ctx)` subclasses across four categories.
- **14 Cross-Category Fusions + Overclock (`FusionSystem.ts`)**: Combine compatible prisms into named hybrid crystals or merge identical prisms to Overclock from Tier 1 up to Tier 3.
- **In-Run & Account Progression (`LevelSystem.ts` & `UpgradeSystem.ts`)**:
  - Mid-run XP curve pauses combat safely into a 3-choice **Level-Up Boon** modal while preserving overflow XP.
  - **5 Relics**, **3 Optional Run Objectives**, and **18 Categorized Permanent Upgrades** (7 Offensive, 5 Defensive, 6 Utility).
  - Dedicated **Statistics & Rank** screen tracking Account Level, lifetime combat/economy metrics, mastery completion, and Daily Challenge history.
- **8 Unlockable Orb Shells (`OrbShellRegistry.ts`)**: Distinct shells (*Standard*, *Ember*, *Frost*, *Shock*, *Split*, *Heavy*, *Void*, *Nova*) with tailored damage, velocity, bounce counts, knockback, and elemental passives.
- **12-Wave Campaign & Seeded Daily Challenges (`WaveDirector.ts` & `DailyChallengeSystem.ts`)**: 8 enemy archetypes including 2 multi-phase bosses (**Aegis Warden** on Wave 6 and **Refractor Sovereign** on Wave 12), plus local-date seeded Daily Challenges (`Mulberry32` PRNG) with 8 daily modifiers and `S`/`A`/`B`/`C` rankings.
- **Zero-Asset Procedural Web Audio (`AudioManager.ts`)**: Pentatonic combo chimes, impact SFX, fusion chords, and boss warnings synthesized via Web Audio API with mobile gesture unlock and CrazyGames platform `muteAudio` override.
- **Resilient Save System & Continue Run (`SaveSystem.ts`)**: Schema-validated `SaveData` v2 (with automatic v1 migration), corrupted-data protection, and active-run auto-save/resume across page refreshes.
- **Adaptive Portrait & Compact Landscape Layout (`GameplayScreen.tsx`)**: Automatically arranges the playfield vertically on portrait phones/tall windows and side-by-side in short landscape iframes (`907×510`, `667×375`) without unmounting the active canvas.

---

## Gameplay Loop

```mermaid
flowchart LR
  MENU["Main Menu Hub"] -->|"Play / Continue / Daily"| BUILD["BUILD Phase (Place, Rotate & Fuse Prisms)"]
  BUILD -->|"Drag Core Launch Zone"| AIMING["AIMING (Predictive Ricochet Preview)"]
  AIMING -->|"Release"| SIM["SIMULATING (4x Substepped Flight & Collisions)"]
  SIM -->|"XP Threshold"| LU["LEVEL_UP Modal (3 Boons)"]
  LU -->|"Pick Boon"| SIM
  SIM -->|"Orbs Expired"| ENEMY["ENEMY_TURN (Burn, Frost Slow, Advance & Snipers)"]
  ENEMY -->|"Core HP > 0"| BUILD
  SIM -->|"Wave Cleared"| REWARD["WAVE_REWARD Draft (3 Picks)"]
  REWARD -->|"Advance Wave"| BUILD
  SIM -->|"Wave 12 Boss Cleared"| VICTORY["VICTORY (Meta Shards & Account XP)"]
  ENEMY -->|"Core HP = 0"| GAMEOVER["GAME_OVER (Meta Shards & Account XP)"]
```

---

## Prisms, Fusions, Shells & Relics

### 24 Optical Prisms

| Category | Shape | Prisms |
| :--- | :--- | :--- |
| **Directional (6)** | Diamond | **Reflector** (mirror bounce +20% DMG), **Splitter** (2–3 beams), **Refractor** (+35° bend & pierce), **Rotator** (redirect along arrow), **Gate Prism** (one-way boost or bounce), **Curve Prism** (lateral arc spin) |
| **Damage (6)** | Triangle | **Flame Prism** (Burn DoT), **Frost Prism** (45% chill slow), **Shock Prism** (chain lightning), **Pierce Prism** (+3 armor-piercing), **Burst Prism** (98px radial blast), **Critical Prism** (+45% crit & +60% crit DMG) |
| **Utility (6)** | Hexagon | **Magnet Prism** (pull & enemy homing), **Echo Prism** (0.3s delayed clone), **Gravity Prism** (pull or repel enemies), **Time Prism** (chill field & +1 bounce), **Portal Prism** (linked warp), **Mirror Prism** (symmetric twin orb) |
| **Advanced (6)** | Octagon | **Void Prism** (3-hit Void Wave pull), **Nova Prism** (6 radial shards), **Chain Prism** (45% shared tether DMG), **Bloom Prism** (auto-firing homing petals), **Wild Prism** (2 random effects), **Astral Prism** (tri-element + crit + astral shards) |

### 14 Cross-Category Fusion Recipes

| Recipe | Inputs | Fused Form |
| :--- | :--- | :--- |
| `solar_mirror` | Reflector + Flame Prism | **Solar Mirror** |
| `arc_splitter` | Splitter + Shock Prism | **Arc Splitter** |
| `cryo_lens` | Refractor + Frost Prism | **Cryo Lens** |
| `rail_focus` | Critical Prism + Pierce Prism | **Rail Focus** |
| `supernova_matrix` | Burst Prism + Nova Prism | **Supernova Matrix** |
| `singularity_core` | Gravity Prism + Void Prism | **Singularity Core** |
| `quantum_relay` | Portal Prism + Echo Prism | **Quantum Relay** |
| `tesla_lattice` | Magnet Prism + Chain Prism | **Tesla Lattice** |
| `chrono_garden` | Time Prism + Bloom Prism | **Chrono Garden** |
| `phase_twin` | Gate Prism + Mirror Prism | **Phase Twin** |
| `chaos_spiral` | Curve Prism + Wild Prism | **Chaos Spiral** |
| `sovereign_array` | Rotator + Astral Prism | **Sovereign Array** |
| `thermal_shock` | Flame Prism + Frost Prism | **Thermal Shock** |
| `overload_coil` | Burst Prism + Shock Prism | **Overload Coil** |

> Additionally, any two identical prisms (or identical fused hybrids) below Tier 3 can be **Overclocked** to Tier + 1 (+40% potency).

### 8 Orb Shells & 5 Run Relics

- **Orb Shells**: **Standard Orb** (default), **Ember Orb** (120 Shards or Wave 4), **Frost Orb** (160 Shards), **Shock Orb** (220 Shards), **Split Orb** (280 Shards), **Heavy Orb** (340 Shards), **Void Orb** (420 Shards), **Nova Orb** (520 Shards or clear Wave 12).
- **Run Relics**: **Glass Capacitor** (+35% first prism hit DMG), **Chromatic Mend** (8× combo heals +5 Core HP), **Kinetic Battery** (+7% DMG per wall bounce), **Shatter Catalyst** (kills launch 2 shards), **Harmonic Lens** (+22% prism potency & +15% XP).

---

## Controls

### Mobile / Touch (One-Thumb)
- **Place Prism**: Tap a prism in the tray, then tap an empty cell on the 4×4 grid.
- **Select / Rotate / Move**: Tap a placed prism to select it; tap again (or press **Rotate**) to rotate 45°; tap another grid cell to move or swap.
- **Fuse Prisms**: Select a prism with compatible targets, tap **Fuse**, then tap a gold-highlighted target prism (or use the quick-fuse chip).
- **Slingshot Launch**: Drag downward from the bottom orb launch zone to preview ricochets; release to launch.
- **In-Flight**: Tap **2× Speed** to accelerate long chains or **Recall** to end the current flight early.

### Desktop / Keyboard
- Mouse click & drag mirrors touch controls.
- `R` — Rotate selected prism 45°
- `Space` — Toggle 1× / 2× simulation speed during flight
- `Esc` — Close open Settings modal or toggle Pause / Resume

---

## CrazyGames HTML5 SDK v3 Integration

Prism Sling ships with official **CrazyGames HTML5 SDK v3** support (`https://sdk.crazygames.com/crazygames-sdk-v3.js` in [index.html](index.html)) via [CrazyGamesService.ts](src/game/CrazyGamesService.ts) and [crazygames.d.ts](src/crazygames.d.ts):

- **Non-Blocking Async Initialization**: Awaits `window.CrazyGames.SDK.init()` cleanly at boot (`main.tsx`) without aborting slower CrazyGames Game Frame handshakes, while falling back automatically when running offline, in `disabled` environments, or on standalone hosts.
- **Lifecycle Tracking**: Emits `loadingStart()` / `loadingStop()` around initialization, `gameplayStart()` only upon entering active gameplay (not on the title screen or menus), `gameplayStop()` on pause/settings/menu/run end, and `happytime()` on campaign/daily victory.
- **Cloud Progress Save + Local Fallback**: Uses `window.CrazyGames.SDK.data` after SDK initialization with automatic fallback to `window.localStorage` if the Data Module is disabled or unavailable.
- **Platform Audio Compliance**: Subscribes to `SDK.game.settings.muteAudio` via `addSettingsChangeListener` so platform mute overrides in-game SFX settings.
- **Relative-Path Production Output**: [vite.config.ts](vite.config.ts) builds with `base: './'` and splits vendor chunks cleanly into `dist/` so every asset loads under CrazyGames CDN subpaths and iframes.

### Packaging for CrazyGames Upload

```bash
npm run build
```

Upload a `.zip` created from the **contents inside `dist/`** (so `index.html` and `assets/` sit directly at the root of the `.zip`, rather than inside an outer `dist/` folder). Enable **Progress Save** in your CrazyGames Developer Portal submission settings to activate cloud data syncing.

---

## Architecture

```text
prism-sling/
├── index.html                          # Entry HTML with CrazyGames SDK v3 script & relative asset links
├── vite.config.ts                      # Vite 8 config (base: './', chunk splitting, Tailwind v4, React)
├── tsconfig.json                       # TypeScript strict bundler configuration
├── capacitor.config.ts                 # Capacitor Android packaging configuration
├── scripts/
│   └── verify-systems.ts               # Core engine, fusion, progression, and SaveSystem v2 verification
├── public/                             # Static favicons & app icons
└── src/
    ├── main.tsx                        # Non-blocking SDK boot gate & React root mount
    ├── App.tsx                         # Screen routing, SDK gameplay lifecycle & keyboard shortcuts
    ├── crazygames.d.ts                 # CrazyGames HTML5 SDK v3 TypeScript declarations
    ├── index.css                       # Porcelain design tokens, 100dvh layout & touch rules
    ├── game/
    │   ├── CrazyGamesService.ts        # Safe async SDK v3 wrapper, diagnostics & Data Module bridge
    │   ├── SaveSystem.ts               # Versioned persistence (v2 + v1 migration + Continue Run)
    │   ├── GameManager.ts              # Central game loop, state machine, level-ups & auto-save
    │   ├── Prism.ts                    # Abstract Prism base class + 24 polymorphic subclasses
    │   ├── PrismRegistry.ts            # Frozen PrismDataAsset definitions & behavior registry
    │   ├── PrismSystem.ts              # 4×4 grid state, portal linking & UID-safe save restore
    │   ├── FusionSystem.ts             # 14 cross-category recipes & Tier 1–3 Overclock rules
    │   ├── OrbShellRegistry.ts         # 8 unlockable Orb Shell specs
    │   ├── OrbController.ts            # Slingshot aim math, active orbs & Echo queue
    │   ├── PhysicsController.ts        # 4× substepped physics, Relics & trajectory prediction
    │   ├── EnemySystem.ts              # 8 enemy archetypes, trailing HP bars & boss phases
    │   ├── WaveDirector.ts             # 12-wave campaign & between-wave reward drafts
    │   ├── LevelSystem.ts              # Run/Account XP curves, Level-Up boons, 5 Relics & Objectives
    │   ├── UpgradeSystem.ts            # 18 categorized permanent upgrades & stat aggregation
    │   ├── DailyChallengeSystem.ts     # Deterministic local-date seeded daily challenges
    │   ├── ArenaRenderer.ts            # HiDPI animated porcelain Canvas 2D renderer
    │   ├── AudioManager.ts             # Procedural Web Audio synthesizer with platform-mute override
    │   ├── ObjectPool.ts               # Pre-allocated pools for particles, rings, arcs & shard motes
    │   ├── rng.ts                      # Mulberry32 PRNG & FNV-1a date hashing
    │   └── types.ts                    # Shared domain & persistence interfaces
    └── components/
        ├── GameplayScreen.tsx          # Responsive portrait/landscape arena, HUD, dock & modals
        ├── TitleScreen.tsx             # Progression Hub, Continue Run & interactive prism preview
        ├── CollectionAndFusionScreen.tsx # 24-Prism Codex & interactive Fusion Lab simulator
        ├── UpgradesScreen.tsx          # 3-category Permanent Upgrade Shop
        ├── ShellsScreen.tsx            # 8 Orb Shells hangar
        ├── DailyChallengeScreen.tsx    # Seeded daily briefing & local history
        ├── StatisticsScreen.tsx        # Account Rank, lifetime combat/economy metrics & mastery
        ├── SettingsModal.tsx           # Audio, shake, reduced motion, tutorial & save reset
        ├── AmbientBackdrop.tsx         # Drifting pastel prism & parallax backdrop
        ├── AnimatedNumber.tsx          # Spring-interpolated numeric counters
        ├── PrismIcon.tsx               # SVG prism & orb shell renderer
        ├── PWAInstallButton.tsx        # Conditional install prompt (auto-hidden in iframes/CrazyGames)
        ├── usePWAInstall.ts            # PWA install prompt hook
        └── motionPresets.ts            # Shared Motion easing curves & transitions
```

---

## Getting Started & Build

### Prerequisites

- Node.js 20+ (or [Bun](https://bun.sh/) 1.x)

### Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (append `?sdk_debug=true` to inspect detailed CrazyGames SDK v3 console diagnostics on any host).

### Lint, System Tests & Production Build

```bash
npm run lint
npx tsx scripts/verify-systems.ts
npm run build
npm run preview
```

### Android Export (Capacitor)

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```

---

## Verification Checklist

- [x] **24 Prisms**: Polymorphic `Prism.onOrbHit(ctx)` verified across all 24 prisms.
- [x] **Level Progression & Relics**: XP curves, `LEVEL_UP` pause/resume with overflow XP carry, 5 Relics, and 3 Run Objectives verified.
- [x] **18 Categorized Permanent Upgrades**: Offensive (7), Defensive (5), and Utility (6) trees verified.
- [x] **SaveSystem v2 & Continue Run**: Schema sanitization, v1→v2 migration, corrupted-save safety, and active-run auto-save/restore verified.
- [x] **Daily Challenges**: Deterministic date seeding, reward multipliers, and first-clear bonuses verified.
- [x] **CrazyGames SDK v3 & Responsive Iframe Build**: `tsc --noEmit`, `verify-systems.ts`, `vite build` (`base: './'`), and subpath iframe verification verified cleanly.
