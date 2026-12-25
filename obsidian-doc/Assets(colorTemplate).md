# Plainii Color Template

Plainii Chrome Extension에서 사용하는 color source of truth. 코드에서는 hex 값을 직접 사용하지 않고 `client/ui/assets/colors.css`의 `--plainii-color-*` token을 참조한다.

```text
root
  main-color
    background: #151515
    signature
      red
        main: #e81639
        bright: #ff576a
        dark: #800d33
    grey
      lv1: #181818
      lv2: #3f3f3f
      lv3: #aaaaaa
      lv4: #f1f1f1
    semantic
      warn: #e55309
    alpha
      border-subtle: rgb(255 255 255 / 18%)
      shadow-soft: rgb(0 0 0 / 25%)
      shadow-strong: rgb(0 0 0 / 35%)
```

## Token mapping

| Role | CSS token | Value |
| --- | --- | --- |
| App background | `--plainii-color-background` | `#151515` |
| Signature red | `--plainii-color-signature-main` | `#e81639` |
| Signature highlight | `--plainii-color-signature-bright` | `#ff576a` |
| Signature dark | `--plainii-color-signature-dark` | `#800d33` |
| Grey 1 — dark surface | `--plainii-color-grey-1` | `#181818` |
| Grey 2 — elevated / border | `--plainii-color-grey-2` | `#3f3f3f` |
| Grey 3 — muted content | `--plainii-color-grey-3` | `#aaaaaa` |
| Grey 4 — primary content | `--plainii-color-grey-4` | `#f1f1f1` |
| Warning | `--plainii-color-semantic-warn` | `#e55309` |
| Subtle border | `--plainii-color-border-subtle` | `rgb(255 255 255 / 18%)` |
| Soft shadow | `--plainii-color-shadow-soft` | `rgb(0 0 0 / 25%)` |
| Strong shadow | `--plainii-color-shadow-strong` | `rgb(0 0 0 / 35%)` |


