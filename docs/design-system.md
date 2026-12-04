# NotAlone Design System & Visual Architecture

## 1. Design Philosophy
NotAlone is designed to help college students overcome loneliness and build genuine human connections in small offline campus groups (6–10 people).
The visual aesthetic reflects warmth, human presence, authenticity, and college life:
- **Welcoming & Human:** Natural organic tones replacing cold purple/blue tech SaaS gradients.
- **Editorial & Refined:** Warm serif typography paired with a clean geometric sans-serif.
- **Calm & Restrained:** Subtle borders, natural drop-shadows, zero neon glows, zero crypto aesthetic.

---

## 2. Color Palette & Semantic Tokens

| Token | Hex | Role & Usage |
|---|---|---|
| **Primary Background** | `#F7F5EF` | Soft warm cream surface across the entire application |
| **Forest Green (Brand)** | `#244C3B` | Deep natural green used for primary brand elements, active states, and buttons |
| **Sage** | `#A7B9A1` | Calming secondary green used for badges, subtle borders, and secondary highlights |
| **Primary Text** | `#242824` | High-contrast deep charcoal text (WCAG AAA compliant) |
| **Secondary Text** | `#777B72` | Muted stone gray for descriptions, timestamps, and captions |
| **Muted Terracotta (Accent)** | `#C98569` | Warm terracotta accent used sparingly for alerts, spots, and highlights |
| **Card / Paper Surface** | `#FFFFFF` | Crisp white cards with gentle natural borders (`#E5E0D5`) |

---

## 3. Typography Hierarchy

- **Editorial Serif:** `Instrument Serif` — used for large hero headlines, section headers, and title cards to evoke editorial quality and warmth.
- **Modern Sans-Serif:** `Plus Jakarta Sans` & `Inter` — used for body copy, microcopy, form inputs, buttons, and navigation.

```css
/* Typography Scale */
h1.hero-title  { font-family: 'Instrument Serif', Georgia, serif; font-size: 3.5rem - 4.5rem; }
h2.section-heading { font-family: 'Instrument Serif', Georgia, serif; font-size: 2.25rem - 3rem; }
body, input, button { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; }
```

---

## 4. Three.js / React Three Fiber Hero Experience

Located in `client/src/features/landing/ConnectionSculpture.tsx`:
- **Concept:** An abstract organic connection sculpture consisting of intertwined nodes and rings symbolizing campus friendship networks.
- **Components:**
  - Anchor Ring in Forest Green (`#244C3B`) with mild roughness and metalness.
  - Interlocking Ring in Translucent Sage (`#A7B9A1`) using `MeshPhysicalMaterial` transmission.
  - Orbiting Ring in Warm Cream (`#EDEAE1`).
  - Core Center Sphere representing gathering nodes with subtle harmonic pulsation.
  - Satellite Accent Sphere in Muted Terracotta (`#C98569`).
- **Performance & Accessibility:**
  - Wrapped in `<Float>` for smooth natural floating.
  - Subtle pointer parallax response based on normalized mouse coordinates.
  - Automatic WebGL context detection.
  - Automatic `prefers-reduced-motion` detection falling back to a lightweight, static organic visual.

---

## 5. UI Kit Components

- **Button (`Button.tsx`):**
  - Variants: `forest` (primary), `sage`, `terracotta`, `outline`, `ghost`, `danger`.
  - Subtle hover lift with `shadow-sm` and smooth transition.
- **Card (`Card.tsx`):**
  - Warm white paper surface (`#FFFFFF`), subtle border (`#E5E0D5`), soft shadow (`shadow-soft`), optional hover elevation.
- **Badge (`Badge.tsx`):**
  - Variants: `forest`, `sage`, `terracotta`, `neutral`.
- **Forms (`Input.tsx`, `Select.tsx`, `Textarea.tsx`):**
  - Clean white fields with `#E5E0D5` borders, focus ring in forest green tint (`ring-forest/20`), accessible labels and error states.
- **Layout & Navigation (`Navbar.tsx`, `BottomNav.tsx`, `Footer.tsx`):**
  - Sticky warm header with frosted natural blur (`backdrop-blur-md bg-[#F7F5EF]/90`).
  - Mobile bottom navigation bar for quick thumb reach on mobile devices.
  - Minimalist institutional footer with Thapar University verification notes.
