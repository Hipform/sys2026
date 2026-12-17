type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>

// Range rectangles are in viewport pixels, including the stage's pan and zoom.
export function selectionRects(rects: Iterable<Box>, page: Box, zoom: number) {
  const result = []
  for (const rect of rects) {
    const left = Math.max(page.left, rect.left)
    const top = Math.max(page.top, rect.top)
    const width = Math.min(page.right, rect.right) - left
    const height = Math.min(page.bottom, rect.bottom) - top
    if (width > 0 && height > 0) {
      result.push({
        x: (left - page.left) / zoom,
        y: (top - page.top) / zoom,
        width: width / zoom,
        height: height / zoom,
      })
    }
  }
  return result
}
