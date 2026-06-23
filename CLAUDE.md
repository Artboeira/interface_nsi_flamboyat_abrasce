# CLAUDE.md — Flamboyant · Mesa Interativa

Guia único do projeto para futuras alterações. Totem touch do **Flamboyant**
para a Feira ABRASCE 2026 (cliente NSI · Estúdio AB). Interface vanilla
(HTML/CSS/JS, sem build), data-driven, **offline**, rodando em Chrome kiosk no
Windows da mesa touch.

---

## ⭐ Regra de ouro

O **PSD é o design final do cliente**:
`../FEIRA ABRAPE/mesa-flamboyant-interface_V6.psd`. Em qualquer divergência
entre o código e o PSD, **o PSD vence**. Antes de mexer em layout/cor/tipo,
confira o PSD (preview: `qlmanage -t -s 1400 -o /tmp "<arquivo>.psd"`).

Princípios do design system Estúdio AB que valem aqui: cantos retos (só pílulas
999px), fills sólidos sem sombra, hairlines, movimento mecânico (sem
bounce/spring), zero emoji/frosted glass.

---

## Hardware alvo

- Mesa touch **TOUK WT55UH**, PC embutido **Windows 10** (Intel i3, 8 GB, SSD).
- **Full HD 1920×1080, 16:9, paisagem**, touch infravermelho (2 toques).
- O CSS escala via `:root { font-size: calc(100vh / 108) }` → `1rem = 1% da
  altura`. Em 1080p, `1rem = 10px` (1:1 com o design). Não usar px fixos.

---

## Arquitetura

Vanilla, sem dependências em runtime. Namespace global `window.FLAM`.

```
index.html              entry point único
config.json             TODA a árvore de conteúdo (data-driven)
css/
  colors_and_type.css   tokens Estúdio AB (não reescrever)
  theme-flamboyant.css  paleta vermelha + tipografia (override do AB)
  styles.css            layout + componentes + animações
  fonts/ofelia/         Ofelia Display (só o wordmark da marca)
js/
  utils.js   helpers + namespace FLAM (el(), fetchJSON, isVideo…)
  screens.js renderers: splash · menu(=submenu) · gallery
  router.js  history stack + cross-dissolve 300ms
  app.js     bootstrap, tap delegation, idle timeout, dev hook
assets/
  brand/star.png        estrela 3D (transparente)
  content/fotos/{plantas,perspectivas}/   imagens
videos/                 mp4 (GITIGNORED — transferir por pendrive)
scripts/                kiosk-launch.bat/.sh + watchdog.ps1
bin/miniserve.exe       servidor estático Windows (loopback)
docs/KIOSK.md           setup completo do totem
```

Ordem de carga dos scripts importa (cada um aumenta `FLAM`): utils → screens →
router → app.

### Fluxo de navegação
```
splash → menu (Vídeos / Fotos)
  Vídeos          → gallery (player de vídeo)
  Fotos (submenu) → Plantas / Perspectivas → gallery (imagens)
```
- `router` é uma pilha; `navigate` empilha, `back` desempilha, `reset` volta à
  splash. A tela é **reconstruída a cada navegação** (por isso as animações de
  entrada tocam sempre, inclusive no VOLTAR).
- Navegação por `data-action` delegado no `document` (`start`, `open`, `back`);
  nós do menu são endereçados por `data-path` (ex.: `fotos/plantas`).

---

## Conteúdo — `config.json` (o que você mais vai editar)

Cada galeria tem `assets` como lista de `{ src, title }`:

```jsonc
{
  "idleTimeoutMs": 420000,                 // idle → splash (ms) — ver abaixo
  "brand": { "name": "FLAMBOYANT", "star": "assets/brand/star.png" },
  "menu": [
    { "id": "videos", "label": "Vídeos", "type": "gallery", "assets": [
      { "src": "videos/acesso-shopping-01.mp4", "title": "Acesso Shopping" }
    ]},
    { "id": "fotos", "label": "Fotos", "type": "submenu", "items": [
      { "id": "plantas", "label": "Plantas", "type": "gallery", "assets": [
        { "src": "assets/content/fotos/plantas/planta-baixa-l3.png", "title": "PLANTA BAIXA L3" }
      ]},
      { "id": "perspectivas", "label": "Perspectivas", "type": "gallery", "assets": [ … ] }
    ]}
  ]
}
```

- **`type`**: `gallery` (mídia + chevrons) ou `submenu` (lista de pílulas).
- **`title`**: aparece no topo da galeria e **muda a cada slide** (CSS deixa em
  maiúsculas). Editável livremente aqui — sem tocar em código.
- **`src`**: caminho relativo. Vídeo é detectado por extensão (`.mp4` etc.) e
  vira `<video controls autoplay>`; senão vira `<img>`.
- **Ordem** da galeria = ordem do array. Reordene à vontade.
- Galeria sem assets → placeholder cinza. 1 asset → sem chevrons/índice. 2+ →
  chevrons cor cream + índice `01 / NN`.

### Adicionar/atualizar mídia
1. Coloque os arquivos em `videos/` ou `assets/content/fotos/<cat>/`.
2. Use **nomes web-safe** (sem espaço/acento/maiúscula): minúsculas, hífens.
   Ex.: `Praça Molhada 01.mp4` → `praca-molhada-01.mp4`.
