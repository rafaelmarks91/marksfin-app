# MarksFin — sistema visual para implementação

## Arquivos oficiais

- `logo-marksfin.svg`: apresentação sobre fundo branco.
- `logo-marksfin-transparente.svg`: cabeçalhos e documentos claros.
- `logo-marksfin-negativo.svg`: fundos escuros.
- `icone-marksfin.svg`: fonte vetorial do ícone.
- `assets/png/`: exportações prontas para PWA, favicon e divulgação.

## Tokens de cor

```css
:root {
  --brand-primary: #00a99d;
  --brand-primary-hover: #008f85;
  --brand-deep: #0b4945;
  --brand-indigo: #5b5fef;
  --brand-mint: #59e5d7;
  --brand-mango: #ffb020;

  --status-positive: #23855b;
  --status-negative: #ff5c5c;
  --status-warning: #b86f00;

  --text-primary: #202b2a;
  --text-secondary: #667371;
  --surface-page: #f4f7f6;
  --surface-card: #ffffff;
  --border-default: #dce5e3;
  --focus-ring: #5b5fef;
}
```

O verde vivo é usado em ações e marca, não em grandes áreas de texto. Valores positivos usam `--status-positive`; despesas e erros usam `--status-negative`. Sempre combinar cor com texto ou ícone.

## Tipografia

```css
body {
  font-family: Inter, ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--text-primary);
}

.money {
  font-variant-numeric: tabular-nums;
}
```

Escala: 12, 14, 16, 20, 24, 32 e 40 px. Texto padrão em 16 px; legendas nunca abaixo de 12 px.

## Espaçamento, raio e elevação

```css
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --radius-control: 10px;
  --radius-card: 14px;
  --radius-modal: 20px;
  --shadow-floating: 0 16px 40px rgb(11 73 69 / 14%);
}
```

## Componentes mínimos

- `Button`: primary, secondary, ghost e danger.
- `TextField`, `PasswordField`, `Select`, `DateField`, `MoneyField`.
- `Card`, `StatCard` e `EmptyState`.
- `DataTable` no desktop e lista de cartões no celular.
- `Dialog`, `Drawer`, `Toast` e confirmação destrutiva.
- `Badge` para papel e situação de convite.
- `AccountSelector`, `CategorySelector` e `TransactionForm`.
- `PeriodSelector` e filtros persistentes na URL.
- `ChartCard` com alternativa textual acessível.

## Layout responsivo

- Até 767 px: barra inferior com quatro destinos.
- A partir de 768 px: menu lateral recolhível.
- Conteúdo com largura máxima de 1440 px.
- Formulários principais com largura confortável de 640 px.
- Área de toque mínima de 44 × 44 px.

## Navegação

```text
Visão geral
Lançamentos
Contas
Mais
  ├── Categorias
  ├── Compartilhamento
  ├── Exportação
  └── Perfil e segurança
```

O nome do espaço ativo e o papel do usuário devem ficar sempre acessíveis. Um visualizador vê uma faixa discreta: “Você está visualizando as finanças de …”.

## Acessibilidade

- Contraste WCAG AA.
- Foco visível com anel índigo.
- Navegação completa por teclado.
- Erros associados ao campo e anunciados por leitor de tela.
- Gráficos acompanhados de resumo textual ou tabela.
- Respeitar `prefers-reduced-motion`.
- Não esconder valores ou ações importantes apenas em hover.

