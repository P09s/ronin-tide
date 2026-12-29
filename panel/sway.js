// Lanterns as damped pendulums: wind, the cursor and the finishing cut all push them.

const STIFFNESS = 26
const DAMPING = 1.9
const LIMIT = 12

export function createSway(window) {
  /** @type {Map<HTMLElement, {angle:number, speed:number, phase:number, urgent:boolean}>} */
  const lanterns = new Map()
  let lastX = null, count = 0

  function push(item, amount) {
    item.speed = Math.max(-65, Math.min(65, item.speed + amount))
  }
  function onPointer(event) {
    const dx = lastX === null ? 0 : event.clientX - lastX
    lastX = event.clientX
    if (!dx) return
    for (const [node, item] of lanterns) {
      const box = node.getBoundingClientRect()
      const near = event.clientX > box.left - 12 && event.clientX < box.right + 12 && event.clientY > box.top && event.clientY < box.bottom + 12
      if (near) push(item, -dx * 1.6)
    }
  }
  const forget = () => { lastX = null }
  window.addEventListener('pointermove', onPointer)
  window.document.addEventListener('pointerleave', forget)

  return {
    add(node) { count++; lanterns.set(node, { angle: 0, speed: count % 2 ? 26 : -26, phase: count * 1.7, urgent: false }) },
    remove(node) { lanterns.delete(node) },
    setUrgent(node, urgent) {
      const item = lanterns.get(node)
      if (urgent && !item.urgent) push(item, 45)
      item.urgent = urgent
    },
    gust(amount) { for (const item of lanterns.values()) push(item, amount) },
    step(t, dt) {
      for (const [node, item] of lanterns) {
        const wind = Math.sin(t * 0.9 + item.phase) * 1.7 + (item.urgent ? Math.sin(t * 3.1) * 2.2 : 0)
        // Two half steps keep the spring steady when a frame is late.
        for (let i = 0; i < 2; i++) {
          item.speed += ((wind - item.angle) * STIFFNESS - item.speed * DAMPING) * (dt / 2)
          item.angle = Math.max(-LIMIT, Math.min(LIMIT, item.angle + item.speed * (dt / 2)))
        }
        node.style.setProperty('--swing', `${item.angle.toFixed(2)}deg`)
        node.style.setProperty('--lag', `${(item.speed * -0.07).toFixed(2)}deg`)
      }
    },
    dispose() {
      window.removeEventListener('pointermove', onPointer)
      window.document.removeEventListener('pointerleave', forget)
      lanterns.clear()
    }
  }
}
