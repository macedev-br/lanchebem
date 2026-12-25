# Lanche Bem

<a href="https://macedev-br.github.io/lanchebem/"><img src=".github/readme/telas.webp" alt="Quatro telas do site no celular: abertura com a caixa de pizza, cardápio, pizza meio a meio e forma de pagamento com troco" width="100%"></a>

Site do cardápio da Lanchonete e Pizzaria Lanche Bem, no Centro de Parelhas (RN). Foi feito para abrir no celular pelo QR Code da mesa.

**[Abrir o site](https://macedev-br.github.io/lanchebem/)** · [Instagram da loja](https://www.instagram.com/lanchebem._/)

## O que dá para fazer

- **Montar o pedido:** sabor, tamanho e borda, com o total somando na hora. A pizza G pode ser meio a meio, e vale o preço do sabor mais caro.
- **Dividir a conta:** cada pessoa da mesa marca o que comeu.
- **Pedir para entregar ou retirar:** o texto sai pronto no WhatsApp da loja, com endereço, total, forma de pagamento e troco. Quem envia é a pessoa.
- **Ler com conforto:** letra maior, alto contraste, modo escuro, menos movimento e leitura em voz alta.
- **Passar o tempo:** um joguinho de empilhar pizza enquanto o pedido não chega.
- **Conhecer a casa:** as fotos antigas, do Bar do Dezinho até hoje.

## Como funciona

HTML, CSS e JavaScript puros, publicados pelo GitHub Pages. Não tem servidor: a mesa, os nomes, o endereço e os ajustes ficam guardados só no aparelho de quem abriu, e a mesa some depois de 12 horas.

## Onde mexer

| O que mudar | Onde |
|---|---|
| Preço, item, ingrediente | `index.html`. A soma e a divisão leem o preço dali. Repita a mudança em `llms.txt`. |
| Horário | `index.html` (procure por "17h30" e por "openingHours"), `main.js` (função `foraDaHora`) e `llms.txt` |
| Taxa de entrega | `index.html` (`id="taxa-entrega"`) e `llms.txt` |
| Bairros e ruas sugeridos na entrega | `enderecos.js` |
| Número do WhatsApp | `index.html`, `main.js` (procure por "wa.me") e `llms.txt` |
| Borda que já vem na pizza | é a primeira da lista de bordas no `index.html` |
| Cores | começo do `style.css` |
| Regras do joguinho | `jogo.js` |

Depois de mudar `style.css`, `main.js` ou `jogo.js`, aumente o número do `?v=` no `index.html` (o do `jogo.js` fica no `main.js`). Sem isso, o celular de quem já abriu continua com o arquivo antigo.

## Foto nova da pizza

Troque `assets/img/pizza-caixa.webp` por uma foto tirada de cima, recortada em volta da pizza, com fundo transparente e quadrada (760 x 760). Se a pizza vier inteira, tire uma fatia na direita: é o lugar do mascote.

## Fotos da história

Ficam em `assets/img/historia/`, na ordem da lista em `index.html` (procure por `id="historia"`). Para trocar ou acrescentar, repita um `<li>` com a foto, a largura, a altura, a descrição em `alt` e a legenda.

## Marcas de refrigerante

"Coca-Cola ou Guaraná" está na descrição de cada refrigerante no `index.html`. As opções da escolha saem dessa frase, então basta mudar o texto ali e no `llms.txt`.

## Preços em aberto

Fatia de pizza e cervejas aparecem como "Consultar".

## Direitos

O nome, a logo e o mascote são da Lanche Bem.

Site por [Macedev](https://macedev-br.github.io/).
