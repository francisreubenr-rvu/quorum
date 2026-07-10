import type { SVGProps } from 'react';
import type { SessionMode } from '@/types';

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C1502B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      {children}
    </svg>
  );
}

export function BoardroomIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4z" />
    </Icon>
  );
}

export function ArenaIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M8 3L4 7l4 4" />
      <path d="M4 7h16" />
      <path d="M16 21l4-4-4-4" />
      <path d="M20 17H4" />
    </Icon>
  );
}

export function SharkTankIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.3" fill="#C1502B" stroke="none" />
    </Icon>
  );
}

export function WarRoomIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M13 2 3 14h7l-1 8 10-12h-7z" />
    </Icon>
  );
}

export function IdeaLabIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.5.4.8 1 .8 1.6V17h6.4v-.7c0-.6.3-1.2.8-1.6A7 7 0 0 0 12 2z" />
    </Icon>
  );
}

export const MODE_ICONS: Record<SessionMode, (props: SVGProps<SVGSVGElement>) => React.JSX.Element> = {
  boardroom: BoardroomIcon,
  arena: ArenaIcon,
  sharktank: SharkTankIcon,
  warroom: WarRoomIcon,
  idealab: IdeaLabIcon,
};
