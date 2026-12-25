import { run } from './boot.js'
import { createScene } from './scene.js'

const root = document.documentElement
const $ = (q) => document.querySelector(q)
const $$ = (q) => [...document.querySelectorAll(q)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const small = matchMedia('(max-width: 860px)').matches
root.classList.add('js')

const state = { at: 0, intro: 1, run: [-1, -1], fault: 0, faultNode: -1, pointer: [0, 0, 0] }

/* Where the page is, in layers: whole numbers hold, fractions are the climb between two. */
const layers = $$('.layer')
let stops = []
function measure() {
  const vh = innerHeight
  stops = layers.map((el) => {
    const top = el.offsetTop
    return [top, Math.max(top, top + el.offsetHeight - vh)]
  })
}
function position() {
  const y = scrollY
  for (let i = 0; i < stops.length - 1; i++) {
    if (y <= stops[i][1]) return i
    if (y < stops[i + 1][0]) return i + (y - stops[i][1]) / (stops[i + 1][0] - stops[i][1])
  }
  return stops.length - 1
}
new ResizeObserver(measure).observe($('#main'))
measure()

/* One gesture, one station. A section taller than the window scrolls to its end first. */
const touch = matchMedia('(max-width: 860px), (pointer: coarse)')
let travel = 0, moving = false, arrived = 0
const station = () => Math.round(position())
const locked = () => root.classList.contains('booting')

function go(i) {
  i = Math.max(0, Math.min(stops.length - 1, i))
  const from = scrollY
  // Going back one section lands on its end, so a tall one is read upwards.
  const to = i === station() - 1 ? stops[i][1] : stops[i][0]
  const length = still ? 0 : Math.min(2200, 1150 + 220 * Math.max(0, Math.abs(i - position()) - 1))
  const id = ++travel, start = performance.now()
  moving = true
  const step = (now) => {
    if (id !== travel) return
    const t = length ? Math.min(1, Math.max(0, now - start) / length) : 1
    const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
    scrollTo({ top: from + (to - from) * e, behavior: 'instant' })
    if (t < 1) requestAnimationFrame(step)
    else { moving = false; arrived = performance.now() }
  }
  requestAnimationFrame(step)
}

function advance(dir, amount) {
  const i = station(), y = scrollY, [top, end] = stops[i]
  const room = dir > 0 ? end - y : y - top
  if (room > 2 && y >= top - 2 && y <= end + 2) scrollBy({ top: dir * Math.min(room, amount), behavior: 'instant' })
  else go(i + dir)
}

// The Raasta demo scrolls its own text first, then hands the wheel back to the page.
function scrollsInside(el, dy) {
  for (const box = el.closest?.('.raasta, .rst-editor'); box && el; el = el === box ? null : el.parentElement) {
    if (el.scrollHeight - el.clientHeight < 2 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue
    if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true
  }
  return false
}

let lastWheel = 0, lastDelta = 0, sum = 0
addEventListener('wheel', (e) => {
  if (touch.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
  if (scrollsInside(e.target, e.deltaY)) return
  e.preventDefault()
  const now = performance.now(), delta = e.deltaY * [1, 32, innerHeight][e.deltaMode], size = Math.abs(delta)
  const fresh = now - lastWheel > 140
  // A trackpad keeps sending shrinking deltas after the fingers lift; those must not start another trip.
  const pushed = fresh || size > lastDelta * 1.4 + 4 || (size >= 30 && size >= lastDelta && now - arrived > 250)
  lastWheel = now
  lastDelta = size
  if (moving || locked() || !pushed) return
  sum = fresh || Math.sign(sum) !== Math.sign(delta) ? delta : sum + delta
  if (Math.abs(sum) < 8) return
  const push = Math.abs(sum)
  sum = 0
  advance(Math.sign(delta), push)
}, { passive: false })

addEventListener('keydown', (e) => {
  if (touch.matches || locked() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('.raasta, .rst-editor, input, textarea, [contenteditable]')) return
  if (e.key === ' ' && e.target.closest?.('button, a')) return
  const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key]
  if (!dir && e.key !== 'Home' && e.key !== 'End') return
  e.preventDefault()
  if (moving) return
  if (dir) advance(dir, e.key.startsWith('Arrow') ? 80 : innerHeight * 0.8)
  else go(e.key === 'Home' ? 0 : stops.length - 1)
})

// Dragging the scrollbar can end between two stations.
addEventListener('scrollend', () => {
  if (touch.matches || moving || locked()) return
  const at = position()
  if (Math.abs(at - Math.round(at)) > 0.002) go(Math.round(at))
})

addEventListener('resize', () => {
  const i = current
  measure()
  if (!touch.matches && !moving && i >= 0) scrollTo({ top: stops[i][0], behavior: 'instant' })
})

for (const a of $$('.climb a, .mark')) {
  a.addEventListener('click', (e) => {
    if (touch.matches || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    const i = layers.findIndex((el) => `#${el.id}` === a.hash)
    history.pushState(null, '', a.hash)
    layers[i].tabIndex = -1
    layers[i].focus({ preventScroll: true })
    go(i)
  })
}

const links = $$('.climb a')
let current = -1
function mark(at) {
  const i = Math.round(at)
  if (i === current) return
  current = i
  root.classList.toggle('away', i > 0)
  for (const a of links) {
    if (a.hash === `#${layers[i].id}`) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
  }
}

const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target) }
}, { rootMargin: '0px 0px -12% 0px' })
$$('h2').forEach((h) => seen.observe(h))

