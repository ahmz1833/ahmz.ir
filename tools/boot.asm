bits 16
org 0x7c00
mov ax,0xb800
mov es,ax
xor di,di
mov si,msg
mov ah,0x06
next: lodsb
test al,al
jz done
stosw
jmp next
done: hlt
msg: db "AH MZ",0
times 510-($-$$) db 0
dw 0xaa55
