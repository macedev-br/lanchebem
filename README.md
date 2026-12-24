# Lanche Bem

Site do cardápio da Lanchonete e Pizzaria Lanche Bem, em Parelhas/RN. Foi feito para abrir no celular pelo QR Code da mesa.

HTML, CSS e JavaScript puros, publicados pelo GitHub Pages. Não tem servidor: a mesa, os nomes, o endereço e os ajustes ficam guardados só no aparelho de quem abriu, e a mesa some depois de 12 horas. O pedido de entrega ou retirada abre o WhatsApp da loja com o texto pronto, e quem envia é a pessoa.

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

Site por [Macedev](https://macedev-br.github.io/).
