'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';

/**
 * Shared design tokens and primitives ported from the Quorum landing page
 * (Claude Design source: Quorum.dc.html). This is the single UI system for
 * the whole app — every screen uses these instead of ad hoc styling.
 */
export const quorum = {
  paper: '#F3EFE4',
  paperDeep: '#EAE2CF',
  ink: '#211D14',
  inkSoft: '#4A4436',
  inkFaint: '#6B6354',
  rust: '#C1502B',
  rustDeep: '#9C3F21',
  border: '#D9D2C0',
  muted: '#6A6249',
  dissent: '#3D5A6E',
  danger: '#A6341C',
  accent: '#EAD0BE',
  serif: "'EB Garamond', Georgia, 'Times New Roman', serif",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ghost';
  href?: string;
};

export function QuorumButton({ variant = 'primary', href, children, style, className, ...rest }: ButtonProps) {
  const base: React.CSSProperties = {
    fontFamily: quorum.serif,
    fontWeight: variant === 'ghost' ? 400 : 600,
    fontStyle: variant === 'ghost' ? 'italic' : 'normal',
    fontSize: 15,
    borderRadius: 2,
    padding: variant === 'ghost' ? 0 : '12px 26px',
    cursor: rest.disabled ? 'not-allowed' : 'pointer',
    display: 'inline-block',
    textAlign: 'center',
    transition: 'transform .18s cubic-bezier(.34,1.56,.64,1), opacity .15s',
    border: 'none',
    ...(variant === 'primary' && { background: rest.disabled ? quorum.border : quorum.rust, color: rest.disabled ? quorum.muted : quorum.paper }),
    ...(variant === 'outline' && { background: 'transparent', color: quorum.ink, border: `1px solid ${quorum.ink}` }),
    ...(variant === 'ghost' && { background: 'transparent', color: quorum.rust, borderBottom: `1px solid ${quorum.rust}`, paddingBottom: 2, borderRadius: 0 }),
    ...style,
  };
  const cls = `qn-btn qn-btn-${variant}${className ? ` ${className}` : ''}`;
  if (href) {
    return (
      <Link href={href} className={cls} style={base}>
        {children}
      </Link>
    );
  }
  return (
    <button className={cls} style={base} {...rest}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'rust' }: { children: ReactNode; tone?: 'rust' | 'muted' }) {
  return (
    <span
      style={{
        fontFamily: quorum.serif,
        fontStyle: 'italic',
        fontSize: 12.5,
        color: tone === 'rust' ? quorum.rustDeep : quorum.muted,
        borderBottom: tone === 'rust' ? `1px solid ${quorum.rust}` : 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

export function HairlineCard({ children, selected, onClick, style }: { children: ReactNode; selected?: boolean; onClick?: () => void; style?: React.CSSProperties }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        background: selected ? quorum.paperDeep : quorum.paper,
        border: `1px solid ${selected ? quorum.rust : quorum.border}`,
        padding: 20,
        borderRadius: 2,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'background .15s, border-color .15s',
        ...style,
      }}
    >
      {children}
    </Tag>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <span style={{ fontFamily: quorum.serif, fontStyle: 'italic', fontSize: 13, letterSpacing: '0.02em', color: quorum.inkFaint, display: 'block', marginBottom: 10 }}>
      {children}
    </span>
  );
}

export const quorumStyleSheet = `
  .qn-btn-primary:hover:not(:disabled) { transform: translateY(-2px); }
  .qn-btn-outline:hover { background: ${quorum.ink}; color: ${quorum.paper}; border-color: ${quorum.ink}; }
  .qn-btn-ghost:hover { color: ${quorum.rustDeep}; border-color: ${quorum.rustDeep}; }
  .qn-input:focus { outline: none; border-color: ${quorum.rust} !important; }
  @keyframes quorum-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
  @keyframes quorum-spin { to { transform: rotate(360deg); } }
`;
