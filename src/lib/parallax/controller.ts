import {
  clampUnit, inputSource, layerOffset, padRangeOrDefault, padUnit, pointerUnit, tiltUnit,
  type ParallaxClock, type ParallaxHandle, type ParallaxInput, type ParallaxLayer
} from '../parallax.js'

export type ParallaxHost = {
  clock: ParallaxClock
  travel: number
  resting: boolean
  input: ParallaxInput
}

/** Moves layers outside React, so a pointer or clock tick never renders a component. */
export function createParallax(initial: ParallaxHost) {
  let host = initial
  const layers = new Set<ParallaxLayer>()
  let root: HTMLElement | undefined
  let pointer: { x: number; y: number } | undefined
  let tilt = { x: 0, y: 0 }
  let inside = false
  let held = false
  let stopClock: (() => void) | undefined
  let source = inputSource(initial.input)

  const handle: ParallaxHandle = {
    register(layer) {
      layers.add(layer)
      return () => { layers.delete(layer) }
    }
  }

  function write(layer: ParallaxLayer, x: number, y: number) {
    if (layer.x === x && layer.y === y) return
    layer.x = x
    layer.y = y
    layer.node.style.transform = 'translate(' + x + 'px, ' + y + 'px)'
  }

  function rest() {
    for (const layer of layers) write(layer, 0, 0)
  }

  function units() {
    const { input } = host
    if (typeof input === 'object' && input.source === 'manual') {
      return { x: clampUnit(input.x), y: clampUnit(input.y) }
    }
    if (typeof input === 'object' && input.source === 'pad') {
      return {
        x: padUnit(input.x, padRangeOrDefault(input.xRange)),
        y: padUnit(input.y, padRangeOrDefault(input.yRange), true)
      }
    }
    if (source === 'tilt') return tilt
    if (!inside || !pointer || !root) return { x: 0, y: 0 }
    // Always measure the stationary parent. Moving layers must not feed back into u.
    const box = root.getBoundingClientRect()
    if (!(box.width > 0 && box.height > 0)) return { x: 0, y: 0 }
    return {
      x: pointerUnit(pointer.x, box.left, box.width),
      y: pointerUnit(pointer.y, box.top, box.height)
    }
  }

  function apply() {
    if (held) return
    if (host.resting) {
      rest()
      return
    }
    const unit = units()
    const span = Number.isFinite(host.travel) ? host.travel : 4
    for (const layer of layers) {
      write(layer, layerOffset(unit.x, span, layer.depth()), layerOffset(unit.y, span, layer.depth()))
    }
  }

  function driving() {
    if (host.resting) return false
    if (source === 'pointer') return inside && !!pointer
    return true
  }

  function unsubscribe() {
    stopClock?.()
    stopClock = undefined
  }

  function syncClock() {
    if (driving()) {
      stopClock ??= host.clock.subscribe('motion', apply)
      return
    }
    unsubscribe()
    if (!held) rest()
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch') return
    pointer = { x: event.clientX, y: event.clientY }
    inside = true
    syncClock()
  }

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0) return
    held = true
    pointer = { x: event.clientX, y: event.clientY }
    inside = true
  }

  function onPointerUp() {
    if (!held) return
    held = false
    if (root && pointer) {
      const box = root.getBoundingClientRect()
      inside = pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom
    }
    if (!inside) {
      pointer = undefined
      syncClock()
      return
    }
    apply()
  }

  function onPointerLeave() {
    if (held) return
    pointer = undefined
    inside = false
    syncClock()
  }

  function onTilt(event: DeviceOrientationEvent) {
    tilt = { x: tiltUnit(event.gamma), y: tiltUnit(event.beta) }
  }

  function listen(node: HTMLElement) {
    if (source === 'pointer') {
      node.addEventListener('pointermove', onPointerMove)
      node.addEventListener('pointerleave', onPointerLeave)
      node.addEventListener('pointercancel', onPointerLeave)
      node.addEventListener('pointerdown', onPointerDown)
    }
    if (source === 'tilt') window.addEventListener('deviceorientation', onTilt)
  }

  function unlisten(node: HTMLElement) {
    node.removeEventListener('pointermove', onPointerMove)
    node.removeEventListener('pointerleave', onPointerLeave)
    node.removeEventListener('pointercancel', onPointerLeave)
    node.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('deviceorientation', onTilt)
  }

  return {
    handle,
    update(next: ParallaxHost) {
      if (next.clock !== host.clock) unsubscribe()
      host = next
      if (!root) return
      const nextSource = inputSource(host.input)
      if (nextSource !== source) {
        unlisten(root)
        source = nextSource
        listen(root)
      }
      if (source !== 'pointer') onPointerLeave()
      else syncClock()
      apply()
    },
    mount(node: HTMLElement) {
      root = node
      listen(node)
      window.addEventListener('blur', onPointerLeave)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerUp)
      syncClock()
      apply()
      return () => {
        unlisten(node)
        window.removeEventListener('blur', onPointerLeave)
        window.removeEventListener('pointerup', onPointerUp)
        window.removeEventListener('pointercancel', onPointerUp)
        unsubscribe()
        held = false
        rest()
        root = undefined
      }
    }
  }
}
