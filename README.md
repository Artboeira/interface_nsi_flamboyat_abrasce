# Flamboyant — Mesa Interativa (Feira ABRASCE 2026)

Totem touch do **Flamboyant** para a Feira ABRASCE, produzido pelo Estúdio AB
para a NSI. Interface vanilla (HTML/CSS/JS, sem build), data-driven, offline,
rodando em Chrome kiosk no Windows da mesa touch **TOUK WT55UH** (Full HD
1920×1080, 16:9, touch infravermelho, PC embutido Windows 10).

Mesma arquitetura comprovada do totem **JHSF Aviation Show**
(`../../AVIATION/interface_aviation`), simplificada para marca única e árvore
de conteúdo rasa.

## Como rodar (dev local)

```bash
# macOS / Linux — sobe http.server + Chrome kiosk
scripts/kiosk-launch.sh

# ou só o servidor, e abrir no browser:
python3 -m http.server 8765 --bind 127.0.0.1
#   → http://localhost:8765/
```

No Windows da mesa (produção): dois cliques em `scripts/kiosk-launch.bat`.
Ver [`docs/KIOSK.md`](docs/KIOSK.md) para autostart, watchdog e checklist.

### Atalhos de QA (com teclado, em dev)

- `Esc` / `Backspace` → voltar uma tela; `←` / `→` → navegar a galeria.
- `?screen=menu` · `?screen=submenu&path=fotos` · `?screen=gallery&path=fotos/plantas`
  → abre direto numa tela (sem efeito no uso normal em kiosk).

## Estrutura

```
interface_feira/
├── index.html               # entry point único
├── config.json              # árvore de conteúdo (data-driven)
├── css/
│   ├── colors_and_type.css  # tokens Estúdio AB
│   ├── theme-flamboyant.css # paleta vermelha Flamboyant (override)
│   ├── styles.css           # layout + componentes
│   └── fonts/               # Neue Haas Grotesk Display + Calling Code
├── js/
│   ├── utils.js             # helpers + namespace FLAM
│   ├── screens.js           # renderers: splash · menu/submenu · gallery
│   ├── router.js            # history stack + cross-dissolve 300ms
│   └── app.js               # bootstrap, tap delegation, idle timeout
├── assets/
│   ├── brand/star.png       # estrela 3D Flamboyant (transparente)
│   ├── icons/play.svg
│   └── content/fotos/{plantas,perspectivas}/   # imagens (01.png…)
├── videos/                  # mp4 (gitignored)
├── scripts/                 # kiosk-launch.bat/.sh + watchdog.ps1
├── bin/miniserve.exe        # servidor estático Windows (loopback)
└── docs/KIOSK.md            # setup do totem
```

## Fluxo de navegação

```
INÍCIO (splash)
 └─ VÍDEOS              → galeria (player de vídeo)
 └─ FOTOS  → PLANTAS    → galeria de imagens
           → PERSPECTIVAS → galeria de imagens
```

## Conteúdo (`config.json`)

A árvore é data-driven. Para popular as galerias, adicione os caminhos dos
assets aos arrays `assets`:

```jsonc
{
  "menu": [
    { "id": "videos", "label": "Vídeos", "type": "gallery",
      "assets": ["videos/01.mp4", "videos/02.mp4"] },
    { "id": "fotos", "label": "Fotos", "type": "submenu", "items": [
      { "id": "plantas", "label": "Plantas", "type": "gallery",
        "assets": ["assets/content/fotos/plantas/01.png"] },
      { "id": "perspectivas", "label": "Perspectivas", "type": "gallery",
        "assets": ["assets/content/fotos/perspectivas/01.png"] }
    ]}
  ]
}
```

- **Imagens:** PNG/JPG, ≤ ~300 KB cada, lado maior ≤ 1920px. Nomear
  `01.png`, `02.png` (zero-padded).
- **Vídeos:** MP4 H.264 1920×1080. Detectados por extensão e tocados com
  `<video controls autoplay>`. Ficam fora do git (ver `.gitignore`).
- Galeria com `assets` vazio → placeholder cinza gracioso. Com 1 asset →
  sem chevrons. Com 2+ → chevrons prev/next.

## Conteúdo carregado

Mídia entregue pelo cliente já copiada e referenciada no `config.json`
(nomes normalizados para slugs web-safe):

- **Vídeos:** 22 MP4 em `videos/` (fora do git — ver `.gitignore`).
- **Plantas:** 6 PNG em `assets/content/fotos/plantas/`.
- **Perspectivas:** 22 PNG em `assets/content/fotos/perspectivas/`.

Ordem das galerias = alfabética por nome de arquivo (agrupa os conjuntos:
Acesso Shopping, Highline, Masterplan, Praça Molhada, etc). Para reordenar,
basta reorganizar os arrays `assets` no `config.json`.

## Pendências (cliente)

- Fonte oficial Flamboyant, se houver (hoje stand-in Neue Haas Grotesk
  Display — ver flags em `css/theme-flamboyant.css`).
- Confirmar bordô de conteúdo e dourado dos chevrons contra o PSD final.
- Validar ordem das galerias (hoje alfabética) e volume de áudio dos vídeos.
