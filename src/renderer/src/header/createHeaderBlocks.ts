import { textOverflow } from '@/editor/textMeasure'
import type { Block, PageSetup, TextBlock, ShapeBlock, ImageBlock, StoryRole } from '@/editor/model/types'
import { makeText, makeShape, makeImage } from '@/editor/model/defaults'
import type { NewspaperHeaderConfig } from './types'

export const MASTHEAD_HEIGHT = 88
export const FOLIO_HEIGHT = 24
export const HEADER_LOGO_ASSET_ID = '__header_logo__'

/**
 * Creates authentic broadsheet Masthead blocks for Page 1:
 * Ear Panels + Newspaper Brand Name + Tagline + Dateline Double Rules.
 */
export function createMastheadBlocks(
  setup: PageSetup,
  config: NewspaperHeaderConfig,
  layerId: string,
  totalPages: number = 1
): Block[] {
  const blocks: Block[] = []
  const startX = setup.margins.left
  const totalW = Math.max(100, setup.width - setup.margins.left - setup.margins.right)
  const startY = setup.margins.top
  const earW = Math.round(totalW * 0.22)

  const storyRef = {
    newsId: '__masthead__',
    role: 'dateline' as StoryRole,
    lead: false,
    category: 'general'
  }

  // 1. Left Ear Panel (Optional)
  if (config.showEarPanels) {
    const leftBox: ShapeBlock = {
      ...makeShape('rect', setup, { x: startX, y: startY + 2, layerId }),
      w: earW,
      h: 52,
      fill: '#f8fafc',
      stroke: '#cbd5e1',
      strokeWidth: 1,
      radius: 3,
      story: storyRef
    }
    const leftText: TextBlock = {
      ...makeText('caption', setup, { x: startX + 4, y: startY + 6, layerId }, config.leftEarText),
      w: earW - 8,
      h: 44,
      autoHeight: false,
      style: {
        fontFamily: 'Suranna, Tiro Telugu, sans-serif',
        fontSize: 10,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: '#475569',
        highlight: null,
        fill: null,
        align: 'center',
        valign: 'middle',
        lineHeight: 1.25,
        letterSpacing: 0,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 0,
        padding: 2
      },
      story: storyRef
    }
    blocks.push(leftBox, leftText)
  }

  // 2. Right Ear Panel (Optional)
  if (config.showEarPanels) {
    const rx = startX + totalW - earW
    const rightBox: ShapeBlock = {
      ...makeShape('rect', setup, { x: rx, y: startY + 2, layerId }),
      w: earW,
      h: 52,
      fill: '#f8fafc',
      stroke: '#cbd5e1',
      strokeWidth: 1,
      radius: 3,
      story: storyRef
    }
    const rightText: TextBlock = {
      ...makeText('caption', setup, { x: rx + 4, y: startY + 6, layerId }, config.rightEarText),
      w: earW - 8,
      h: 44,
      autoHeight: false,
      style: {
        fontFamily: 'Suranna, Tiro Telugu, sans-serif',
        fontSize: 10,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: '#475569',
        highlight: null,
        fill: null,
        align: 'center',
        valign: 'middle',
        lineHeight: 1.25,
        letterSpacing: 0,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 0,
        padding: 2
      },
      story: storyRef
    }
    blocks.push(rightBox, rightText)
  }

  // 3. Central Newspaper Name (Main Masthead Brand) + Optional Logo
  const centerW = config.showEarPanels ? totalW - earW * 2 - 16 : totalW
  const centerX = config.showEarPanels ? startX + earW + 8 : startX
  const hasLogo = Boolean(config.logoDataUrl)
  const logoPos = config.logoPosition || 'left'

  if (hasLogo && logoPos === 'center') {
    const logoBlock: ImageBlock = {
      ...makeImage(setup, { x: centerX, y: startY, layerId }, HEADER_LOGO_ASSET_ID, config.logoWidth || 240, config.logoHeight || 80, 'contain'),
      w: centerW,
      h: config.tagline ? 44 : 56,
      story: storyRef
    }
    blocks.push(logoBlock)
  } else {
    let textX = centerX
    let textW = centerW
    if (hasLogo && logoPos === 'left') {
      const logoSize = 54
      const logoBlock: ImageBlock = {
        ...makeImage(setup, { x: centerX, y: startY + 2, layerId }, HEADER_LOGO_ASSET_ID, config.logoWidth || logoSize, config.logoHeight || logoSize, 'contain'),
        w: logoSize,
        h: logoSize,
        story: storyRef
      }
      blocks.push(logoBlock)
      textX = centerX + logoSize + 8
      textW = Math.max(80, centerW - logoSize - 8)
    }

    const titleBlock: TextBlock = {
      ...makeText('headline', setup, { x: textX, y: startY, layerId }, config.name),
      w: textW,
      h: 44,
      autoHeight: false,
      style: {
        fontFamily: 'Gidugu, Suranna, Anek Telugu, Noto Sans Telugu, sans-serif',
        fontSize: 50,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: config.color || '#d32f2f',
        highlight: null,
        fill: null,
        align: 'center',
        valign: 'middle',
        lineHeight: 1.0,
        letterSpacing: 1,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 0,
        padding: 0
      },
      story: storyRef
    }
    // The tagline starts at 44px. Measure actual Telugu glyphs, including fallback fonts.
    while (titleBlock.style.fontSize > 12) {
      const { horizontal, vertical } = textOverflow(titleBlock.text, titleBlock.style, textW, titleBlock.h)
      if (!horizontal && !vertical) break
      titleBlock.style.fontSize--
    }
    blocks.push(titleBlock)
  }

  // 4. Tagline (Under Title)
  if (config.tagline) {
    const tagX = hasLogo && logoPos === 'left' ? centerX + 62 : centerX
    const tagW = hasLogo && logoPos === 'left' ? Math.max(80, centerW - 62) : centerW
    const taglineBlock: TextBlock = {
      ...makeText('caption', setup, { x: tagX, y: startY + 44, layerId }, config.tagline),
      w: tagW,
      h: 14,
      autoHeight: false,
      style: {
        fontFamily: 'Suranna, Tiro Telugu, sans-serif',
        fontSize: 11,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: '#64748b',
        highlight: null,
        fill: null,
        align: 'center',
        valign: 'middle',
        lineHeight: 1.1,
        letterSpacing: 0,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 0,
        padding: 0
      },
      story: storyRef
    }
    blocks.push(taglineBlock)
  }

  // 5. Dateline Strip (Enclosed between double rules)
  const ruleTop: ShapeBlock = {
    ...makeShape('line', setup, { x: startX, y: startY + 62, layerId }),
    w: totalW,
    h: 2,
    stroke: '#1e293b',
    strokeWidth: 1,
    story: storyRef
  }

  const pageSuffix = totalPages > 1 ? ` | మొత్తం పేజీలు: ${totalPages}` : ''
  const datelineTextStr = `${config.edition} ఎడిషన్ | ${config.date} | ${config.volume}, ${config.issue}${pageSuffix}`
  const datelineBlock: TextBlock = {
    ...makeText('caption', setup, { x: startX, y: startY + 65, layerId }, datelineTextStr),
    w: totalW,
    h: 16,
    autoHeight: false,
    style: {
      fontFamily: 'Suranna, Tiro Telugu, sans-serif',
      fontSize: 10.5,
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      color: '#0f172a',
      highlight: null,
      fill: null,
      align: 'center',
      valign: 'middle',
      lineHeight: 1.2,
      letterSpacing: 0,
      wordSpacing: 0,
      paragraphSpacing: 0,
      indent: 0,
      dropCap: false,
      columns: 1,
      columnGap: 0,
      padding: 0
    },
    story: storyRef
  }

  const ruleBottom: ShapeBlock = {
    ...makeShape('line', setup, { x: startX, y: startY + 84, layerId }),
    w: totalW,
    h: 2,
    stroke: '#1e293b',
    strokeWidth: 1.5,
    story: storyRef
  }

  blocks.push(ruleTop, datelineBlock, ruleBottom)
  return blocks
}

