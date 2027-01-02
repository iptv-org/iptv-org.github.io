import type { Component } from 'svelte'

export interface ModalCallbacks {
  onClose: () => void
  onClosed: () => void
  onOpen: () => void
  onOpened: () => void
}

export class ModalContext {
  isOpen = $state(false)
  component = $state<Component<Record<string, unknown>> | null>(null)
  props = $state<Record<string, unknown>>({})
  callbacks = $state<ModalCallbacks>({
    onClose: () => {},
    onClosed: () => {},
    onOpen: () => {},
    onOpened: () => {}
  })

  open<T extends object>(
    component: Component<T>,
    props: T = {} as T,
    callbacks: Partial<ModalCallbacks> = {}
  ) {
    this.callbacks = { ...this.callbacks, ...callbacks }
    if (typeof this.callbacks.onOpen === 'function') this.callbacks.onOpen()
    this.component = component as unknown as Component<Record<string, unknown>>
    this.props = props as Record<string, unknown>
    this.isOpen = true
    if (typeof this.callbacks.onOpened === 'function') this.callbacks.onOpened()
  }

  close(callbacks: Partial<ModalCallbacks> = {}) {
    this.callbacks = { ...this.callbacks, ...callbacks }
    if (typeof this.callbacks.onClose === 'function') this.callbacks.onClose()
    this.isOpen = false
    this.component = null
    if (typeof this.callbacks.onClosed === 'function') this.callbacks.onClosed()
  }
}

export const MODAL_KEY = 'modal'
