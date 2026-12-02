# Pacote de arte do mundo (Necrotic Crusade) — v2, 01/12/2026

Arte original em pixel art 16 px, desenhada por código para este projeto (nada copiado do Outremer ou do After Light).
Luz sempre de cima à esquerda. Paleta fria de peste, um pouco mais viva que a v1. Tudo em `assets/sprites/terreno/` (308 PNGs).

## Instalar
Copie o conteúdo do zip por cima do jogo (v3):
- `assets/sprites/terreno/`: PNGs novos
- `assets/manifesto.json`
- `src/render/chaoRico.js`: novo
- `src/render/aguaViva.js`: novo
- `src/render/renderizador.js`: 4 linhas marcadas `[arte-terreno]`
- `src/mundo/tiles.js`: 1 linha marcada `[arte-terreno]`

## Chaves do manifesto trocadas (só `src`, nenhuma renomeada)
- **Chãos:** grama, grama_escura, terra, estrada, campo_arado, trigo, agua, agua_funda, areia, lama, piso_madeira, ponte, piso_pedra, calcamento, neve, gelo, rocha_chao, montanha, montanha_neve, duna, mar, praia, chao_desfiladeiro, mesa.
- **Construção:** parede_madeira (+ `sequencia`, `orientar`), parede_pedra, muralha, porta_fechada, porta_aberta, cerca, tapete.
- **Telhados:** telhado_palha, telhado_telha, telhado_ardosia, telhado_igreja, telhado_adobe.
- **Natureza:** arvore (6 variações: carvalho, faia, outono e bétula), pinheiro, pinheiro_neve, arvore_morta (uma tem corda de enforcado), oliveira, palmeira, cacto, arbusto, arbusto_frutos, rocha, toco, tronco.
- **Aldeia e casa:** lenha, feno, entulho, fogueira, saco_dormir, poco, cama, cadeira, lareira, armario, bau, barril, caixote, prateleira, estante.
- **Ofícios e mercado:** bigorna, suporte_armas, bandeira, barraca.
- **Igreja:** altar, banco, vela, pilar, estatua, fonte, tumulo.
- **Ajustes:** arvore_morta, oliveira, palmeira e pinheiro_neve perderam a `ancora` (agora é o centro da base). tumulo ganhou `ancora` [6,16].

## Chaves novas
- `mesa_movel`: a mesa (móvel). Veja a mudança 4 em "Código".
- `chao_rico`: ajustes do chão. Inclui o tom por região, os chãos sem tom e a água turva do pântano (`pantano`).
- `borda_*` e `canto_*`: franjas entre chãos. `porLado: 3` quer dizer 3 imagens por lado, na ordem N, L, S, O, já com a sombra do lado certo e sem girar.
- `enfeites_*`: decalques. Agora incluem juncos na lama e samambaia na grama escura.
- `agua_viva`, `agua_espuma`, `pantano_bolha` e `agua_viva_cfg`: água animada.

## Código (para o Claude revisar ou reescrever)
1. **`src/render/chaoRico.js` (novo):** `enfeitarChunk()` desenha franjas, enfeites, tom por região e água do pântano. Roda dentro do cache do chunk. `opcoesParede()` faz as paredes com `sequencia` (a variação segue a posição: tx nas horizontais, ty nas verticais) e com `orientar` (giram 90° nas verticais). `ehPantano()` lê o tipo do bioma.
2. **`src/render/aguaViva.js` (novo):** `desenharAguaViva()` roda a cada quadro, só nos tiles visíveis. Desenha brilhos que nascem e somem, espuma da margem que respira e bolhas no pântano. Medido: cerca de 16,5 ms por quadro (60 fps) em 1080p, igual à v3.
3. **`src/render/renderizador.js`:**
   - 2 imports;
   - a chamada de `enfeitarChunk` em `chunkDesenhado()`;
   - a chamada de `desenharAguaViva` logo depois do chão;
   - as paredes passam a usar `opcoesParede()` quando o manifesto pede.
4. **`src/mundo/tiles.js`:** `OBJ.MESA` agora usa a chave `mesa_movel`. Isso corrige um erro: a chave `mesa` era ao mesmo tempo a mesa e o chão do bioma MESA, e as mesas apareciam como um quadrado de rocha vermelha.

Sem os módulos, os PNGs continuam funcionando, só sem franjas, enfeites e água animada.
