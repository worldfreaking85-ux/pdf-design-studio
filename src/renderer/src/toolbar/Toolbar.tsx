import './Toolbar.css'
import { UndoTool } from './tools/undo-tool'
import { RedoTool } from './tools/redo-tool'
import { DeleteTool } from './tools/delete-tool'
import { FitPageTool } from './tools/fit-page'
import { FontFamilyPicker } from './tools/font-family'
import { BusyColorTool } from './tools/busy-color'
import { NormalColorTool } from './tools/normal-color'
import { WordSpacingTool } from './tools/word-spacing'
import { FontSizePicker } from './tools/font-size'
import { TextAlignment } from './tools/text-alignment'
import { FontStyle } from './tools/font-style'
import { ImageTool } from './tools/image-tool'
import { HeadlineTool } from './tools/headline-tool'
import { ParagraphTool } from './tools/paragraph-tool'
import { ShapesTool } from './tools/shapes-tool'
import { ZoomTools } from './tools/zoom'
import { PreviewTool } from './tools/preview'
import { PrintTool } from './tools/print'
import { ExportPdfTool } from './tools/export-pdf'
import { LanguageTool } from './tools/language-tool'
import { BulletedListTool } from './tools/bullet-list'
import { NumberedListTool } from './tools/numbered-list'
import { DraftsTool } from './tools/drafts-tool'

/**
 * Main Toolbar component:
 * Designed like Google Docs Material 3 pill toolbar (soft grey background, half-circle rounded capsule edges).
 *
 * Exact user-specified tool order:
 * 1. Undo
 * 2. Redo
 * 3. Delete
 * 4. Page Fit
 * 5. Font
 * 6. Busy Color (Background / Fill Color for Paragraph & Title)
 * 7. Normal Color (Text / Word Color for Title & Paragraph)
 * 8. Word Spacing
 * 9. Size
 * 10. Text Alignment
 * 11. B I U (Bold, Italic, Underline)
 * 12. Remaining tools (same as usual):
 *     - Gallery (Image Tool)
 *     - Drag & Draw (Shapes & Custom Draw)
 *     - Zoom & Preview
 *     - Print
 *     - Download (Export PDF)
 */
export function Toolbar() {
  return (
    <div className="toolbar" role="toolbar" aria-label="Tools">
      <div className="toolbar-pill">
        {/* 1. Undo, 2. Redo, 3. Delete */}
        <div className="grp">
          <UndoTool />
          <RedoTool />
          <DeleteTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 4. Page Fit */}
        <div className="grp">
          <FitPageTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 5. Font */}
        <div className="grp">
          <FontFamilyPicker />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 6. Busy Color (Background) & 7. Normal Color (Text Color) */}
        <div className="grp">
          <BusyColorTool />
          <NormalColorTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 8. Word Spacing */}
        <div className="grp">
          <WordSpacingTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 9. Size */}
        <div className="grp">
          <FontSizePicker />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 10. Text Alignment */}
        <div className="grp">
          <TextAlignment />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* 11. B I U (Bold, Italic, Underline) */}
        <div className="grp">
          <FontStyle />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* Bulleted List & Numbered List */}
        <div className="grp">
          <BulletedListTool />
          <NumberedListTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* Prominent Eye-Catching Headline (H), Paragraph (P) & Shapes Tools */}
        <div className="feature-btn-grp">
          <HeadlineTool />
          <ParagraphTool />
          <ShapesTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* Gallery / Image Tool */}
        <div className="grp">
          <ImageTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* Zoom & Preview */}
        <div className="grp">
          <ZoomTools />
          <PreviewTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* Print & Download (Export PDF) */}
        <div className="grp">
          <PrintTool />
          <ExportPdfTool />
        </div>

        <div className="toolbar-sep" aria-hidden="true" />

        {/* Language Selector Tool (at the very end) */}
        <div className="grp">
          <LanguageTool />
        </div>
      </div>

      {/* Drafts (Recycle Bin) for accidentally closed tabs */}
      <DraftsTool />
    </div>
  )
}
