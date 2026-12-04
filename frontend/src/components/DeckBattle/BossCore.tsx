import type { ReactNode } from 'react';
import './Expansion.css';

const SHAPES = ['cerberus', 'phantom', 'leviathan', 'mirage', 'omega', 'abyss', 'paradox_alpha', 'paradox_beta'];

export function BossCore({ id, fallback = null }: { id: string; fallback?: ReactNode }) {
  if (!SHAPES.includes(id)) return fallback;
  return <span className={`db-boss-core db-boss-core--${id}`} aria-hidden="true"><i /><i /><i /></span>;
}