3. Adicione `{ src, title }` no array correspondente do `config.json`.

---

## Tema & tipografia — `theme-flamboyant.css`

Cores (amostradas do PSD; confirmar contra o PSD final):
`--fl-red #A0191E` (splash) · `--fl-burgundy #470E0B` (conteúdo) ·
`--fl-gold` · `--fl-cream` (texto/linhas) · `--fl-media-gray` (placeholder).

Tipografia — **dois papéis**:
- **Wordmark/logo "Flamboyant"** → `--fl-font-wordmark` = **Ofelia Display**
  (peso `--fl-w-wordmark: 500`, Medium). Ofelia é usada **só** na marca.
- **Texto** (títulos, labels, índice) → `--fl-font-display` / `--fl-font-label`
  = **Helvetica por enquanto**. A fonte de texto definitiva é a **Utile**
  (ainda não recebida).

> ⚠️ A Ofelia recebida é **Trial**: glifos acentuados/pontuação vêm em branco
> (tofu) e o navegador não faz fallback. Por isso fica restrita ao wordmark
> (sem acentos). Para produção: licenciar Ofelia completa.
>
> **Quando a Utile chegar:** colocar os arquivos em `css/fonts/utile/`, criar os
> `@font-face` e pôr `'Utile'` como 1ª família em `--fl-font-display` e
> `--fl-font-label` (uma linha cada). Totem é offline → **sem** embed Typekit;
> self-host obrigatório.

---

## Animações

- **Entrada de tela** (`styles.css`, seção "Entrance animations"): elementos
  sobem/aparecem com leve stagger via `.screen.is-active .elemento`. Curva
  `--fl-ease`, ~720–1040ms. Estrelas só fazem fade (não translate).
- **Estrela girando**: `.star-img` gira `fl-spin 44s linear infinite` em todas
  as telas. Na galeria a estrela fica **à frente** da mídia (z-index 4).
- **Sem borda nas mídias**: `.media__frame` não tem `border` (decisão do PSD).
- `prefers-reduced-motion` desliga as animações.

### Idle timeout (volta à splash)
`config.json → idleTimeoutMs` (ms). Atual: **420000 = 7 min**. Qualquer
toque/clique/scroll rearma o timer (`app.js`). Ao expirar, se não estiver na
splash, `router.reset()` → splash. Para feira, 2–3 min costuma ser melhor.

---

## Rodar localmente (dev) & QA

```bash
# servidor simples
python3 -m http.server 8765 --bind 127.0.0.1   # → http://localhost:8765/
# ou launcher dev (sobe Chrome kiosk)
scripts/kiosk-launch.sh
```

- **Dev hook** (só dev, sem efeito no kiosk): abre direto numa tela —
  `?screen=menu` · `?screen=submenu&path=fotos` ·
  `?screen=gallery&path=fotos/plantas`.
- **Teclado** (no setup, com teclado): `Esc`/`Backspace` = voltar; `←/→` =
  navegar galeria.
- **Screenshot headless** (verificação visual):
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless=new --disable-gpu --window-size=1920,1080 \
    --force-device-scale-factor=1 --virtual-time-budget=2500 \
    --screenshot=/tmp/shot.png "http://127.0.0.1:8765/?screen=splash"
  ```
- Sempre **encerrar o servidor** de teste depois e **não deixar arquivos
  temporários** (ex.: `_fonttest.html`) no projeto.

---

## Deploy no totem (Windows) — resumo

Detalhe completo em [docs/KIOSK.md](docs/KIOSK.md). Pré-requisitos: Windows 10/11,
Chrome instalado, pasta copiada para o disco, `bin/miniserve.exe` presente.

1. **Copiar a pasta inteira** para o disco da mesa (incluindo `videos/` — eles
   são gitignored; transferir por pendrive/HD, não por git clone).
2. Teste: duplo-clique em `scripts/kiosk-launch.bat` (sobe miniserve `:8765`
   loopback + Chrome `--kiosk ?kiosk=1`).
3. Autostart: atalho do `.bat` (ou `watchdog.ps1`) em `shell:startup`; login
   automático; Sleep/Screensaver = Never.
4. Rodar o checklist pré-show do `docs/KIOSK.md`.

`?kiosk=1` ativa `cursor: none`. O watchdog relança Chrome+miniserve se cair.

---

## Convenções / armadilhas

- Não introduzir build step nem dependências de runtime — é vanilla por design
  (offline, deploy simples).
- Não usar `#fff`/`white` como fundo; usar os tokens `--fl-*`.
- Mídias **sem moldura branca**; estrela **à frente** na galeria (PSD).
- Nomes de arquivo de mídia sempre web-safe (slug). Cuidado com **colisão de
  slug** (ex.: `Highline.png` e `Highline_.png` → resolver para `highline-1` /
  `highline-2`).
- `videos/` é gitignored — nunca assumir que um clone tem os vídeos.

---

## Pendências

- **Utile** (fonte de texto) — substituir Helvetica quando chegar.
- **Ofelia licenciada** (hoje Trial) para produção.
- Confirmar bordô de conteúdo e dourado dos chevrons contra o PSD final.
- Validar volume de áudio dos vídeos no pré-show.
