# NeuroMemória 60+

PWA responsivo de jogo da memória baseado em neuroanatomia, pensado para o público 60+.

## Adicionar as imagens

Coloque os arquivos `1.png` até `20.png` dentro de `public/images/`. Os pares já estão configurados assim:

- `1.png` + `2.png`
- `3.png` + `4.png`
- …
- `19.png` + `20.png`

Para a tradução em Libras, adicione o vídeo `public/libras/instrucoes.mp4`. Use tradução feita ou revisada por uma pessoa intérprete de Libras.

## Rodar no computador

Para testar sem instalar nada, abra `ABRIR-JOGO.html` com dois cliques. As imagens continuam em `public/images/`.

Para desenvolver com atualização automática:

```bash
npm install
npm run dev
```

## Publicar no GitHub Pages

Ative **Settings → Pages → GitHub Actions**. O workflow incluído publica o site automaticamente a cada envio para a branch `main`.

## Recursos

- instalável em Android e iPhone;
- funcionamento offline após a primeira visita;
- 6, 12 ou 20 cartas;
- leitura de instruções e feedback em português;
- fonte ampliada, alto contraste, teclado e leitores de tela;
- animação 3D leve com respeito a `prefers-reduced-motion`;
- progresso, pontuação e celebrações sem penalidades.
