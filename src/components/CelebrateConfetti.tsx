import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  angle: number;
  shape: 'circle' | 'square' | 'triangle';
}

export function CelebrateConfetti() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const colors = [
      '#f59e0b', // Amber/gold
      '#10b981', // Emerald/green
      '#3b82f6', // Indigo/blue
      '#ec4899', // Pink
      '#8b5cf6', // Violet
      '#f43f5e', // Rose
      '#14b8a6', // Teal
      '#ffcc00', // Yellow
    ];
    
    const shapes: ('circle' | 'square' | 'triangle')[] = ['circle', 'square', 'triangle'];

    // Generate 120 confetti particles distributed across the page top
    const newParticles: Particle[] = Array.from({ length: 120 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // X position in percentage
      y: -10 - Math.random() * 50, // Y starting position above screen
      size: Math.random() * 8 + 8, // size range: 8px to 16px
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 6, // Stagger delays so confetti falls in realistic waves
      duration: Math.random() * 4 + 4, // duration in seconds: 4s to 8s
      angle: Math.random() * 360,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
    }));

    setParticles(newParticles);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {particles.map((p) => {
        // Render different shapes
        let style: React.CSSProperties = {
          position: 'absolute',
          width: p.size,
          height: p.size,
          backgroundColor: p.shape === 'triangle' ? 'transparent' : p.color,
          borderRadius: p.shape === 'circle' ? '50%' : '2px',
        };

        if (p.shape === 'triangle') {
          style.width = 0;
          style.height = 0;
          style.borderLeft = `${p.size / 2}px solid transparent`;
          style.borderRight = `${p.size / 2}px solid transparent`;
          style.borderBottom = `${p.size}px solid ${p.color}`;
        }

        return (
          <motion.div
            key={p.id}
            initial={{
              top: `${p.y}%`,
              left: `${p.x}%`,
              rotate: 0,
              opacity: 1,
            }}
            animate={{
              top: '125%',
              left: `${p.x + (Math.sin(p.id) * 15)}%`, // realistic swaying
              rotate: p.angle + 1080,
              opacity: [1, 1, 0.9, 0],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              ease: [0.25, 0.46, 0.45, 0.94], // beautiful deceleration/fall curve
              repeat: Infinity,
            }}
            style={style}
          />
        );
      })}
    </div>
  );
}
