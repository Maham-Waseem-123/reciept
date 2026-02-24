<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/24bd7bcd-8edb-43db-812b-b40a00a19fb1

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
For Gemini-3.1 Pro follow the given prompt:

Create a single-file, fully self‑contained React component that renders an interactive 3D paper receipt with cloth‑like physics. Use React, @react-three/fiber, @react-three/drei, and three.
The component must follow all specifications below:

1. Visual Layout & UI

The page background must be a light off‑white/gray (e.g., #e5e5e5).
Render simple centered HTML text below the 3D canvas:
“Grab and drag the receipt”
styled in light gray.


2. Receipt Texture (Dynamic Canvas)

Programmatically create an HTML <canvas> and draw a receipt layout onto it.
Convert it into a THREE.CanvasTexture for the material map.
Use a monospaced font; paper color slightly off‑white; text dark gray/black.

Receipt layout to render on the canvas:
Centered, large, bold:
THE FLORNRM SHOP
Centered:
42 Mesh Lane, WebGL City
Tel: (555) 042-1337
Left aligned:
Date: 2026-02-23 14:17
Order: #00382
Dashed divider
Left/Right columns:
Vertex Shader        $4.20
Fragment Shader      $3.50
Normal Map           $2.80
UV Unwrap            $1.50
Cloth Simulation     $6.00

Dashed divider
Subtotal             $18.00
Tax (8%)             $1.44

Thick divider
Bold:
TOTAL               $19.44
Bottom centered:
Thank you for visiting!
Smaller:
github.com/flornkm

3. 3D Scene & Lighting

Use a PlaneGeometry with high subdivision, e.g.:
args={[3, 6, 25, 50]}
Use MeshStandardMaterial with:

side={THREE.DoubleSide}
roughness={0.9}
the generated CanvasTexture as the map


Add:

AmbientLight
DirectionalLight positioned to cast shadows across folds.




4. Physics & Cloth Simulation (Core Requirement)
Implement a custom cloth simulation without external physics engines.
Requirements:

Use a mass–spring system implemented with Verlet integration.
Map plane vertices to a grid of particles.
Connect adjacent particles with distance constraints.
Apply downward gravity to all non‑pinned particles.
Pin the top row (mass = 0) to make the receipt hang.
In useFrame, each frame must:

Apply gravity
Run several constraint-solving iterations
Update geometry.attributes.position
Set needsUpdate = true




5. Interaction: Grab & Drag
Implement pointer-based interaction on the mesh:

Use onPointerDown, onPointerMove, onPointerUp.
On pointer down:

Raycast to find intersection point.
Determine the closest cloth particle.
Mark this particle as “grabbed”.


While dragging:

Move the grabbed particle to the projected 3D mouse position.
Allow the cloth simulation to react naturally (fold, stretch, swing).


Render a small, semi‑transparent indicator showing the grab point.
On pointer release:

Unset the grabbed particle and let the cloth settle.




6. Final Requirements

The component must be robust, cleanly written, and fully self‑contained.
Should run immediately when pasted into CodeSandbox or Vite + React.
Must not rely on any external physics library.
