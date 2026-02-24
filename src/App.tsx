/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

// --- Physics Constants ---
const GRAVITY = new THREE.Vector3(0, -9.8, 0);
const TIMESTEP = 1 / 60;
const ITERATIONS = 10;
const DAMPING = 0.98;

// --- Cloth Configuration ---
const WIDTH = 3;
const HEIGHT = 6;
const SEGMENTS_X = 25;
const SEGMENTS_Y = 50;
const PARTICLE_COUNT_X = SEGMENTS_X + 1;
const PARTICLE_COUNT_Y = SEGMENTS_Y + 1;

class Particle {
  position: THREE.Vector3;
  oldPosition: THREE.Vector3;
  acceleration: THREE.Vector3;
  mass: number;

  constructor(x: number, y: number, z: number, mass: number) {
    this.position = new THREE.Vector3(x, y, z);
    this.oldPosition = new THREE.Vector3(x, y, z);
    this.acceleration = new THREE.Vector3(0, 0, 0);
    this.mass = mass;
  }

  update(dt: number) {
    if (this.mass === 0) return;

    const velocity = this.position.clone().sub(this.oldPosition).multiplyScalar(DAMPING);
    this.oldPosition.copy(this.position);
    
    // Verlet integration
    const accel = this.acceleration.clone().add(GRAVITY);
    this.position.add(velocity).add(accel.multiplyScalar(dt * dt));
    
    this.acceleration.set(0, 0, 0);
  }
}

class Constraint {
  p1: Particle;
  p2: Particle;
  distance: number;

  constructor(p1: Particle, p2: Particle) {
    this.p1 = p1;
    this.p2 = p2;
    this.distance = p1.position.distanceTo(p2.position);
  }

  solve() {
    const diff = this.p1.position.clone().sub(this.p2.position);
    const currentDist = diff.length();
    if (currentDist === 0) return;
    
    const error = (currentDist - this.distance) / currentDist;
    const correction = diff.multiplyScalar(error * 0.5);

    if (this.p1.mass !== 0) this.p1.position.sub(correction);
    if (this.p2.mass !== 0) this.p2.position.add(correction);
  }
}

// --- Texture Generation ---
function createReceiptTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#fdfdfa';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#1a1a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // Header
  ctx.font = 'bold 32px monospace';
  ctx.fillText('THE FLORNRM SHOP', 256, 40);
  
  ctx.font = '18px monospace';
  ctx.fillText('42 Mesh Lane, WebGL City', 256, 85);
  ctx.fillText('Tel: (555) 042-1337', 256, 110);

  ctx.textAlign = 'left';
  ctx.fillText('Date: 2026-02-23 14:17', 40, 160);
  ctx.fillText('Order: #00382', 40, 185);

  // Divider
  ctx.setLineDash([10, 5]);
  ctx.beginPath();
  ctx.moveTo(40, 220);
  ctx.lineTo(472, 220);
  ctx.stroke();
  ctx.setLineDash([]);

  // Items
  const items = [
    ['Vertex Shader', '$4.20'],
    ['Fragment Shader', '$3.50'],
    ['Normal Map', '$2.80'],
    ['UV Unwrap', '$1.50'],
    ['Cloth Simulation', '$6.00'],
  ];

  let y = 250;
  items.forEach(([name, price]) => {
    ctx.textAlign = 'left';
    ctx.fillText(name, 40, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 472, y);
    y += 35;
  });

  // Divider
  ctx.setLineDash([10, 5]);
  ctx.beginPath();
  ctx.moveTo(40, y + 10);
  ctx.lineTo(472, y + 10);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 40;
  ctx.textAlign = 'left';
  ctx.fillText('Subtotal', 40, y);
  ctx.textAlign = 'right';
  ctx.fillText('$18.00', 472, y);

  y += 35;
  ctx.textAlign = 'left';
  ctx.fillText('Tax (8%)', 40, y);
  ctx.textAlign = 'right';
  ctx.fillText('$1.44', 472, y);

  // Thick Divider
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, y + 35);
  ctx.lineTo(472, y + 35);
  ctx.stroke();

  y += 60;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL', 40, y);
  ctx.textAlign = 'right';
  ctx.fillText('$19.44', 472, y);

  // Footer
  ctx.font = '18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Thank you for visiting!', 256, 920);
  ctx.font = '14px monospace';
  ctx.fillText('github.com/flornkm', 256, 950);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 16;
  return texture;
}

