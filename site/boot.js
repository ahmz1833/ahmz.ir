// A real boot sector (tools/boot.asm) and just enough of an 8086 to run it.
const CODE = 'b800b88ec031ffbe157cb406ac84c07403abebf8f44148204d5a00'
export const sector = new Uint8Array(512)
CODE.match(/../g).forEach((h, i) => { sector[i] = parseInt(h, 16) })
sector[510] = 0x55
sector[511] = 0xaa

const ORG = 0x7c00
const hex = (n, w) => n.toString(16).padStart(w, '0')

export function* run() {
  const r = { ax: 0, si: 0, di: 0, es: 0, ip: ORG, zf: 0 }
  let screen = ''
  const at = (a) => sector[a - ORG]
  const word = (a) => at(a) | (at(a + 1) << 8)
  const rel = (a) => (at(a) << 24) >> 24
  for (;;) {
    const ip = r.ip
    let size = 1, text = ''
    switch (at(ip)) {
      case 0xb8: size = 3; r.ax = word(ip + 1); text = `mov ax,0x${hex(r.ax, 4)}`; break
      case 0x8e: size = 2; r.es = r.ax; text = 'mov es,ax'; break
      case 0x31: size = 2; r.di = 0; r.zf = 1; text = 'xor di,di'; break
      case 0xbe: size = 3; r.si = word(ip + 1); text = `mov si,0x${hex(r.si, 4)}`; break
      case 0xb4: size = 2; r.ax = (r.ax & 255) | (at(ip + 1) << 8); text = 'mov ah,0x06'; break
      case 0xac: r.ax = (r.ax & 0xff00) | at(r.si++); text = 'lodsb'; break
      case 0x84: size = 2; r.zf = +!(r.ax & 255); text = 'test al,al'; break
      case 0x74: size = 2; text = `jz 0x${hex(ip + 2 + rel(ip + 1), 4)}`; if (r.zf) r.ip += rel(ip + 1); break
      case 0xeb: size = 2; text = `jmp 0x${hex(ip + 2 + rel(ip + 1), 4)}`; r.ip += rel(ip + 1); break
      case 0xab:
        if (r.es === 0xb800) screen += String.fromCharCode(r.ax & 255)
        r.di += 2; text = 'stosw'; break
      case 0xf4: text = 'hlt'; break
      default: throw new Error(`bad opcode at ${hex(ip, 4)}`)
    }
    r.ip += size
    const bytes = [...sector.slice(ip - ORG, ip - ORG + size)].map((b) => hex(b, 2)).join(' ')
    yield {
      at: ip - ORG, size, screen, halted: text === 'hlt',
      op: `${hex(ip, 4)}  ${bytes.padEnd(9)} ${text}`,
      regs: `ax ${hex(r.ax, 4)}  si ${hex(r.si, 4)}  di ${hex(r.di, 4)}  es ${hex(r.es, 4)}  zf ${r.zf}`,
    }
    if (text === 'hlt') return
  }
}
