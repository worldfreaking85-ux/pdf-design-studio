import { memo, type ReactNode } from 'react'

const PAGE = <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />

const PATHS = {
  /* general */
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12 5 5 9-10" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  send: <path d="M12 19V5M5 12l7-7 7 7" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 16l.8 2.2L22 19l-.8-2.2L16 19l2.2.8z" />
    </>
  ),
  pencil: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  trashSmall: <path d="M4 7h16M9 7V4h6v3m-8 0 1 14h8l1-14" />,
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: <path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />,

  /* document */
  fileNew: (
    <>
      {PAGE}
      <path d="M14 3v5h5" />
    </>
  ),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  save: (
    <>
      <path d="M5 3h11l3 3v15H5z" />
      <path d="M8 3v5h7V3M8 21v-7h8v7" />
    </>
  ),
  print: (
    <>
      <path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M7 14h10v7H7z" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m0 0-4-4m4 4 4-4" />
      <path d="M5 21h14" />
    </>
  ),
  undo: <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  redo: <path d="m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3" />,
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 3" />
    </>
  ),

  /* selection & object */
  cursor: <path d="m4 4 7 16 2.5-6.5L20 11z" />,
  hand: <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-6.5v-1a1.5 1.5 0 0 1 3 0V12m0-6a1.5 1.5 0 0 1 3 0v6m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L4.6 15a1.5 1.5 0 0 1 2.4-1.8L8 14.5" />,
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </>
  ),
  group: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" />
      <rect x="7" y="7" width="6" height="6" />
      <rect x="11" y="11" width="6" height="6" />
    </>
  ),
  ungroup: (
    <>
      <rect x="3" y="3" width="8" height="8" />
      <rect x="13" y="13" width="8" height="8" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.8-1.2" />
    </>
  ),
  toFront: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="1" />
      <path d="M4 16V5a1 1 0 0 1 1-1h11" />
    </>
  ),
  toBack: (
    <>
      <rect x="4" y="4" width="12" height="12" rx="1" />
      <path d="M8 20h11a1 1 0 0 0 1-1V8" />
    </>
  ),
  forward: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="1" />
      <path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4" strokeDasharray="2 2" />
    </>
  ),
  backward: (
    <>
      <rect x="4" y="4" width="11" height="11" rx="1" strokeDasharray="2 2" />
      <path d="M9 15v4a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-4" />
    </>
  ),
  rotateCw: <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />,
  rotateCcw: <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />,

  /* align & distribute objects */
  alignObjLeft: <path d="M4 3v18M8 7h10v4H8zM8 13h6v4H8z" />,
  alignObjCenter: <path d="M12 3v18M6 7h12v4H6zM9 13h6v4H9z" />,
  alignObjRight: <path d="M20 3v18M6 7h10v4H6zM10 13h6v4h-6z" />,
  alignObjTop: <path d="M3 4h18M7 8h4v10H7zM13 8h4v6h-4z" />,
  alignObjMiddle: <path d="M3 12h18M7 6h4v12H7zM13 9h4v6h-4z" />,
  alignObjBottom: <path d="M3 20h18M7 6h4v10H7zM13 10h4v6h-4z" />,
  distributeH: <path d="M4 3v18M20 3v18M10 8h4v8h-4z" />,
  distributeV: <path d="M3 4h18M3 20h18M8 10h8v4H8z" />,
  equalSpacing: <path d="M3 8h4v8H3zM10 8h4v8h-4zM17 8h4v8h-4z" />,
  equalWidth: <path d="M4 6h16M4 4v4M20 4v4M6 12h12v6H6z" />,
  equalHeight: <path d="M6 4v16M4 4h4M4 20h4M12 6h6v12h-6z" />,

  /* text */
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  heading: <path d="M6 4v16M18 4v16M6 12h12" />,
  subtitle: <path d="M4 7h16M4 12h10M4 17h7" />,
  paragraph: <path d="M4 6h16M4 10h16M4 14h16M4 18h10" />,
  caption: (
    <>
      <rect x="3" y="3" width="18" height="12" rx="1" />
      <path d="M6 19h12" />
    </>
  ),
  section: <path d="M4 5h16v4H4zM4 13h16M4 17h11" />,
  quote: <path d="M7 7H4v6h3l-1 4M17 7h-3v6h3l-1 4" />,
  bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <path d="M19 4h-9M14 20H5M15 4 9 20" />,
  underline: <path d="M6 4v7a6 6 0 0 0 12 0V4M4 21h16" />,
  strike: <path d="M4 12h16M16 6.5A4 4 0 0 0 12 4c-2.5 0-4 1.5-4 3.5M8 17.5A4 4 0 0 0 12 20c2.5 0 4-1.5 4-3.5" />,
  dropCap: <path d="M4 4h7v8H4zM14 6h6M14 10h6M4 16h16M4 20h16" />,
  highlight: <path d="m9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />,
  textColor: <path d="M6 17 12 4l6 13M8.5 12h7" />,
  alignLeft: <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />,
  alignCenter: <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />,
  alignRight: <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />,
  alignJustify: <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />,
  vAlignTop: <path d="M4 4h16M12 8v12M8 12l4-4 4 4" />,
  vAlignMiddle: <path d="M4 12h16M12 3v5M12 16v5M9 5l3 3 3-3M9 19l3-3 3 3" />,
  vAlignBottom: <path d="M4 20h16M12 4v12M8 12l4 4 4-4" />,
  columns: <path d="M4 4v16M10 4v16M16 4v16M22 4v16" />,

  /* image */
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m21 16-5-5-8 9" />
    </>
  ),
  crop: <path d="M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2" />,

  /* shapes */
  rect: <rect x="3" y="5" width="18" height="14" />,
  roundedRect: <rect x="3" y="5" width="18" height="14" rx="4" />,
  ellipse: <ellipse cx="12" cy="12" rx="9" ry="7" />,
  polygon: <path d="M12 3l8 5v8l-8 5-8-5V8z" />,
  line: <path d="M4 20 20 4" />,
  arrow: <path d="M4 20 20 4M10 4h10v10" />,
  divider: <path d="M3 10h18M3 14h18" />,
  shape: (
    <>
      <rect x="3" y="3" width="10" height="10" rx="1" />
      <circle cx="16" cy="16" r="5" />
    </>
  ),
  fill: (
    <>
      <path d="m5 11 7-7 7 7-7 7z" />
      <path d="M20 15c1 1.5 1.5 2.5 1.5 3.5a1.5 1.5 0 0 1-3 0c0-1 .5-2 1.5-3.5z" />
    </>
  ),

  /* page */
  pageAdd: (
    <>
      {PAGE}
      <path d="M12 11v6M9 14h6" />
    </>
  ),
  pageRemove: (
    <>
      {PAGE}
      <path d="M9 14h6" />
    </>
  ),
  pageCopy: (
    <>
      <path d="M9 7H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3" />
      <rect x="9" y="2" width="11" height="15" rx="2" />
    </>
  ),
  pageSetup: (
    <>
      {PAGE}
      <path d="M8 9h4M8 13h8M8 17h8" />
    </>
  ),
  orientation: (
    <>
      <rect x="3" y="7" width="13" height="10" rx="1" />
      <path d="M19 4v8M17 6l2-2 2 2" />
    </>
  ),
  hash: <path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18" />,

  /* view */
  zoomIn: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-5-5M11 8v6M8 11h6" />
    </>
  ),
  zoomOut: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-5-5M8 11h6" />
    </>
  ),
  fitPage: (
    <>
      <rect x="7" y="4" width="10" height="16" rx="1" />
      <path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5" />
    </>
  ),
  fitWidth: <path d="M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3M3 4v16M21 4v16" />,
  fullscreen: <path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5" />,

  /* layers */
  layers: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />,
  layerAdd: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 4-2.2M19 14v6M16 17h6" />,

  designedNews: (
    <>
      <path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5" />
      <path d="M6 9h5M6 13h3M6 16h3M12 13h3M12 16h3" />
      <path d="M18 2l1.1 2.9L22 6l-2.9 1.1L18 10l-1.1-2.9L14 6l2.9-1.1z" />
    </>
  ),
  newspaper: (
    <>
      <path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z" />
      <path d="M17 9h3v9a2 2 0 0 1-4 0M7 9h7M7 13h3M7 16h3M12 13h2v3h-2z" />
    </>
  ),

  /* chat composer */
  infinity: <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z" />,
  plan: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  ask: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>
  ),
  paperclip: <path d="m21 11.5-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="1.5" />,
  file: (
    <>
      {PAGE}
      <path d="M14 3v5h5M9 13h6M9 17h4" />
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
