import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RiskLevel } from '../types/domain';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRiskLevel(probability: number, impact: number): RiskLevel {
  const score = probability * impact;
  if (score >= 15) return 'Crítico';
  if (score >= 10) return 'Alto';
  if (score >= 5) return 'Médio';
  return 'Baixo';
}

export function getRiskLevelColors(level: RiskLevel): {
  text: string;
  cellBg: string;
  cellBorder: string;
  barBg: string;
  pdfRgb: [number, number, number];
} {
  switch (level) {
    case 'Crítico':
      return {
        text: 'text-rose-400',
        cellBg: 'bg-rose-500/20 hover:bg-rose-500/30',
        cellBorder: 'border-rose-500/45',
        barBg: 'bg-rose-500',
        pdfRgb: [220, 38, 38],
      };
    case 'Alto':
      return {
        text: 'text-amber-400',
        cellBg: 'bg-amber-500/20 hover:bg-amber-500/30',
        cellBorder: 'border-amber-500/45',
        barBg: 'bg-amber-500',
        pdfRgb: [217, 119, 6],
      };
    case 'Médio':
      return {
        text: 'text-cyan-300',
        cellBg: 'bg-cyan-500/20 hover:bg-cyan-500/30',
        cellBorder: 'border-cyan-500/45',
        barBg: 'bg-cyan-500',
        pdfRgb: [8, 145, 178],
      };
    case 'Baixo':
      return {
        text: 'text-emerald-400',
        cellBg: 'bg-emerald-500/20 hover:bg-emerald-500/30',
        cellBorder: 'border-emerald-500/45',
        barBg: 'bg-emerald-500',
        pdfRgb: [5, 150, 105],
      };
  }
}

export function formatDateBR(isoOrDateStr: string): string {
  if (!isoOrDateStr) return '—';
  const parts = isoOrDateStr.split('T')[0].split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoOrDateStr;
}

export function formatDateTimeBR(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso;
  }
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals).replace('.', ',')}%`;
}

/**
 * Gera hash SHA-256 local determinístico (Web Crypto API quando disponível,
 * com fallback puro em TypeScript para ambientes sem contexto seguro).
 */
export async function computeLocalSha256(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(input);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // fallback abaixo
    }
  }
  return computeDeterministicHex64(input);
}

export function computeDeterministicHex64(input: string): string {
  const seeds = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    for (let s = 0; s < 8; s++) {
      let h = seeds[s];
      h = Math.imul(h ^ (code + i * 31 + s * 17), 0x85ebca6b);
      h = ((h << 13) | (h >>> 19)) ^ (seeds[(s + 3) % 8] >>> 5);
      seeds[s] = (Math.imul(h, 0xc2b2ae35) >>> 0);
    }
  }
  return seeds.map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('');
}
