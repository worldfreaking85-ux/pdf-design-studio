import { memo, type ReactNode } from 'react'

const PAGE = (
  <>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </>
)

const PATHS = {
  /* general */
  chevronDown: <polyline points="6 9 12 15 18 9" />,
  chevronRight: <polyline points="9 18 15 12 9 6" />,
  check: <polyline points="20 6 9 17 4 12" />,
  close: (
    <>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </>
  ),
  plus: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </>
  ),
  minus: <line x1="5" y1="12" x2="19" y2="12" />,
  arrowUp: (
    <>
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </>
  ),
  arrowDown: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <polyline points="19 12 12 19 5 12" />
    </>
  ),
  send: (
    <>
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </>
  ),
  moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  languages: (
    <>
      <path d="m5 8 6 6" />
      <path d="m4 14 6-6 2-3" />
      <path d="M2 5h12" />
      <path d="M7 2h1" />
      <path d="m22 22-5-10-5 10" />
      <path d="M14 18h6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </>
  ),
  pencil: (
    <>
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </>
  ),
  trashSmall: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </>
  ),

  /* document */
  fileNew: (
    <>
      {PAGE}
      <line x1="12" y1="11" x2="12" y2="17" />
      <line x1="9" y1="14" x2="15" y2="14" />
    </>
  ),
  folder: <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />,
  save: (
    <>
      <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </>
  ),
  print: (
    <>
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" rx="1.5" />
    </>
  ),
  download: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </>
  ),
  undo: (
    <>
      <path d="M3 7v6h6" />
      <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
    </>
  ),
  redo: (
    <>
      <path d="M21 7v6h-6" />
      <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <polyline points="3 3 3 8 8 8" />
      <polyline points="12 7 12 12 15 15" />
    </>
  ),

  /* selection & object */
  cursor: <polygon points="3 3 10.07 19.97 12.58 12.58 19.97 10.07 3 3" />,
  hand: <path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v7M10 10.5V6a2 2 0 0 0-4 0v8a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-3a2 2 0 0 0-4 0" />,
  copy: (
    <>
      <rect width="13" height="13" x="9" y="9" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  group: (
    <>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <rect width="6" height="6" x="9" y="9" rx="1" />
    </>
  ),
  ungroup: (
    <>
      <rect width="8" height="8" x="2" y="2" rx="1.5" />
      <rect width="8" height="8" x="14" y="14" rx="1.5" />
    </>
  ),
  lock: (
    <>
      <rect width="16" height="11" x="4" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
  unlock: (
    <>
      <rect width="16" height="11" x="4" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </>
  ),
  toFront: (
    <>
      <rect width="12" height="12" x="8" y="8" rx="2" />
      <path d="M4 16V5a1 1 0 0 1 1-1h11" />
    </>
  ),
  toBack: (
    <>
      <rect width="12" height="12" x="4" y="4" rx="2" />
      <path d="M8 20h11a1 1 0 0 0 1-1V8" />
    </>
  ),
  forward: (
    <>
      <rect width="11" height="11" x="9" y="9" rx="1.5" />
      <path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4" strokeDasharray="2 2" />
    </>
  ),
  backward: (
    <>
      <rect width="11" height="11" x="4" y="4" rx="1.5" strokeDasharray="2 2" />
      <path d="M9 15v4a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-4" />
    </>
  ),
  rotateCw: (
    <>
      <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
      <polyline points="21 3 21 8 16 8" />
    </>
  ),
  rotateCcw: (
    <>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <polyline points="3 3 3 8 8 8" />
    </>
  ),

  /* align & distribute objects */
  alignObjLeft: (
    <>
      <line x1="4" y1="3" x2="4" y2="21" />
      <rect width="10" height="4" x="8" y="7" rx="1" />
      <rect width="6" height="4" x="8" y="13" rx="1" />
    </>
  ),
  alignObjCenter: (
    <>
      <line x1="12" y1="3" x2="12" y2="21" />
      <rect width="12" height="4" x="6" y="7" rx="1" />
      <rect width="6" height="4" x="9" y="13" rx="1" />
    </>
  ),
  alignObjRight: (
    <>
      <line x1="20" y1="3" x2="20" y2="21" />
      <rect width="10" height="4" x="6" y="7" rx="1" />
      <rect width="6" height="4" x="10" y="13" rx="1" />
    </>
  ),
  alignObjTop: (
    <>
      <line x1="3" y1="4" x2="21" y2="4" />
      <rect width="4" height="10" x="7" y="8" rx="1" />
      <rect width="4" height="6" x="13" y="8" rx="1" />
    </>
  ),
  alignObjMiddle: (
    <>
      <line x1="3" y1="12" x2="21" y2="12" />
      <rect width="4" height="12" x="7" y="6" rx="1" />
      <rect width="4" height="6" x="13" y="9" rx="1" />
    </>
  ),
  alignObjBottom: (
    <>
      <line x1="3" y1="20" x2="21" y2="20" />
      <rect width="4" height="10" x="7" y="6" rx="1" />
      <rect width="4" height="6" x="13" y="10" rx="1" />
    </>
  ),
  distributeH: (
    <>
      <line x1="4" y1="3" x2="4" y2="21" />
      <line x1="20" y1="3" x2="20" y2="21" />
      <rect width="6" height="8" x="9" y="8" rx="1" />
    </>
  ),
  distributeV: (
    <>
      <line x1="3" y1="4" x2="21" y2="4" />
      <line x1="3" y1="20" x2="21" y2="20" />
      <rect width="8" height="6" x="8" y="9" rx="1" />
    </>
  ),
  equalSpacing: (
    <>
      <rect width="4" height="8" x="4" y="8" rx="1" />
      <rect width="4" height="8" x="10" y="8" rx="1" />
      <rect width="4" height="8" x="16" y="8" rx="1" />
    </>
  ),
  equalWidth: (
    <>
      <line x1="3" y1="4" x2="21" y2="4" />
      <line x1="3" y1="20" x2="21" y2="20" />
      <rect width="14" height="8" x="5" y="8" rx="1" />
    </>
  ),
  equalHeight: (
    <>
      <line x1="4" y1="3" x2="4" y2="21" />
      <line x1="20" y1="3" x2="20" y2="21" />
      <rect width="8" height="14" x="8" y="5" rx="1" />
    </>
  ),

  /* text */
  text: (
    <>
      <polyline points="4 7 4 4 20 4 20 7" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="9" y1="20" x2="15" y2="20" />
    </>
  ),
  heading: (
    <>
      <path d="M6 12h12" />
      <path d="M6 4v16" />
      <path d="M18 4v16" />
    </>
  ),
  subtitle: (
    <>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="14" y2="12" />
      <line x1="4" y1="18" x2="10" y2="18" />
    </>
  ),
  paragraph: (
    <>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="11" x2="20" y2="11" />
      <line x1="4" y1="16" x2="14" y2="16" />
    </>
  ),
  caption: (
    <>
      <rect width="18" height="12" x="3" y="3" rx="2" />
      <line x1="6" y1="19" x2="18" y2="19" />
    </>
  ),
  section: (
    <>
      <rect width="18" height="6" x="3" y="4" rx="1.5" />
      <line x1="3" y1="14" x2="21" y2="14" />
      <line x1="3" y1="18" x2="13" y2="18" />
    </>
  ),
  quote: (
    <>
      <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.75-2-2-2H4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .08-1 1.5c0 1.25.75 2.5 2 2.5zm11 0c3 0 7-1 7-8V5c0-1.25-.75-2-2-2h-4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .08-1 1.5c0 1.25.75 2.5 2 2.5z" />
    </>
  ),
  bold: (
    <>
      <path d="M6 12h8a4 4 0 0 0 0-8H6v8Z" />
      <path d="M6 12h9a4 4 0 0 1 0 8H6v-8Z" />
    </>
  ),
  italic: (
    <>
      <line x1="19" y1="4" x2="10" y2="4" />
      <line x1="14" y1="20" x2="5" y2="20" />
      <line x1="15" y1="4" x2="9" y2="20" />
    </>
  ),
  underline: (
    <>
      <path d="M6 3v7a6 6 0 0 0 12 0V3" />
      <line x1="4" y1="21" x2="20" y2="21" />
    </>
  ),
  strike: (
    <>
      <path d="M16 4H9a3 3 0 0 0-2.83 4" />
      <path d="M14 12a4 4 0 0 1 0 8H6" />
      <line x1="4" y1="12" x2="20" y2="12" />
    </>
  ),
  dropCap: (
    <>
      <rect width="8" height="9" x="4" y="4" rx="1.5" />
      <line x1="15" y1="5" x2="20" y2="5" />
      <line x1="15" y1="9" x2="20" y2="9" />
      <line x1="4" y1="16" x2="20" y2="16" />
      <line x1="4" y1="20" x2="16" y2="20" />
    </>
  ),
  highlight: (
    <>
      <path d="m9 11-6 6v3h3l6-6" />
      <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
    </>
  ),
  textColor: (
    <>
      <path d="m6 18 6-14 6 14" />
      <line x1="8" y1="13" x2="16" y2="13" />
    </>
  ),
  alignLeft: (
    <>
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="15" y1="12" x2="3" y2="12" />
      <line x1="17" y1="18" x2="3" y2="18" />
    </>
  ),
  alignCenter: (
    <>
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="17" y1="12" x2="7" y2="12" />
      <line x1="19" y1="18" x2="5" y2="18" />
    </>
  ),
  alignRight: (
    <>
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="21" y1="12" x2="9" y2="12" />
      <line x1="21" y1="18" x2="7" y2="18" />
    </>
  ),
  alignJustify: (
    <>
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="21" y1="12" x2="3" y2="12" />
      <line x1="21" y1="18" x2="3" y2="18" />
    </>
  ),
  listBullet: (
    <>
      <line x1="9" y1="6" x2="20" y2="6" />
      <line x1="9" y1="12" x2="20" y2="12" />
      <line x1="9" y1="18" x2="20" y2="18" />
      <circle cx="4" cy="6" r="1.5" fill="currentColor" />
      <circle cx="4" cy="12" r="1.5" fill="currentColor" />
      <circle cx="4" cy="18" r="1.5" fill="currentColor" />
    </>
  ),
  listNumbered: (
    <>
      <line x1="10" y1="6" x2="20" y2="6" />
      <line x1="10" y1="12" x2="20" y2="12" />
      <line x1="10" y1="18" x2="20" y2="18" />
      <path d="M4 7V4h1" />
      <path d="M3.5 11h2.5a1 1 0 0 1 1 1v.5a1 1 0 0 1-1 1H4h3" />
      <path d="M3.5 17h2.5a1 1 0 0 1 1 1v.5a1 1 0 0 1-1 1H3.5m0 0h3" />
    </>
  ),
  vAlignTop: (
    <>
      <line x1="3" y1="4" x2="21" y2="4" />
      <rect width="14" height="6" x="5" y="8" rx="1" />
    </>
  ),
  vAlignMiddle: (
    <>
      <line x1="3" y1="12" x2="21" y2="12" />
      <rect width="14" height="6" x="5" y="9" rx="1" />
    </>
  ),
  vAlignBottom: (
    <>
      <line x1="3" y1="20" x2="21" y2="20" />
      <rect width="14" height="6" x="5" y="10" rx="1" />
    </>
  ),
  columns: (
    <>
      <rect width="4" height="16" x="4" y="4" rx="1" />
      <rect width="4" height="16" x="10" y="4" rx="1" />
      <rect width="4" height="16" x="16" y="4" rx="1" />
    </>
  ),

  /* image */
  image: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2.5" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </>
  ),
  crop: (
    <>
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </>
  ),

  /* shapes */
  rect: <rect width="18" height="14" x="3" y="5" rx="2" />,
  roundedRect: <rect width="18" height="14" x="3" y="5" rx="5" />,
  ellipse: <ellipse cx="12" cy="12" rx="9" ry="7.5" />,
  polygon: <polygon points="12 2 21 8.5 21 17.5 12 22 3 17.5 3 8.5 12 2" />,
  line: <line x1="4" y1="20" x2="20" y2="4" />,
  arrow: (
    <>
      <line x1="4" y1="20" x2="20" y2="4" />
      <polyline points="10 4 20 4 20 14" />
    </>
  ),
  divider: (
    <>
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
    </>
  ),
  shape: (
    <>
      <rect width="10" height="10" x="3" y="3" rx="1.5" />
      <circle cx="16.5" cy="16.5" r="4.5" />
    </>
  ),
  fill: (
    <>
      <path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z" />
      <path d="m5 2 5 5" />
      <path d="M2 13h15" />
      <path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.6 2-3.4.3.8 2 1.8 2 3.4Z" />
    </>
  ),

  /* page */
  pageAdd: (
    <>
      {PAGE}
      <line x1="12" y1="11" x2="12" y2="17" />
      <line x1="9" y1="14" x2="15" y2="14" />
    </>
  ),
  pageRemove: (
    <>
      {PAGE}
      <line x1="9" y1="14" x2="15" y2="14" />
    </>
  ),
  pageCopy: (
    <>
      <path d="M9 7H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3" />
      <rect width="11" height="15" x="9" y="2" rx="2" />
    </>
  ),
  pageSetup: (
    <>
      {PAGE}
      <line x1="8" y1="10" x2="12" y2="10" />
      <line x1="8" y1="14" x2="16" y2="14" />
      <line x1="8" y1="18" x2="16" y2="18" />
    </>
  ),
  orientation: (
    <>
      <rect width="13" height="10" x="3" y="7" rx="1.5" />
      <path d="M19 4v8M17 6l2-2 2 2" />
    </>
  ),
  hash: (
    <>
      <line x1="4" y1="9" x2="20" y2="9" />
      <line x1="4" y1="15" x2="20" y2="15" />
      <line x1="10" y1="3" x2="8" y2="21" />
      <line x1="16" y1="3" x2="14" y2="21" />
    </>
  ),

  /* view */
  zoomIn: (
    <>
      <circle cx="11" cy="11" r="7.5" />
      <line x1="21" y1="21" x2="16.5" y2="16.5" />
      <line x1="11" y1="8" x2="11" y2="14" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </>
  ),
  zoomOut: (
    <>
      <circle cx="11" cy="11" r="7.5" />
      <line x1="21" y1="21" x2="16.5" y2="16.5" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </>
  ),
  fitPage: (
    <>
      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
      <rect width="8" height="11" x="8" y="6.5" rx="1.5" />
    </>
  ),
  fitWidth: (
    <>
      <polyline points="7 9 3 12 7 15" />
      <polyline points="17 9 21 12 17 15" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="4" x2="3" y2="20" />
      <line x1="21" y1="4" x2="21" y2="20" />
    </>
  ),
  fullscreen: (
    <>
      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
    </>
  ),

  /* layers */
  layers: (
    <>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 12 12 17 22 12" />
      <polyline points="2 17 12 22 22 17" />
    </>
  ),
  layerAdd: (
    <>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 12 12 17 22 12" />
      <line x1="19" y1="14" x2="19" y2="20" />
      <line x1="16" y1="17" x2="22" y2="17" />
    </>
  ),

  designedNews: (
    <>
      <path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5" />
      <line x1="6" y1="9" x2="11" y2="9" />
      <line x1="6" y1="13" x2="9" y2="13" />
      <line x1="6" y1="16" x2="9" y2="16" />
      <line x1="12" y1="13" x2="15" y2="13" />
      <line x1="12" y1="16" x2="15" y2="16" />
      <path d="m18 2 1.1 2.9L22 6l-2.9 1.1L18 10l-1.1-2.9L14 6l2.9-1.1z" />
    </>
  ),
  newspaper: (
    <>
      <path d="M4 4h13a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V4Z" />
      <path d="M17 8h3v10a2 2 0 0 1-4 0" />
      <line x1="7" y1="8" x2="13" y2="8" />
      <line x1="7" y1="12" x2="10" y2="12" />
      <line x1="7" y1="16" x2="10" y2="16" />
      <rect width="3" height="4" x="12" y="12" rx="0.5" />
    </>
  ),
  header: (
    <>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="6" y1="6" x2="18" y2="6" strokeWidth="2" />
      <line x1="6" y1="13" x2="11" y2="13" />
      <line x1="6" y1="16" x2="10" y2="16" />
      <line x1="13" y1="13" x2="18" y2="13" />
      <line x1="13" y1="16" x2="18" y2="16" />
    </>
  ),

  /* chat composer */
  infinity: <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z" />,
  plan: (
    <>
      <line x1="10" y1="6" x2="21" y2="6" />
      <line x1="10" y1="12" x2="21" y2="12" />
      <line x1="10" y1="18" x2="21" y2="18" />
      <polyline points="3 6 4 7 6 5" />
      <polyline points="3 12 4 13 6 11" />
      <polyline points="3 18 4 19 6 17" />
    </>
  ),
  ask: <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />,
  mic: (
    <>
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
    </>
  ),
  paperclip: <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />,
  stop: <rect width="10" height="10" x="7" y="7" rx="2" />,
  file: (
    <>
      {PAGE}
      <line x1="9" y1="13" x2="15" y2="13" />
      <line x1="9" y1="17" x2="13" y2="17" />
    </>
  )
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

interface IconProps {
  name: IconName
  size?: number
}

export const Icon = memo(function Icon({ name, size }: IconProps) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" style={size ? { width: size, height: size } : undefined}>
      {PATHS[name]}
    </svg>
  )
})
