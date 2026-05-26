/* ============================================================
   FEROX · ADMIN — icons (SVG sprite as React fns)
   ============================================================ */

const AI = (() => {
  const I = (paths, vb = "0 0 24 24", stroke = "currentColor", fill = "none", sw = 1.7) =>
    (p = {}) => (
      <svg width={p.w || 18} height={p.h || 18} viewBox={vb} fill={fill} stroke={stroke} strokeWidth={sw}
           strokeLinecap="round" strokeLinejoin="round" {...p}>
        {paths}
      </svg>
    );

  return {
    // Sidebar
    grid:     I(<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>),
    users:    I(<><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5M14.5 19c.3-2 2-3.5 4-3.5s3 1 3.5 2.5"/></>),
    activity: I(<path d="M3 12h4l3-8 4 16 3-8h4"/>),
    wallet:   I(<><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M17 15h2"/></>),
    deposit:  I(<><path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/></>),
    withdraw: I(<><path d="M12 20V8M6 14l6-6 6 6"/><path d="M4 4h16"/></>),
    kyc:      I(<><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17c1-2 3-3 4-3s3 1 4 3"/><path d="M9 6h6"/></>),
    crm:      I(<><circle cx="12" cy="8" r="3.5"/><path d="M5 21c1-4 4-6 7-6s6 2 7 6"/><path d="M16 4l2 2-2 2"/></>),
    aff:      I(<><circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.5 10.5l7-3.5M8.5 13.5l7 3.5"/></>),
    marketing:I(<><path d="M3 11l16-7v16L3 13z"/><path d="M3 13v-2M7 14v3l3 1V12"/></>),
    bell:     I(<><path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8z"/><path d="M10 21a2 2 0 004 0"/></>),
    ticket:   I(<><path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v3a2 2 0 000 4v3a2 2 0 01-2 2H5a2 2 0 01-2-2v-3a2 2 0 000-4V8z"/><path d="M9 6v12" strokeDasharray="2 2"/></>),
    ai:       I(<><rect x="6" y="6" width="12" height="12" rx="2.5"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M4 9h2M4 12h2M4 15h2M18 9h2M18 12h2M18 15h2M9 4v2M12 4v2M15 4v2M9 18v2M12 18v2M15 18v2"/></>),
    risk:     I(<><path d="M12 3l9 16H3z"/><path d="M12 9v4M12 16v.5"/></>),
    compliance: I(<><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z"/><path d="M9 12l2 2 4-4"/></>),
    settings: I(<><circle cx="12" cy="12" r="3.5"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></>),
    logs:     I(<><path d="M4 6h16M4 12h16M4 18h10"/></>),
    api:      I(<><path d="M16 18l6-6-6-6M8 6l-6 6 6 6M14 4l-4 16"/></>),
    security: I(<><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z"/><circle cx="12" cy="11" r="2"/><path d="M12 13v3"/></>),
    home:     I(<><path d="M3 12l9-9 9 9"/><path d="M5 10v10h14V10"/></>),

    // Topbar / generic
    search:   I(<><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></>),
    bell2:    I(<><path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8z"/><path d="M10 21a2 2 0 004 0"/></>),
    sun:      I(<><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></>),
    moon:     I(<path d="M21 12.8A9 9 0 0111.2 3a7 7 0 109.8 9.8z"/>),
    chevL:    I(<path d="M14 6l-6 6 6 6"/>),
    chevR:    I(<path d="M10 6l6 6-6 6"/>),
    chevD:    I(<path d="M6 9l6 6 6-6"/>),
    close:    I(<path d="M6 6l12 12M18 6L6 18"/>),
    plus:     I(<path d="M5 12h14M12 5v14"/>),
    minus:    I(<path d="M5 12h14"/>),
    check:    I(<path d="M5 12l5 5L20 7"/>),
    download: I(<><path d="M12 3v12M7 11l5 5 5-5"/><path d="M4 20h16"/></>),
    filter:   I(<path d="M4 4h16l-6 8v6l-4 2v-8z"/>),
    sort:     I(<><path d="M7 4v16M3 17l4 4 4-4"/><path d="M17 4l4 4-4 4"/></>),
    eye:      I(<><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></>),
    edit:     I(<><path d="M3 21l3-1 11-11-2-2L4 18z"/><path d="M14 6l4 4"/></>),
    block:    I(<><circle cx="12" cy="12" r="9"/><path d="M5 5l14 14"/></>),
    flag:     I(<><path d="M4 21V4l8 3 8-3v11l-8 3-8-3z"/></>),
    up:       I(<path d="M5 12l7-7 7 7M12 5v14"/>),
    down:     I(<path d="M19 12l-7 7-7-7M12 19V5"/>),
    bolt:     I(<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>, "0 0 24 24", "currentColor", "currentColor", 0),
    chart:    I(<path d="M3 17l5-5 4 4 8-9"/>),
    candle:   I(<><rect x="4" y="7" width="4" height="10" rx="1"/><path d="M6 3v18"/><rect x="12" y="9" width="4" height="6" rx="1"/><path d="M14 3v18"/></>),
    money:    I(<><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3"/><path d="M7 10h2M15 16h2"/></>),
    globe:    I(<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></>),
    sparkles: I(<><path d="M12 3l1.8 4.5L18 9l-4.2 1.5L12 15l-1.8-4.5L6 9l4.2-1.5z"/><path d="M19 16l.8 2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-1z"/></>),
    target:   I(<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></>),
    trophy:   I(<><path d="M7 4h10v5a5 5 0 01-10 0V4z"/><path d="M4 5h3v3a2 2 0 01-3 0V5zM17 5h3v3a2 2 0 01-3 0V5zM10 15h4v3h-4zM8 21h8"/></>),
    refresh:  I(<><path d="M21 4v6h-6"/><path d="M3 20v-6h6"/><path d="M21 10A9 9 0 005.6 5.6M3 14a9 9 0 0015.4 4.4"/></>),
    cmd:      I(<><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9l6 6M15 9l-6 6"/></>),
    layers:   I(<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 18l9 5 9-5"/>),
    lock:     I(<><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></>),
    mail:     I(<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></>),
    phone:    I(<path d="M21 16v3a2 2 0 01-2 2C9.6 21 3 14.4 3 5a2 2 0 012-2h3l2 5-2 1c1 2.5 3 4.5 5.5 5.5l1-2z"/>),
    star:     I(<path d="M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3L7 14.5l-5-5 7-1z"/>, "0 0 24 24", "currentColor", "currentColor", 0),
    fire:     I(<path d="M12 2c0 5-5 7-5 12a5 5 0 0010 0c0-2-1-4-3-5 0 2-1 3-2 3 0-3 2-5 0-10z"/>),
    trend:    I(<><path d="M3 17l5-5 4 4 8-9"/><path d="M16 7h4v4"/></>),
    info:     I(<><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/></>),
    warn:     I(<><path d="M12 3l10 17H2z"/><path d="M12 10v4M12 17h.01"/></>),
    user:     I(<><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/></>),
    chip:     I(<><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M4 9h2M4 12h2M4 15h2M18 9h2M18 12h2M18 15h2M9 4v2M12 4v2M15 4v2M9 18v2M12 18v2M15 18v2"/></>),
    network:  I(<><circle cx="4" cy="4" r="2"/><circle cx="20" cy="4" r="2"/><circle cx="4" cy="20" r="2"/><circle cx="20" cy="20" r="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 4l4.5 6.5M18 4l-4.5 6.5M6 20l4.5-6.5M18 20l-4.5-6.5"/></>),
    play:     I(<path d="M6 4l14 8L6 20z"/>, "0 0 24 24", "currentColor", "currentColor", 0),
  };
})();
window.AI = AI;
