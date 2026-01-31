import { SVGProps } from 'react';

export function ShrimpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M20 10c0-4-3-7-8-7-3 0-5.5 1.5-7 4" />
      <path d="M5 7c-1.5 1-2 3-2 5 0 3 2 5 5 5h8c2 0 4-1 4-3" />
      <path d="M12 15c2 0 4-1 4-3s-2-3-4-3" />
      <path d="M4 12l-2 2" />
      <path d="M4 12l-2-2" />
      <circle cx="17" cy="9" r="1" fill="currentColor" />
      <path d="M20 14c1 0 2-.5 2-1.5S21 11 20 11" />
    </svg>
  );
}

export function FishNetIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 4l4 4" />
      <path d="M8 4v4h-4" />
      <ellipse cx="15" cy="14" rx="6" ry="5" />
      <path d="M12 11l6 6" />
      <path d="M18 11l-6 6" />
      <path d="M12 14h6" />
      <path d="M15 11v6" />
      <path d="M9 9l-1 1" />
    </svg>
  );
}
