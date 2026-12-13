// Minimal hand-drawn stroke icon set — no external icon library required.
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };

export const Icon = ({ name, size = 20 }) => {
  const p = { width: size, height: size, viewBox: "0 0 24 24", ...stroke };
  switch (name) {
    case "users": return <svg {...p}><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M15 14.3c2.4.3 4.5 2.3 4.5 5.2"/></svg>;
    case "droplet": return <svg {...p}><path d="M12 3c3 4 6 7.5 6 11.2A6 6 0 1 1 6 14.2C6 10.5 9 7 12 3z"/></svg>;
    case "coffee": return <svg {...p}><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 4c0 1-1 1-1 2s1 1 1 2M12 4c0 1-1 1-1 2s1 1 1 2"/></svg>;
    case "folder": return <svg {...p}><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.2h8A1.5 1.5 0 0 1 20.5 9v9A1.5 1.5 0 0 1 19 19.5H4.5A1.5 1.5 0 0 1 3 18z"/></svg>;
    case "chart": return <svg {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>;
    case "message": return <svg {...p}><path d="M4 5.5h16v10H8.5L4 19V5.5z"/><path d="M8 9.5h8M8 12.5h5"/></svg>;
    case "monitor": return <svg {...p}><rect x="3" y="4.5" width="18" height="12" rx="1.2"/><path d="M8 20h8M12 16.5V20"/></svg>;
    case "cloud": return <svg {...p}><path d="M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.7-1.7A4.2 4.2 0 0 1 17 18H7z"/></svg>;
    case "portal": return <svg {...p}><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c0-3.6 3-6 6.5-6s6.5 2.4 6.5 6"/></svg>;
    case "route": return <svg {...p}><circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M6 8c0 5 12 3 12 8"/></svg>;
    case "staff": return <svg {...p}><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.3-5.5 5-5.5s5 2.2 5 5.5"/><path d="M14.5 15c2.1.3 4 2.1 4 5"/></svg>;
    case "wrench": return <svg {...p}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L4 16.7 7.3 20l5.3-5.3a4 4 0 0 0 5.1-5.4l-2.9 2.9-2.2-2.2z"/></svg>;
    case "grad": return <svg {...p}><path d="M2 9l10-4.5L22 9l-10 4.5L2 9z"/><path d="M6 11v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V11"/></svg>;
    case "migrate": return <svg {...p}><path d="M4 7h9l-2.5-2.5M20 17h-9l2.5 2.5"/><path d="M4 7v6a2 2 0 0 0 2 2h4M20 17v-6a2 2 0 0 0-2-2h-4"/></svg>;
    case "plug": return <svg {...p}><path d="M9 3v5M15 3v5M7 8h10l-1 5a4 4 0 0 1-8 0L7 8z"/><path d="M12 17v4"/></svg>;
    case "bell": return <svg {...p}><path d="M6 16v-4.5a6 6 0 0 1 12 0V16l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>;
    case "check": return <svg {...p} width="14" height="14"><path d="M4 12.5l5 5L20 6"/></svg>;
    case "arrow": return <svg {...p} width="14" height="14"><path d="M4 12h15M13 6l6 6-6 6"/></svg>;
    case "search": return <svg {...p}><circle cx="10.5" cy="10.5" r="6"/><path d="M20 20l-5-5"/></svg>;
    case "gear": return <svg {...p}><circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M21 12h-2.2M5.2 12H3M18 6l-1.5 1.5M7.5 16.5L6 18M18 18l-1.5-1.5M7.5 7.5L6 6"/></svg>;
    case "database": return <svg {...p}><ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/></svg>;
    case "person": return <svg {...p}><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>;
    case "headset": return <svg {...p}><path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="6" rx="1.2"/><rect x="17" y="13" width="4" height="6" rx="1.2"/><path d="M19 19v.5a3 3 0 0 1-3 3h-2.5"/></svg>;
    case "shield": return <svg {...p}><path d="M12 3l7 3v6c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3z"/></svg>;
    case "star": return <svg {...p} width="13" height="13" fill="currentColor" stroke="none"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5-4.8-4.6 6.6-.9z"/></svg>;
    case "trophy": return <svg {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5H4v1a4 4 0 0 0 4 4M17 5h3v1a4 4 0 0 1-4 4"/><path d="M12 14v3M9 20h6M10 17h4v3h-4z"/></svg>;
    case "lock": return <svg {...p}><rect x="5" y="10.5" width="14" height="9" rx="1.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>;
    case "flag": return <svg {...p}><path d="M6 3v18"/><path d="M6 4h11l-2.5 3.5L17 11H6"/></svg>;
    case "phone": return <svg {...p}><path d="M6 3h3l1.5 4.5L8.5 9.5a12 12 0 0 0 6 6l2-2L21 15v3a1.8 1.8 0 0 1-2 1.8A16 16 0 0 1 4.2 5 1.8 1.8 0 0 1 6 3z"/></svg>;
    case "calendar": return <svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5"/></svg>;
    case "play": return <svg {...p} fill="currentColor" stroke="none"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>;
    default: return null;
  }
};