// --- Main Component ---
const Receipt = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera, raycaster, mouse } = useThree();
  const [grabbedParticle, setGrabbedParticle] = useState<Particle | null>(null);
  const grabPointRef = useRef<THREE.Vector3>(new THREE.Vector3());

  // Initialize Physics
  const { particles, constraints } = useMemo(() => {
    const p: Particle[] = [];
    const c: Constraint[] = [];

    for (let j = 0; j < PARTICLE_COUNT_Y; j++) {
      for (let i = 0; i < PARTICLE_COUNT_X; i++) {
        const x = (i / SEGMENTS_X - 0.5) * WIDTH;
        const y = (0.5 - j / SEGMENTS_Y) * HEIGHT;
        // Pin the top row (j=0)
        const mass = j === 0 ? 0 : 1;
        p.push(new Particle(x, y, 0, mass));
      }
    }

    // Structural constraints
    for (let j = 0; j < PARTICLE_COUNT_Y; j++) {
      for (let i = 0; i < PARTICLE_COUNT_X; i++) {
        const idx = j * PARTICLE_COUNT_X + i;
        if (i < SEGMENTS_X) c.push(new Constraint(p[idx], p[idx + 1]));
        if (j < SEGMENTS_Y) c.push(new Constraint(p[idx], p[idx + PARTICLE_COUNT_X]));
      }
    }

    // Shear constraints (diagonal)
    for (let j = 0; j < SEGMENTS_Y; j++) {
      for (let i = 0; i < SEGMENTS_X; i++) {
        const idx = j * PARTICLE_COUNT_X + i;
        c.push(new Constraint(p[idx], p[idx + PARTICLE_COUNT_X + 1]));
        c.push(new Constraint(p[idx + 1], p[idx + PARTICLE_COUNT_X]));
      }
    }

    return { particles: p, constraints: c };
  }, []);

  const texture = useMemo(() => createReceiptTexture(), []);

  useFrame((state) => {
    if (!meshRef.current) return;

    // Update grabbed particle position
    if (grabbedParticle) {
      // Create a plane at the grabbed particle's Z to project mouse onto
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -grabbedParticle.position.z);
      const target = new THREE.Vector3();
      raycaster.setFromCamera(mouse, camera);
      raycaster.ray.intersectPlane(plane, target);
      grabbedParticle.position.copy(target);
      grabbedParticle.oldPosition.copy(target);
    }

    // Physics Step
    for (let i = 0; i < ITERATIONS; i++) {
      constraints.forEach((c) => c.solve());
    }
    particles.forEach((p) => p.update(TIMESTEP));

    // Update Geometry
    const positions = meshRef.current.geometry.attributes.position;
    for (let i = 0; i < particles.length; i++) {
      positions.setXYZ(i, particles[i].position.x, particles[i].position.y, particles[i].position.z);
    }
    positions.needsUpdate = true;
    meshRef.current.geometry.computeVertexNormals();
  });

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    const intersect = e.intersections[0];
    if (intersect) {
      // Find closest particle
      let minDist = Infinity;
      let closest: Particle | null = null;
      particles.forEach((p) => {
        const d = p.position.distanceTo(intersect.point);
        if (d < minDist) {
          minDist = d;
          closest = p;
        }
      });
      if (closest && closest.mass !== 0) {
        setGrabbedParticle(closest);
        grabPointRef.current.copy(intersect.point);
      }
    }
  };

  const handlePointerUp = () => {
    setGrabbedParticle(null);
  };

  return (
    <>
      <mesh
        ref={meshRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <planeGeometry args={[WIDTH, HEIGHT, SEGMENTS_X, SEGMENTS_Y]} />
        <meshStandardMaterial
          map={texture}
          side={THREE.DoubleSide}
          roughness={0.9}
          transparent
          alphaTest={0.5}
        />
      </mesh>
      {grabbedParticle && (
        <mesh position={grabbedParticle.position}>
          <circleGeometry args={[0.05, 32]} />
          <meshBasicMaterial color="white" transparent opacity={0.5} />
        </mesh>
      )}
    </>
  );
};

export default function App() {
  return (
    <div className="w-full h-screen bg-[#e5e5e5] flex flex-col items-center justify-center overflow-hidden">
      <div className="w-full h-full relative">
        <Canvas shadows>
          <PerspectiveCamera makeDefault position={[0, 0, 8]} />
          <OrbitControls enableRotate={false} enablePan={false} enableZoom={true} />
          
          <ambientLight intensity={1.5} />
          <directionalLight
            position={[5, 5, 5]}
            intensity={2}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-5, 5, 2]} intensity={1} />

          <Receipt />
        </Canvas>
        
        <div className="absolute bottom-10 left-0 right-0 text-center pointer-events-none">
          <p className="text-gray-500 font-sans text-sm uppercase tracking-widest">
            Grab and drag the receipt
          </p>
        </div>
      </div>
    </div>
  );
}