/**
 * Creates authentic broadsheet Folio Header blocks for Inside Pages (Page 2, 3, 4...):
 * Top Rule + Running Header Text (Page Number, Section, Paper Name, Date) + Bottom Rule.
 */
export function createFolioBlocks(
  setup: PageSetup,
  config: NewspaperHeaderConfig,
  pageN: number,
  _totalPages: number,
  category: string,
  layerId: string
): Block[] {
  const blocks: Block[] = []
  const startX = setup.margins.left
  const totalW = Math.max(100, setup.width - setup.margins.left - setup.margins.right)
  const startY = setup.margins.top

  const storyRef = {
    newsId: `__folio_${pageN}__`,
    role: 'dateline' as StoryRole,
    lead: false,
    category: 'general'
  }

  // Top Rule
  const ruleTop: ShapeBlock = {
    ...makeShape('line', setup, { x: startX, y: startY, layerId }),
    w: totalW,
    h: 2,
    stroke: '#94a3b8',
    strokeWidth: 0.75,
    story: storyRef
  }

  const isEven = pageN % 2 === 0
  const sectionLabel = category ? category.toUpperCase() : 'వార్తలు'
  const folioText = isEven
    ? `${pageN}   |   ${sectionLabel}   |   ${config.name}   |   ${config.edition}   |   ${config.date}`
    : `${config.date}   |   ${config.edition}   |   ${config.name}   |   ${sectionLabel}   |   ${pageN}`

  const textBlock: TextBlock = {
    ...makeText('caption', setup, { x: startX, y: startY + 2, layerId }, folioText),
    w: totalW,
    h: 18,
    autoHeight: false,
    style: {
      fontFamily: 'Suranna, Tiro Telugu, sans-serif',
      fontSize: 10,
      bold: true,
      italic: false,
      underline: false,
      strike: false,
      color: '#334155',
      highlight: null,
      fill: null,
      align: isEven ? 'left' : 'right',
      valign: 'middle',
      lineHeight: 1.2,
      letterSpacing: 0,
      wordSpacing: 0,
      paragraphSpacing: 0,
      indent: 0,
      dropCap: false,
      columns: 1,
      columnGap: 0,
      padding: 2
    },
    story: storyRef
  }

  // Bottom Rule
  const ruleBottom: ShapeBlock = {
    ...makeShape('line', setup, { x: startX, y: startY + FOLIO_HEIGHT, layerId }),
    w: totalW,
    h: 2,
    stroke: '#94a3b8',
    strokeWidth: 0.75,
    story: storyRef
  }

  blocks.push(ruleTop, textBlock, ruleBottom)
  return blocks
}
