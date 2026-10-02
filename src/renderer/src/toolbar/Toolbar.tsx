import './Toolbar.css'
import { SelectTool } from './tools/select-tool'
import { HandTool } from './tools/hand-tool'
import { TextTool } from './tools/text-tool'
import { HeadlineTool } from './tools/headline-tool'
import { MoreTextStyles } from './tools/more-text-styles'
import { ImageTool } from './tools/image-tool'
import { ShapesTool } from './tools/shapes-tool'
import { UndoTool } from './tools/undo-tool'
import { RedoTool } from './tools/redo-tool'
import { DeleteTool } from './tools/delete-tool'
import { ArrangeTool } from './tools/arrange-tool'
import { FontFamilyPicker } from './tools/font-family'
import { FontSizePicker } from './tools/font-size'
import { FontStyle } from './tools/font-style'
import { TextAlignment } from './tools/text-alignment'
import { ZoomTools } from './tools/zoom'
import { FitPageTool } from './tools/fit-page'
import { PreviewTool } from './tools/preview'
import { SaveTool } from './tools/save'
import { ExportPdfTool } from './tools/export-pdf'

/**
 * Main Toolbar component:
 * Directly maps every visual tool on the toolbar to its dedicated folder and file.
 */
export function Toolbar() {
  return (
    <div className="toolbar" role="toolbar" aria-label="Tools">
      <div className="trow">
        {/* Selection & Hand tools */}
        <div className="grp">
          <SelectTool />
          <HandTool />
        </div>

        {/* Text, Headline, More text styles, Gallery image, Shapes */}
        <div className="grp">
          <TextTool />
          <HeadlineTool />
          <MoreTextStyles />
          <ImageTool />
          <ShapesTool />
        </div>

        {/* Undo, Redo, Delete, Arrange */}
        <div className="grp">
          <UndoTool />
          <RedoTool />
          <DeleteTool />
          <ArrangeTool />
        </div>

        {/* Font family, Font size, B, I, U, Text alignment */}
        <div className="grp">
          <FontFamilyPicker />
          <FontSizePicker />
          <FontStyle />
          <TextAlignment />
        </div>

        <div className="spacer" />

        {/* Zoom Out, Zoom Percentage, Zoom In, Fit Page */}
        <div className="grp">
          <ZoomTools />
          <FitPageTool />
        </div>

        {/* Preview, Save, Export PDF */}
        <div className="grp">
          <PreviewTool />
          <SaveTool />
          <ExportPdfTool />
        </div>
      </div>
    </div>
  )
}
