import type { Attachment } from 'svelte/attachments'
import tippyJs, { type Props } from 'tippy.js'
import 'tippy.js/dist/tippy.css'

export function tippy(options: Partial<Props>): Attachment<HTMLElement> {
  return node => {
    const instance = tippyJs(node, {
      allowHTML: true,
      interactive: true,
      appendTo: () => document.body,
      onCreate(inst) {
        const box = inst.popper.querySelector('.tippy-box') as HTMLElement
        if (box) {
          box.style.backgroundColor = '#3d485e'
          box.style.color = '#fff'
          box.style.fontSize = '14px'
          box.style.borderRadius = '0.375rem'
          box.style.padding = '2px 2px'
        }
        const arrow = inst.popper.querySelector('.tippy-arrow') as HTMLElement
        if (arrow) {
          arrow.style.color = '#3d485e'
        }
      },
      ...options
    })

    return () => {
      instance.destroy()
    }
  }
}
