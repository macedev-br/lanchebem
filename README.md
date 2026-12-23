# Lanche Bem

Site do cardápio da Lanchonete e Pizzaria Lanche Bem, em Parelhas/RN. Foi feito para abrir no celular pelo QR Code da mesa.

HTML, CSS e JavaScript puros, publicados pelo GitHub Pages. Não tem servidor: a mesa, os nomes e os ajustes ficam guardados só no aparelho de quem abriu, e a mesa some depois de 12 horas.

## Onde mexer

| O que mudar | Onde |
|---|---|
| Preço, item, ingrediente | `index.html`. A soma e a divisão leem o preço dali. Repita a mudança em `llms.txt`. |
| Horário | `index.html` (procure por "17h" e por "openingHours") e `llms.txt` |
| Taxa de entrega | `index.html` (`id="taxa-entrega"`) e `llms.txt` |
| Cores | começo do `style.css` |
| Regras do joguinho | `jogo.js` |

Depois de mudar `style.css`, `main.js` ou `jogo.js`, aumente o número do `?v=` no `index.html` (o do `jogo.js` fica no `main.js`). Sem isso, o celular de quem já abriu continua com o arquivo antigo.

## Foto nova da pizza

Troque `assets/img/pizza-caixa.webp` por uma foto tirada de cima, recortada em volta da pizza, com fundo transparente e quadrada (760 x 760). Se a pizza vier inteira, tire uma fatia na direita: é o lugar do mascote.

## Preços em aberto

Fatia de pizza e cervejas aparecem como "Consultar".

Site por [Macedev](https://macedev-br.github.io/).
