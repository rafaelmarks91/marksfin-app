# Identidade visual — MarksFin

## Conceito

**MarksFin** é uma aplicação pessoal da família Marques para organizar a vida financeira e compartilhar a visualização com pessoas de confiança. O nome combina a sonoridade de “Marques/Marks” com a abreviação de finanças.

A identidade deve comunicar três ideias:

1. **Clareza:** números compreensíveis, sem excesso de informação.
2. **Controle:** o proprietário continua no comando dos dados e acessos.
3. **Proximidade:** finanças pessoais compartilhadas com pessoas próximas, sem aparência de sistema bancário impessoal.

### Frase de apoio

> Suas finanças, perto de quem importa.

Alternativa mais funcional:

> Controle simples. Acesso com confiança.

## Logotipo

Foi aprovada a direção **C — Movimento**. O símbolo é um gráfico ascendente construído com barras e uma linha, comunicando acompanhamento, clareza e evolução financeira. A composição também sugere a letra **M** de MarksFin.

Durante a exploração foram criadas três direções:

- **A — Conexão:** a letra M nasce de três pontos conectados. Representa proprietário, convidados e dados compartilhados com confiança.
- **B — Monograma:** M e F combinados em uma forma geométrica. É a opção mais tecnológica e funciona especialmente bem como ícone pequeno.
- **C — Movimento (aprovada):** um M ascendente formado por barras e uma linha. Comunica evolução, leitura de gráficos e progresso financeiro.

### Versões

- **Principal:** símbolo verde vivo, nome em tom grafite e destaque em índigo.
- **Monocromática:** toda branca sobre fundos escuros ou toda grafite sobre fundos claros.
- **Ícone:** apenas o símbolo, indicado para favicon, atalho da PWA e avatar.

### Área de proteção

Mantenha ao redor da marca um espaço mínimo equivalente ao diâmetro do círculo central do símbolo. Não comprima, incline, aplique sombra ou altere as proporções.

## Cores

| Papel | Nome | Hex | Uso |
|---|---|---:|---|
| Primária | Verde Marks | `#00A99D` | Ações principais, navegação e marca |
| Primária escura | Verde Profundo | `#0B4945` | Cabeçalhos e fundos de destaque |
| Destaque de marca | Índigo Vivo | `#5B5FEF` | Marca, seleção e visualizações |
| Destaque funcional | Manga | `#FFB020` | Alertas leves, metas e pontos de atenção |
| Positiva | Verde Saldo | `#23855B` | Receitas, saldos positivos e sucesso |
| Negativa | Coral Vivo | `#FF5C5C` | Despesas, erros e alertas críticos |
| Texto | Grafite | `#202B2A` | Títulos e texto principal |
| Texto secundário | Cinza Ardósia | `#667371` | Legendas e informações auxiliares |
| Fundo | Névoa | `#F4F7F6` | Fundo geral da aplicação |
| Superfície | Branco | `#FFFFFF` | Cartões, formulários e modais |
| Borda | Cinza Claro | `#DCE5E3` | Divisores e contornos |

A paleta é **híbrida**: fundos e textos continuam sóbrios, enquanto ações, gráficos e marca ganham cores mais vivas. Manga não representa despesas; é reservado a atenção e progresso. Receitas usam verde e despesas usam coral, sempre acompanhados de texto ou ícone para não depender apenas da cor.

## Tipografia

### Interface e marca: Inter

Inter é legível em telas pequenas e possui números claros. É a fonte preferencial para toda a aplicação.

Fallback: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.

### Hierarquia sugerida

| Elemento | Tamanho | Peso |
|---|---:|---:|
| Título de página | 28 px | 700 |
| Título de seção | 20 px | 650 |
| Título de cartão | 14 px | 600 |
| Valor principal | 30–36 px | 700 |
| Texto padrão | 16 px | 400 |
| Legenda | 13–14 px | 400 |

Valores monetários devem usar números tabulares quando disponíveis: `font-variant-numeric: tabular-nums`.

## Linguagem da interface

- Direta, tranquila e sem termos bancários desnecessários.
- Prefira “Adicionar despesa” a “Efetuar lançamento de débito”.
- Mostre datas e valores no padrão brasileiro: `21/09/2026` e `R$ 1.234,56`.
- Confirmações destrutivas devem explicar exatamente o impacto.
- O usuário convidado deve ver claramente que está no espaço financeiro de outra pessoa.

Exemplos:

- “Convite enviado. Ele expira em 7 dias.”
- “Você está visualizando as finanças de Marina.”
- “Seu acesso é somente para visualização.”
- “Esta despesa faz parte de uma recorrência mensal.”

## Componentes visuais

- Cartões com fundo branco, borda de 1 px e raio de 14 px.
- Botões principais preenchidos em Verde Marks; botões secundários com fundo transparente.
- Ícones lineares com cantos arredondados.
- Gráficos com poucos dados por vez e legenda visível.
- Sombras discretas somente para elementos elevados, como menus e modais.
- Espaçamento baseado em múltiplos de 4 px, com 16 ou 24 px entre blocos principais.

## Acessibilidade

- Contraste mínimo WCAG AA.
- Foco de teclado sempre visível.
- Estados positivos e negativos não dependem apenas de cor.
- Áreas de toque com pelo menos 44 × 44 px.
- Animações sutis e respeitando `prefers-reduced-motion`.