/* return 42, as assembled by clang for each target */
const ISA = {
  'x86-64': [['b8 2a 00 00 00', 'mov  eax, 42'], ['c3', 'ret']],
  i386: [['b8 2a 00 00 00', 'mov  eax, 42'], ['c3', 'ret']],
  MIPS: [['2a 00 02 24', 'addiu $2, $0, 42'], ['08 00 e0 03', 'jr    $31'], ['00 00 00 00', 'nop']],
  's390x': [['a7 29 00 2a', 'lghi %r2, 42'], ['07 fe', 'br   %r14']],
  'RISC-V': [['13 05 a0 02', 'li   a0, 42'], ['82 80', 'ret']],
  ARMv7: [['2a 00 a0 e3', 'mov  r0, #42'], ['1e ff 2f e1', 'bx   lr']],
  AArch64: [['40 05 80 52', 'mov  w0, #42'], ['c0 03 5f d6', 'ret']],
}
const chips = Object.keys(ISA).map((name) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = name
  b.setAttribute('aria-pressed', name === 'x86-64')
  b.onclick = () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', c === b))
    $('#isa-name').textContent = name
    $('#isa-code code').textContent = ISA[name].map(([hex, asm]) => hex.padEnd(17) + asm).join('\n')
  }
  return b
})
$('#isa').append(...chips)

/* Faults on the cluster */
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let faultGoal = 0
const faults = $$('[data-fault]')
faults.forEach((b) => {
  b.onclick = async () => {
    faults.forEach((x) => { x.disabled = true })
    const node = b.dataset.fault === 'node' ? 1 + Math.floor(Math.random() * 6) : -1
    state.faultNode = node
    faultGoal = 1
    $('#fault-status').textContent = node > 0
      ? `Probes to node ${node} fail on both networks, so the fault is the machine or the network under it.`
      : 'Only pod network probes fail. The machines still reach each other, so the fault is the CNI.'
    await wait(5200)
    faultGoal = 0
    $('#fault-status').textContent = 'Recovered. All probes pass on both networks.'
    await wait(1400)
    faults.forEach((x) => { x.disabled = false })
    b.focus({ preventScroll: true })
  }
})

if (!small) {
  addEventListener('pointermove', (e) => {
    pointer = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 1]
  }, { passive: true })
  root.addEventListener('pointerleave', () => { pointer[2] = 0 })
}
let pointer = [0, 0, 0]

