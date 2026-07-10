'use client';

import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import { quorum } from '@/components/quorum/ui';

/**
 * The synthesis and Fresh Eyes validator LLMs write free-text markdown
 * (bold emphasis, numbered/bulleted lists) into recommendation, minority
 * report, and blindspots — rendering it as raw pre-wrap text left literal
 * "**asterisks**" on screen instead of formatting. This parses it properly
 * and restyles every element to match the Quorum serif design language.
 */
export function QuorumMarkdown({ children, tone = 'ink', size = 15 }: { children: string; tone?: 'ink' | 'paper'; size?: number }) {
  const color = tone === 'paper' ? 'rgba(243,239,228,0.92)' : quorum.ink;
  const strongColor = tone === 'paper' ? quorum.paper : quorum.rustDeep;
  const mutedColor = tone === 'paper' ? 'rgba(243,239,228,0.85)' : quorum.inkFaint;
  const linkColor = tone === 'paper' ? quorum.paper : quorum.rust;

  const components: Components = {
    p: ({ children }) => <p style={{ fontSize: size, lineHeight: 1.65, color, margin: '0 0 14px' }}>{children}</p>,
    strong: ({ children }) => <strong style={{ fontWeight: 600, color: strongColor }}>{children}</strong>,
    em: ({ children }) => <em style={{ fontFamily: quorum.serif, fontStyle: 'italic' }}>{children}</em>,
    ul: ({ children }) => <ul style={{ margin: '0 0 14px', paddingLeft: 22, color, listStyleType: 'disc', listStylePosition: 'outside' }}>{children}</ul>,
    ol: ({ children }) => <ol style={{ margin: '0 0 14px', paddingLeft: 22, color, listStyleType: 'decimal', listStylePosition: 'outside' }}>{children}</ol>,
    li: ({ children }) => <li style={{ display: 'list-item', fontSize: size, lineHeight: 1.6, marginBottom: 6, color }}>{children}</li>,
    a: ({ children, href }) => (
      <a href={href} target="_blank" rel="noreferrer" style={{ color: linkColor, borderBottom: `1px solid ${linkColor}` }}>
        {children}
      </a>
    ),
    h1: ({ children }) => <h4 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: size + 3, margin: '0 0 10px', color }}>{children}</h4>,
    h2: ({ children }) => <h4 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: size + 2, margin: '0 0 10px', color }}>{children}</h4>,
    h3: ({ children }) => <h4 style={{ fontFamily: quorum.serif, fontWeight: 600, fontSize: size + 1, margin: '0 0 10px', color }}>{children}</h4>,
    blockquote: ({ children }) => (
      <blockquote style={{ margin: '0 0 14px', paddingLeft: 16, borderLeft: `2px solid ${linkColor}`, fontStyle: 'italic', color: mutedColor }}>{children}</blockquote>
    ),
    code: ({ children }) => (
      <code style={{ fontFamily: 'ui-monospace, monospace', fontSize: size - 2, background: tone === 'paper' ? 'rgba(243,239,228,0.12)' : quorum.paperDeep, padding: '1px 5px', borderRadius: 2 }}>{children}</code>
    ),
    hr: () => <hr style={{ border: 'none', borderTop: `1px solid ${tone === 'paper' ? 'rgba(243,239,228,0.25)' : quorum.border}`, margin: '16px 0' }} />,
  };

  return <ReactMarkdown components={components}>{children}</ReactMarkdown>;
}
