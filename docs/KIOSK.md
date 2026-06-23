# Setup da mesa — Chrome kiosk em Windows

Este documento cobre o que falta para a mesa interativa ser ligada e "ir
ao ar" sozinha. Pré-requisitos:

- **Mesa touch TOUK WT55UH** com PC embutido (Intel i3, 8 GB, SSD,
  **Windows 10**) — Full HD 1920×1080, 16:9, touch infravermelho.
- Google Chrome instalado (`C:\Program Files\Google\Chrome\Application\chrome.exe`).
- Esta pasta `interface_feira/` copiada para o disco da mesa
  (caminho sugerido: `C:\flamboyant\interface_feira\`).
- `bin\miniserve.exe` já versionado dentro de `bin/` (ver
  [`bin/README.md`](../bin/README.md)).

## 1. Topologia

- **Mesa touch** Full HD 16:9 com PC embutido — é o único display; não há
  notebook externo nem segundo monitor. A interface roda localmente.
- **Áudio:** sai pela placa da própria mesa. O `<video>` HTML5 toca **com
  áudio** (`muted = false` em [`js/screens.js`](../js/screens.js)).
  Validar volume no pré-show.

A própria interface é o player. Toda imagem e vídeo sai do disco da mesa,
servida pelo miniserve local — sem rede, sem dependências externas.

## 2. Servidor estático local

O launcher [`scripts/kiosk-launch.bat`](../scripts/kiosk-launch.bat) sobe
`bin\miniserve.exe` na porta **8765**, escutando **só em loopback**
(`--interfaces 127.0.0.1`), e abre Chrome em `http://localhost:8765/?kiosk=1`.

Razões para essa rota:

- **Single .exe sem dependências:** a mesa não precisa de Python nem Node.
- **Loopback only:** a mesa fica offline na rede do show; nada exposto.
- **Mantém a arquitetura:** o app usa `fetch` para o `config.json` e
  caminhos relativos para os assets e mídia.

Teste manual do servidor (sem Chrome): em qualquer browser, abrir
`http://localhost:8765/` depois de rodar o `.bat`. Deve carregar a splash.

## 3. Chrome em modo kiosk

O `.bat` espera o miniserve responder antes de abrir Chrome. As flags
aplicadas:

```
--kiosk --start-fullscreen --window-size=1920,1080 --window-position=0,0
--noerrdialogs --disable-pinch --overscroll-history-navigation=0
--disable-features=TranslateUI --disable-translate --disable-infobars
--no-first-run --no-default-browser-check
--disable-session-crashed-bubble --disable-restore-session-state
--autoplay-policy=no-user-gesture-required
--user-data-dir=%TEMP%\flamboyant-kiosk-profile
```

`?kiosk=1` na URL ativa `cursor: none` na interface (`body[data-kiosk]`
em `css/styles.css`) — sem ponteiro visível se um mouse for plugado.

Teste manual: dois cliques em `kiosk-launch.bat`. A mesa deve subir em
fullscreen com a splash, sem bordas / cursor / abas.

## 4. Autostart no boot

Para a mesa virar ela mesma depois de qualquer reboot:

1. Win+R → `shell:startup` → abre a pasta de inicialização do usuário.
2. Crie um atalho (`Send to → Desktop (create shortcut)`) para
   `scripts/kiosk-launch.bat` e mova esse atalho para a pasta de Startup.
3. Faça login automático no Windows (Settings → Accounts → Sign-in options →
   "Sign in automatically"; em domínios corporativos, usar `netplwiz`).
4. Desligue Sleep / Screensaver (`Settings → Power & sleep` → tudo em "Never";
   `Personalization → Lock screen → Screen saver settings` → None).
5. Reinicie e confirme que a mesa volta ao ar sem intervenção.

## 5. Watchdog (opcional, recomendado)

Para relançar Chrome **e** miniserve se qualquer um cair (raro, mas
acontece em mostras longas), use o watchdog Powershell
[`scripts/watchdog.ps1`](../scripts/watchdog.ps1) em vez do `.bat`. Ele
monitora os dois processos e relança o par com back-off de 2 s.

Crie um `.bat` simples na Startup com:

```bat
@echo off
powershell.exe -WindowStyle Hidden -ExecutionPolicy Bypass -File "C:\flamboyant\interface_feira\scripts\watchdog.ps1"
```

> Se a mesa usa um perfil corporativo com `ExecutionPolicy` restrito, pode ser
> necessário rodar `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` uma
> vez como admin.

## 6. Sanidade pré-show — checklist

- [ ] `bin\miniserve.exe` presente na pasta.
- [ ] `kiosk-launch.bat` sobe sem erro; `http://localhost:8765/` responde.
- [ ] Chrome abre fullscreen na mesa, sem cursor, sem barras.
- [ ] Touch responde: `INÍCIO` na splash, pílulas `VÍDEOS`/`FOTOS`,
      submenu `PLANTAS`/`PERSPECTIVAS`, chevrons da galeria, `VOLTAR`.
- [ ] Pelo menos um vídeo (`videos/*.mp4`) presente e tocando com áudio
      audível pela saída da mesa.
- [ ] Galerias sem mídia caem no placeholder cinza gracioso (esperado
      enquanto o cliente não entrega os assets finais).
- [ ] Idle 7 min volta para a splash (ajustável em
      `config.json → idleTimeoutMs`).
- [ ] `kiosk-launch.bat` (ou watchdog) na pasta de Startup.
- [ ] Login automático + sleep/screensaver desativados.
- [ ] Reboot → mesa volta sozinha sem intervenção.

## 7. Atalhos de dev (Esc-hatches)

Na mesa em produção não há teclado — mas durante o setup, com teclado:

- `Esc` ou `Backspace` → voltar uma tela
- `←` / `→` numa `gallery` → imagem anterior / próxima
- `?screen=menu` ou `?screen=gallery&path=fotos/plantas` na URL → abre direto
  numa tela (QA de design; sem efeito no uso normal)
- `Alt + F4` → fecha o Chrome (watchdog relança em 2 s)
- `Ctrl + Shift + I` → DevTools