/* Boot: run the sector, then let its bytes become the title. */
async function boot() {
  const el = document.createElement('div')
  el.className = 'boot'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<div class="regs"></div><div><div class="vga"></div><div class="op"></div></div><div class="hint">512 bytes, really running. Press any key to skip.</div>'
  document.body.append(el)
  const [regs, vga, op] = ['.regs', '.vga', '.op'].map((q) => el.querySelector(q))
  let skip = false
  const stop = () => { skip = true }
  const events = ['keydown', 'pointerdown', 'wheel', 'touchmove']
  events.forEach((n) => addEventListener(n, stop, { once: true, passive: true }))
  state.intro = 0
  for (const s of run()) {
    regs.textContent = s.regs
    vga.textContent = s.screen
    op.textContent = s.op
    state.run = [s.at, s.at + s.size]
    if (!skip) await wait(s.op.includes('stosw') ? 95 : 42)
  }
  if (!skip) await wait(260)
  state.run = [-1, -1]
  el.classList.add('done')
  root.classList.remove('booting')
  const from = performance.now(), length = skip ? 500 : 1700
  await new Promise((done) => {
    const step = (now) => {
      state.intro = Math.min(1, (now - from) / length)
      state.intro < 1 ? requestAnimationFrame(step) : done()
    }
    requestAnimationFrame(step)
  })
  events.forEach((n) => removeEventListener(n, stop))
  el.remove()
}

let booted = false
try { booted = sessionStorage.getItem('booted') } catch {}

let scene = null
try { scene = await createScene($('#scene'), { still, small }) } catch (e) { console.error(e) }

if (scene) {
  root.classList.add('gl')
  state.at = position()
  let last = 0, slow = 0, frames = 0, drawn = ''
  const frame = (now) => {
    requestAnimationFrame(frame)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    const ease = 1 - Math.exp(-dt * 7), goal = position()
    state.at = still ? Math.round(goal) : Math.abs(goal - state.at) < 1e-4 ? goal : state.at + (goal - state.at) * ease
    state.fault = still ? faultGoal : state.fault + (faultGoal - state.fault) * (1 - Math.exp(-dt * 3))
    state.pointer = state.pointer.map((v, i) => v + (pointer[i] - v) * ease)
    mark(goal)
    if (still) {
      const key = [state.at, state.fault, state.faultNode, innerWidth, innerHeight].join()
      if (key === drawn) return
      drawn = key
    }
    const { glow, top } = scene.draw(now / 1000, state)
    root.style.setProperty('--hot', `rgb(${glow.map((v) => Math.round(v * 255))})`)
    root.style.setProperty('--bg', `rgb(${top.map((v) => Math.round(v * 255))})`)
    if (++frames > 30 && dt < 0.1) {
      slow = slow * 0.95 + dt * 0.05
      if (slow > 0.026) { scene.slower(); slow = 0; frames = 0 }
    }
  }
  requestAnimationFrame(frame)
} else {
  addEventListener('scroll', () => mark(position()), { passive: true })
  mark(position())
}

if (scene && !still && !booted && !location.hash && scrollY < 10) {
  await boot()
  try { sessionStorage.setItem('booted', '1') } catch {}
} else {
  root.classList.remove('booting')
}

// Raasta is about 780 KB on the wire, so fetch it only when the Editors section comes near.
const demo = $('.raasta')
new IntersectionObserver(async ([hit], watch) => {
  if (!hit.isIntersecting) return
  watch.disconnect()
  try {
    const { createEditor } = await import('/raasta/editor.js')
    const host = document.createElement('div')
    const value = 'سلام! این خط از راست شروع می‌شود، حتی با **Kubernetes** وسطش.\n\nThis one starts from the left. Edit both.\n\n- [x] راست‌چین و چپ‌چین کنار هم\n- [ ] Try the split view'
    demo.replaceChildren(host)
    createEditor(host, {
      value,
      format: 'md',
      theme: 'dark',
      locale: 'en',
      katexFontsUrl: '/raasta/fonts/',
      features: { mermaid: false, images: false },
      layout: { height: '268px', toolbarOverflow: 'menu' },
      chrome: {
        toolbar: ['bold', 'italic', 'link', '|', 'heading', 'bulletList', 'taskList', 'table', '|', 'toggleDir', 'insertZwnj', '|', 'mode'],
        statusBar: false,
      },
    })
  } catch (e) { console.error(e) } // The static sample stays in place.
}, { rootMargin: '60% 0px' }).observe(demo)
