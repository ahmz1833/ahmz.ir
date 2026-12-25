# ahmz.ir

My site and CV. Plain HTML, CSS and WebGL2 with no build step. The only dependency is the Raasta demo, which is bundled ahead of time and loads on demand.

- `site/scene.js`: one set of blocks and the nine arrangements it moves between
- `site/boot.js`: the boot sector and the small 8086 emulator that runs it while the page loads
- `site/cv/`: the printable CV
- `tools/boot.asm`: source of the boot sector. Try it with `nasm -f bin tools/boot.asm -o boot.bin && qemu-system-i386 -drive format=raw,file=boot.bin`
- `tools/pdf.sh`: regenerates the PDF after the CV changes
- `site/raasta/`: [Raasta](https://github.com/ahmz1833/raasta) (GPL-3.0), bundled by `tools/raasta/build.js`

Run it with `python3 -m http.server -d site`.
