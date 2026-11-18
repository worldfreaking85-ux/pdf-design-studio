(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NewspaperGrid = api;
})(globalThis, function () {
  'use strict';

  const PX_PER_MM = 96 / 25.4;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const numeric = (value, fallback) => {
    if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return fallback;
    return Number.isFinite(Number(value)) ? Number(value) : fallback;
  };

  function normalizeGridSettings(settings, dimensions) {
    const source = settings || {};
    const widthMm = Math.max(10, numeric(dimensions && dimensions.widthMm, 297));
    const heightMm = Math.max(10, numeric(dimensions && dimensions.heightMm, 420));
    const columnCount = Math.round(clamp(numeric(source.columnCount, 6), 1, 8));
    const marginLimit = 10;
    const fitMargins = (first, second, dimension) => {
      let a = clamp(numeric(source[first], 12), 0, dimension - marginLimit);
      let b = clamp(numeric(source[second], 12), 0, dimension - marginLimit);
      const available = dimension - marginLimit;
      if (a + b > available) {
        const ratio = available / (a + b);
        a *= ratio;
        b *= ratio;
      }
      return [a, b];
    };
    const [marginLeft, marginRight] = fitMargins('marginLeft', 'marginRight', widthMm);
    const [marginTop, marginBottom] = fitMargins('marginTop', 'marginBottom', heightMm);
    const contentWidthMm = widthMm - marginLeft - marginRight;
    const maxGutter = columnCount > 1
      ? Math.max(0, (contentWidthMm - columnCount * 0.5) / (columnCount - 1))
      : 200;
    const gutterWidth = clamp(numeric(source.gutterWidth, 4), 0, maxGutter);

    return {
      columnCount,
      gutterWidth,
      marginTop,
      marginBottom,
      marginLeft,
      marginRight,
      showGrid: source.showGrid !== false,
      showMargins: source.showMargins !== false,
      showGutters: source.showGutters !== false,
      snapToGrid: source.snapToGrid !== false
    };
  }

  function calculateColumns(settings, dimensions) {
    const widthMm = Math.max(10, numeric(dimensions && dimensions.widthMm, 297));
    const heightMm = Math.max(10, numeric(dimensions && dimensions.heightMm, 420));
    const grid = normalizeGridSettings(settings, { widthMm, heightMm });
    const contentWidthMm = widthMm - grid.marginLeft - grid.marginRight;
    const contentHeightMm = heightMm - grid.marginTop - grid.marginBottom;
    const totalGutterMm = (grid.columnCount - 1) * grid.gutterWidth;
    const columnWidthMm = (contentWidthMm - totalGutterMm) / grid.columnCount;
    return {
      ...grid,
      pageWidthMm: widthMm,
      pageHeightMm: heightMm,
      contentWidthMm,
      contentHeightMm,
      totalGutterMm,
      columnWidthMm
    };
  }

  function normalizePlacement(startColumn, columnSpan, columnCount) {
    const count = Math.round(clamp(numeric(columnCount, 6), 1, 8));
    const span = Math.round(clamp(numeric(columnSpan, 1), 1, count));
    const start = Math.round(clamp(numeric(startColumn, 1), 1, count - span + 1));
    return { startColumn: start, columnSpan: span };
  }

  function columnStartMm(startColumn, metrics) {
    const placement = normalizePlacement(startColumn, 1, metrics.columnCount);
    return (placement.startColumn - 1) * (metrics.columnWidthMm + metrics.gutterWidth);
  }

  function spanWidthMm(columnSpan, metrics) {
    const span = Math.round(clamp(numeric(columnSpan, 1), 1, metrics.columnCount));
    return span * metrics.columnWidthMm + (span - 1) * metrics.gutterWidth;
  }

  function migrateLegacyPlacements(articles, legacyColumnCount, columnCount) {
    const oldCount = Math.max(1, Math.round(numeric(legacyColumnCount, 1)));
    const newCount = Math.round(clamp(numeric(columnCount, 6), 1, 8));
    let used = 0;
    return articles.map(article => {
      const legacySpan = Math.round(clamp(numeric(article.w, 1), 1, oldCount));
      if (used + legacySpan > oldCount) used = 0;
      const legacyStart = used + 1;
      const columnSpan = Math.round(clamp(legacySpan * newCount / oldCount, 1, newCount));
      const startColumn = Math.round((legacyStart - 1) * newCount / oldCount) + 1;
      const placement = normalizePlacement(startColumn, columnSpan, newCount);
      used += legacySpan;
      return placement;
    });
  }

  function snapPlacement(xMm, widthMm, metrics) {
    const pitch = metrics.columnWidthMm + metrics.gutterWidth;
    const startColumn = Math.round(Math.max(0, numeric(xMm, 0)) / pitch) + 1;
    const start = Math.round(clamp(startColumn, 1, metrics.columnCount));
    const available = metrics.columnCount - start + 1;
    let columnSpan = 1;
    let error = Infinity;
    for (let span = 1; span <= available; span++) {
      const nextError = Math.abs(spanWidthMm(span, metrics) - numeric(widthMm, metrics.columnWidthMm));
      if (nextError < error) {
        error = nextError;
        columnSpan = span;
      }
    }
    return normalizePlacement(start, columnSpan, metrics.columnCount);
  }

  return {
    PX_PER_MM,
    mmToPx: value => numeric(value, 0) * PX_PER_MM,
    clamp,
    normalizeGridSettings,
    calculateColumns,
    normalizePlacement,
    columnStartMm,
    spanWidthMm,
    migrateLegacyPlacements,
    snapPlacement
  };
});
