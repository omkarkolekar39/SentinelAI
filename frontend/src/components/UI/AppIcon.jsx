function iconProps(size) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };
}

const icons = {
  dashboard: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 13.5h6.5V20H4zM13.5 4H20v9h-6.5zM13.5 15.5H20V20h-6.5zM4 4h6.5v7H4z" />
    </svg>
  ),
  upload: (size) => (
    <svg {...iconProps(size)}>
      <path d="M12 16V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M5 20h14" />
    </svg>
  ),
  history: (size) => (
    <svg {...iconProps(size)}>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  analytics: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 19h16" />
      <path d="M7 16V9" />
      <path d="M12 16V5" />
      <path d="M17 16v-3" />
    </svg>
  ),
  risk: (size) => (
    <svg {...iconProps(size)}>
      <path d="M12 3 5 6v5c0 4.2 2.5 8 7 10 4.5-2 7-5.8 7-10V6l-7-3Z" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  ),
  customer: (size) => (
    <svg {...iconProps(size)}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  monitoring: (size) => (
    <svg {...iconProps(size)}>
      <path d="M3 12h4l2-5 4 10 2-5h6" />
    </svg>
  ),
  bell: (size) => (
    <svg {...iconProps(size)}>
      <path d="M6 10a6 6 0 1 1 12 0v4l2 2H4l2-2z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  ),
  search: (size) => (
    <svg {...iconProps(size)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  ),
  spark: (size) => (
    <svg {...iconProps(size)}>
      <path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
      <path d="m5 16 1 2.5L8.5 20 6 21l-1 2-1-2L1.5 20 4 18.5 5 16Z" />
    </svg>
  ),
  graph: (size) => (
    <svg {...iconProps(size)}>
      <circle cx="6" cy="8" r="2" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="12" cy="18" r="2" />
      <path d="m7.7 9.1 2.9 7" />
      <path d="m14 16.7 2.3-8.4" />
      <path d="M8 8.5h8" />
    </svg>
  ),
  simulation: (size) => (
    <svg {...iconProps(size)}>
      <path d="M9 3h6" />
      <path d="M10 3v4.2l-4.8 7.2A4 4 0 0 0 8.5 21h7a4 4 0 0 0 3.3-6.6L14 7.2V3" />
      <path d="M8 14h8" />
    </svg>
  ),
  cases: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 7h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  ),
  action: (size) => (
    <svg {...iconProps(size)}>
      <path d="m13 2-7 11h5l-1 9 8-13h-5l0-7Z" />
    </svg>
  ),
  audit: (size) => (
    <svg {...iconProps(size)}>
      <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  ),
  model: (size) => (
    <svg {...iconProps(size)}>
      <path d="M12 3 4 7l8 4 8-4-8-4Z" />
      <path d="m4 12 8 4 8-4" />
      <path d="m4 17 8 4 8-4" />
    </svg>
  ),
  report: (size) => (
    <svg {...iconProps(size)}>
      <path d="M7 3h10l3 3v15H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v4h4" />
      <path d="M10 12h6" />
      <path d="M10 16h6" />
    </svg>
  ),
  health: (size) => (
    <svg {...iconProps(size)}>
      <path d="M3 13h4l2-4 3 8 2-4h7" />
    </svg>
  ),
  approvals: (size) => (
    <svg {...iconProps(size)}>
      <path d="M12 3 5 6v5c0 4.2 2.5 8 7 10 4.5-2 7-5.8 7-10V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8L15.5 10" />
    </svg>
  ),
  profile: (size) => (
    <svg {...iconProps(size)}>
      <circle cx="12" cy="8" r="3.25" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  ),
  admin: (size) => (
    <svg {...iconProps(size)}>
      <path d="M12 3 5 6v5c0 4.2 2.5 8 7 10 4.5-2 7-5.8 7-10V6l-7-3Z" />
      <path d="M12 8v4" />
      <path d="M9.5 11.5h5" />
    </svg>
  ),
  analyst: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 19h16" />
      <path d="M7 15V9" />
      <path d="M12 15V5" />
      <path d="M17 15v-4" />
      <path d="m6 7 6-3 6 3" />
    </svg>
  ),
  viewer: (size) => (
    <svg {...iconProps(size)}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  eye: (size) => (
    <svg {...iconProps(size)}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  eyeOff: (size) => (
    <svg {...iconProps(size)}>
      <path d="m3 3 18 18" />
      <path d="M10.6 6.3A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a18.2 18.2 0 0 1-3.3 4.2" />
      <path d="M6.6 6.6A17.5 17.5 0 0 0 2 12s3.5 6 10 6c1 0 1.9-.1 2.7-.3" />
      <path d="M9.9 9.9A3 3 0 0 0 14.1 14.1" />
    </svg>
  ),
  lock: (size) => (
    <svg {...iconProps(size)}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 1 1 8 0v3" />
    </svg>
  ),
  unlock: (size) => (
    <svg {...iconProps(size)}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.4-2" />
    </svg>
  ),
  menu: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  ),
  chevronLeft: (size) => (
    <svg {...iconProps(size)}>
      <path d="m14 6-6 6 6 6" />
    </svg>
  ),
  chevronRight: (size) => (
    <svg {...iconProps(size)}>
      <path d="m10 6 6 6-6 6" />
    </svg>
  ),
  trash: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13" />
      <path d="M9 7V4h6v3" />
    </svg>
  ),
  check: (size) => (
    <svg {...iconProps(size)}>
      <path d="m5 12 4 4 10-10" />
    </svg>
  ),
  github: (size) => (
    <svg {...iconProps(size)}>
      <path d="M9 19.5c-4.5 1.4-4.5-2.4-6.3-3" />
      <path d="M15 21v-3.7a3.3 3.3 0 0 0-.9-2.5c3-.3 6.1-1.5 6.1-6.7a5.3 5.3 0 0 0-1.5-3.7 4.9 4.9 0 0 0-.1-3.7s-1.2-.4-4 1.5a13.7 13.7 0 0 0-7.2 0C4.6.3 3.4.7 3.4.7a4.9 4.9 0 0 0-.1 3.7 5.3 5.3 0 0 0-1.5 3.7c0 5.1 3.1 6.3 6.1 6.7A3.3 3.3 0 0 0 7 17.3V21" />
    </svg>
  ),
  linkedin: (size) => (
    <svg {...iconProps(size)}>
      <path d="M7 9v8" />
      <path d="M11 17v-4.2a2.8 2.8 0 1 1 5.6 0V17" />
      <path d="M7 6.5h.01" />
      <path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    </svg>
  ),
  globe: (size) => (
    <svg {...iconProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a15.3 15.3 0 0 1 0 18" />
      <path d="M12 3a15.3 15.3 0 0 0 0 18" />
    </svg>
  ),
  clock: (size) => (
    <svg {...iconProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  signal: (size) => (
    <svg {...iconProps(size)}>
      <path d="M4 18a8 8 0 0 1 16 0" />
      <path d="M7 18a5 5 0 0 1 10 0" />
      <path d="M10 18a2 2 0 0 1 4 0" />
    </svg>
  ),
};

function AppIcon({ name, size = 20, className = '' }) {
  const renderer = icons[name] || icons.dashboard;
  return <span className={className}>{renderer(size)}</span>;
}

export default AppIcon;
