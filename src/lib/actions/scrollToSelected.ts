import type { Attachment } from 'svelte/attachments'

export function scrollToSelected(isSelected: boolean): Attachment<HTMLElement> {
  return node => {
    const container = node.parentElement
    if (isSelected && container) {
      const containerRect = container.getBoundingClientRect()
      const nodeRect = node.getBoundingClientRect()

      const distanceFromContainerLeft = nodeRect.left - containerRect.left
      const halfContainerWidth = containerRect.width / 2
      const halfNodeWidth = nodeRect.width / 2
      const targetScrollLeft =
        container.scrollLeft + distanceFromContainerLeft - halfContainerWidth + halfNodeWidth

      container.scrollTo({
        left: targetScrollLeft,
        behavior: 'auto'
      })
    }
  }
}
