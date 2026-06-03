# Sistema PDV para Adega

Documentação completa e atualizada do projeto **Sistema PDV para Adega**.

Este projeto é um a aplicação web em Flask para operação de ponto de venda, controle de estoque, caixa, clientes, vendedores, financeiro e relatórios de uma adega ou pequeno comércio.

## Sumário

- [Visão Geral](#visão-geral)
- [Principais Funcionalidades](#principais-funcionalidades)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Como Executar](#como-executar)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Arquitetura](#arquitetura)
- [Banco de Dados](#banco-de-dados)
- [Módulos do Sistema](#módulos-do-sistema)
- [Fluxos de Uso](#fluxos-de-uso)
- [Regras de Negócio](#regras-de-negócio)
- [Rotas e APIs](#rotas-e-apis)
- [Frontend](#frontend)
- [Manutenção](#manutenção)
- [Problemas Comuns](#problemas-comuns)
- [Melhorias Futuras](#melhorias-futuras)

## Visão Geral

O Sistema PDV para Adega centraliza as rotinas principais de uma operação comercial:

- Cadastro de produtos, categorias, clientes, vendedores e fornecedores.
- Registro de vendas com baixa automática de estoque.
- Controle de caixa aberto/fechado.
- Venda com pagamento simples ou múltiplas formas de pagamento.
- Controle de vendas fiado por contas a receber.
- Controle de contas a pagar.
- Controle de lotes e validade.
- Promoções por produto.
- Relatórios comerciais e financeiros.
- Ranking mensal de vendedores.
- Consulta de clientes aniversariantes do mês.

A aplicação roda localmente, usa SQLite como banco de dados e renderiza telas HTML com Jinja2. O JavaScript do frontend consome endpoints Flask por `fetch`.

## Principais Funcionalidades

### Cadastros

- Categorias com cadastro, edição, listagem e exclusão protegida.
- Produtos com cadastro, edição, listagem, exclusão e controle de quantidade.
- Clientes com cadastro, edição, ativação, inativação, exclusão protegida e fidelidade.
- Vendedores com cadastro, edição, ativação, inativação e exclusão protegida.
- Fornecedores com cadastro, edição, listagem e exclusão.

### Vendas

- Registro de venda somente com caixa aberto.
- Seleção de vendedor ativo.
- Cliente opcional, obrigatório em vendas fiado.
- Busca de produtos por nome.
- Suporte a mais de um produto por venda.
- Suporte a múltiplas formas de pagamento.
- Baixa automática do estoque.
- Cálculo automático de total, lucro e troco.
- Associação da venda ao caixa aberto.

### Financeiro

- Contas a receber geradas automaticamente em vendas fiado.
- Marcação de contas a receber como pagas ou canceladas.
- Resumo de valores pendentes e vencidos.
- Contas a pagar com cadastro, edição, listagem e exclusão.

### Estoque

- Estoque por produto.
- Relatório de estoque baixo por limite configurável.
- Total de unidades em estoque.
- Valor total de estoque por custo e por venda.
- Controle de lotes e validade.

### Relatórios

- Relatório geral de vendas.
- Vendas do dia.
- Relatório por período.
- Exportação CSV do relatório por período.
- Relatório por vendedor.
- Relatório por produto.
- Relatório por cliente.
- Ranking mensal de vendedores.
- Aniversariantes do mês.

## Tecnologias Utilizadas

### Backend

- Python
- Flask
- Flask-SQLAlchemy
- Flask-CORS
- SQLite
- Jinja2

### Frontend

- HTML
- CSS
- JavaScript puro
- Font Awesome para ícones

### Dependências

As dependências estão em `requirements.txt`:

```txt
Flask
Flask-SQLAlchemy
Flask-Cors
```

## Como Executar

### 1. Entrar na pasta do projeto

```bash
cd /home/rafael/Documents/SISTEMAPDV-main
```

No Windows, ajuste o caminho conforme a pasta onde o projeto estiver salvo.

### 2. Criar ambiente virtual

```bash
python3 -m venv .venv
```

Ou, em alguns ambientes:

```bash
python -m venv .venv
```

### 3. Ativar ambiente virtual

Linux/macOS:

```bash
source .venv/bin/activate
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### 4. Instalar dependências

```bash
pip install -r requirements.txt
```

### 5. Executar a aplicação

```bash
python3 app.py
```

Ou:

```bash
python app.py
```

### 6. Acessar no navegador

```text
http://127.0.0.1:5000
```

## Estrutura do Projeto

```text
SISTEMAPDV-main/
  app.py
  requirements.txt
  README.md
  instance/
    database.db
  models/
    __init__.py
    models_adega.py
    fornecedor.py
    lote.py
    conta_pagar.py
    promocao.py
  controllers/
    clientes_controller.py
    produtos_controller.py
    vendas_controller.py
    vendedores_controller.py
  routes/
    home.py
    categorias.py
    produtos.py
    clientes.py
    vendedores.py
    vendas.py
    caixa.py
    relatorios.py
    fornecedores.py
    lotes.py
    contas_pagar.py
    contas_receber_fiado.py
    promocoes.py
    aniversariantes.py
  templates/
    base.html
    navbar.html
    home.html
    index.html
    fornecedores.html
    lotes.html
    contas_pagar.html
    contas_receber.html
    promocoes.html
    aniversariantes.html
    vendedores_ranking.html
  static/
    style.css
    script.js
    tabs.js
```

## Arquitetura

O projeto usa uma arquitetura simples em camadas:

```text
Navegador
  -> Templates HTML/Jinja
  -> static/script.js
  -> Rotas Flask em routes/
  -> Controllers em controllers/
  -> Models SQLAlchemy em models/
  -> SQLite em instance/database.db
```

### app.py

Responsável por:

- Criar a aplicação Flask.
- Configurar SQLite.
- Inicializar o SQLAlchemy.
- Ativar CORS.
- Registrar blueprints.
- Criar tabelas automaticamente com `db.create_all()`.
- Aplicar ajustes simples de schema em bancos já existentes.

Blueprints registrados:

- `/produtos`
- `/vendas`
- `/vendedores`
- `/categorias`
- `/caixa`
- `/relatorios`
- `/clientes`
- `/fornecedores`
- `/lotes`
- `/contas_pagar`
- `/contas_receber`
- `/promocoes`
- `/aniversariantes`

### routes/

Contém os endpoints HTTP. As rotas recebem dados do frontend, chamam controllers quando existe lógica mais complexa e retornam JSON ou páginas HTML.

### controllers/

Contém regras de negócio mais importantes, principalmente:

- Cadastro e listagem de produtos.
- Cadastro, edição e remoção protegida de clientes.
- Cadastro, edição e remoção protegida de vendedores.
- Registro de vendas.
- Controle de caixa.
- Relatórios.
- Fidelidade.
- Fiado e contas a receber.

### models/

Contém os modelos SQLAlchemy, que representam as tabelas do banco SQLite.

### templates/

Contém as páginas renderizadas pelo Flask.

### static/

Contém CSS, JavaScript principal e controle de abas.

## Banco de Dados

O banco usado é SQLite.

Arquivo:

```text
instance/database.db
```

As tabelas são criadas automaticamente quando o sistema inicia:

```python
db.create_all()
```

Além disso, `ensure_database_schema()` em `app.py` aplica ajustes pequenos em bancos existentes:

- Adiciona `caixa_id` em `venda`, se não existir.
- Adiciona `total_vendido` em `caixa`, se não existir.
- Adiciona `ativo` em `cliente`, se não existir.

## Modelos de Dados

### Produto

Tabela: `produto`

Campos:

- `id`
- `categoria_id`
- `produto`
- `preco_custo`
- `preco_venda`
- `quantidade`

Relacionamentos:

- Pertence a uma categoria.
- Pode ter vendas.
- Pode ter lotes.
- Pode ter promoções.

### Categoria

Tabela: `categoria`

Campos:

- `id`
- `nome`

Relacionamentos:

- Possui produtos.

### Vendedor

Tabela: `vendedor`

Campos:

- `id`
- `nome`
- `email`
- `telefone`
- `ativo`

Relacionamentos:

- Possui vendas.

### Cliente

Tabela: `cliente`

Campos:

- `id`
- `nome`
- `cpf`
- `data_nascimento`
- `telefone`
- `email`
- `ativo`
- `fidelidade_credito`
- `fidelidade_ativo`

Relacionamentos:

- Pode ter vendas.
- Pode ter contas a receber.

### Venda

Tabela: `venda`

Campos:

- `id`
- `produto_id`
- `vendedor_id`
- `quantidade`
- `data`
- `total_venda`
- `lucro`
- `forma_pagamento`
- `cliente_id`
- `caixa_id`

Relacionamentos:

- Pertence a um produto.
- Pertence a um vendedor.
- Pode estar vinculada a um cliente.
- Pertence a um caixa.
- Pode gerar conta a receber.

### Caixa

Tabela: `caixa`

Campos:

- `id`
- `data_abertura`
- `data_fechamento`
- `data`
- `total_vendido`

Relacionamentos:

- Possui vendas.

### ContaReceber

Tabela: `conta_receber`

Campos:

- `id`
- `cliente_id`
- `venda_id`
- `valor`
- `data_vencimento`
- `status`
- `data_criacao`

Status esperados:

- `Pendente`
- `Paga`
- `Cancelada`

### Fornecedor

Tabela: `fornecedores`

Campos:

- `id`
- `nome`
- `cnpj`
- `telefone`
- `email`
- `endereco`

### Lote

Tabela gerenciada pelo modelo `Lote`

Campos:

- `id`
- `produto_id`
- `numero_lote`
- `validade`
- `quantidade`

### Promoção

Tabela: `promocao`

Campos:

- `id`
- `produto_id`
- `preco_promocional`
- `data_inicio`
- `data_fim`

### ContaPagar

Tabela: `conta_pagar`

Campos:

- `id`
- `descricao`
- `valor`
- `vencimento`
- `status`

## Módulos do Sistema

### Home

Arquivo:

- `routes/home.py`
- `templates/home.html`

Rota:

- `GET /`

Função:

- Exibe a página inicial com atalhos para as principais áreas.

### Painel Principal

Arquivo:

- `templates/index.html`
- `static/script.js`
- `static/tabs.js`

Rota:

- `GET /index`

Função:

- Agrupa várias abas operacionais:
  - Categorias
  - Produtos
  - Vendedores
  - Clientes
  - Vendas
  - Dashboard
  - Caixa
  - Relatórios

### Categorias

Arquivos:

- `routes/categorias.py`
- `templates/index.html`
- `static/script.js`

O que faz:

- Cadastra categorias.
- Lista categorias.
- Busca categorias por nome para autocomplete.
- Edita categoria.
- Exclui categoria se ela não possuir produtos vinculados.

Regras:

- Nome é obrigatório.
- Não permite categoria duplicada.
- Não exclui categoria que possui produtos.

### Produtos

Arquivos:

- `routes/produtos.py`
- `controllers/produtos_controller.py`
- `templates/index.html`
- `static/script.js`

O que faz:

- Cadastra produtos.
- Lista produtos.
- Edita produtos.
- Remove produtos.
- Calcula estoque total.
- Calcula valor total em estoque.
- Lista produtos com estoque abaixo de um limite.

Campos principais:

- Nome.
- Categoria.
- Preço de custo.
- Preço de venda.
- Quantidade.

### Clientes

Arquivos:

- `routes/clientes.py`
- `controllers/clientes_controller.py`
- `templates/index.html`
- `static/script.js`

O que faz:

- Cadastra clientes.
- Lista clientes.
- Edita clientes.
- Ativa e inativa clientes.
- Remove clientes sem histórico.
- Alimenta o seletor de cliente da venda.
- Alimenta relatório por cliente.
- Mantém dados de fidelidade.

Regras:

- Nome, CPF, data de nascimento e email são obrigatórios.
- CPF deve ser único.
- Email deve ser único.
- Cliente inativo não aparece para seleção na venda.
- Venda para cliente inativo é bloqueada no backend.
- Cliente com vendas ou contas a receber não pode ser removido; deve ser inativado.

### Vendedores

Arquivos:

- `routes/vendedores.py`
- `controllers/vendedores_controller.py`
- `templates/index.html`
- `templates/vendedores_ranking.html`
- `static/script.js`

O que faz:

- Cadastra vendedores.
- Lista vendedores.
- Edita vendedores.
- Ativa e inativa vendedores.
- Remove vendedores sem histórico.
- Gera ranking mensal.

Regras:

- Nome e email são obrigatórios.
- Email deve ser único.
- Vendedor inativo não aparece no seletor de venda.
- Venda para vendedor inativo é bloqueada no backend.
- Vendedor com vendas registradas não pode ser removido; deve ser inativado.

### Vendas

Arquivos:

- `routes/vendas.py`
- `controllers/vendas_controller.py`
- `templates/index.html`
- `static/script.js`

O que faz:

- Registra vendas.
- Permite múltiplos produtos.
- Permite múltiplas formas de pagamento.
- Calcula total.
- Calcula lucro.
- Calcula troco.
- Baixa estoque.
- Associa venda ao caixa aberto.
- Aplica desconto de fidelidade.
- Gera contas a receber quando há venda fiado.

Regras:

- Precisa existir caixa aberto.
- Precisa ter pelo menos um produto.
- Precisa selecionar vendedor ativo.
- Produto precisa existir.
- Estoque precisa ser suficiente.
- Quantidade precisa ser maior que zero.
- Fiado exige cliente válido e ativo.
- Pagamentos informados não podem ser menores que o total da venda.

### Caixa

Arquivos:

- `routes/caixa.py`
- `controllers/vendas_controller.py`
- `templates/index.html`
- `static/script.js`

O que faz:

- Abre caixa.
- Fecha caixa.
- Mostra status do caixa.
- Mostra histórico de caixas.
- Lista vendas de um caixa.

Regras:

- Só pode haver um caixa aberto por vez.
- Venda só pode ser registrada com caixa aberto.
- Ao fechar, o total vendido é recalculado pelas vendas vinculadas ao caixa.

### Contas a Receber

Arquivos:

- `routes/contas_receber_fiado.py`
- `templates/contas_receber.html`

O que faz:

- Lista contas pendentes.
- Filtra contas por status na API.
- Marca conta como paga.
- Cancela conta.
- Calcula resumo de pendentes e vencidas.

Quando é criada:

- Automaticamente quando uma venda tem pagamento fiado.

Vencimento:

- 30 dias após a venda.

### Contas a Pagar

Arquivos:

- `routes/contas_pagar.py`
- `models/conta_pagar.py`
- `templates/contas_pagar.html`

O que faz:

- Cadastra conta.
- Lista contas.
- Edita conta.
- Remove conta.

Campos:

- Descrição.
- Valor.
- Vencimento.
- Status.

### Fornecedores

Arquivos:

- `routes/fornecedores.py`
- `models/fornecedor.py`
- `templates/fornecedores.html`

O que faz:

- Cadastra fornecedores.
- Lista fornecedores.
- Edita fornecedores.
- Remove fornecedores.

Campos:

- Nome.
- CNPJ.
- Telefone.
- Email.
- Endereço.

### Lotes

Arquivos:

- `routes/lotes.py`
- `models/lote.py`
- `templates/lotes.html`

O que faz:

- Cadastra lote por produto.
- Lista lotes.
- Edita lote.
- Remove lote.

Campos:

- Produto.
- Número do lote.
- Validade.
- Quantidade.

### Promoções

Arquivos:

- `routes/promocoes.py`
- `models/promocao.py`
- `templates/promocoes.html`

O que faz:

- Cadastra promoção para produto.
- Lista promoções.
- Edita promoção.
- Remove promoção.

Campos:

- Produto.
- Preço promocional.
- Data inicial.
- Data final.

Observação:

- O módulo cadastra e exibe promoções. A venda atual usa o preço de venda do produto; aplicação automática do preço promocional pode ser implementada como melhoria.

### Aniversariantes

Arquivos:

- `routes/aniversariantes.py`
- `templates/aniversariantes.html`

O que faz:

- Lista clientes que fazem aniversário no mês atual.
- Retorna versão JSON da lista.
- Ordena pelo dia do aniversário e pelo nome.

Como funciona:

- Usa `strftime('%m', Cliente.data_nascimento)` para compatibilidade com SQLite.

### Dashboard e Relatórios

Arquivos:

- `routes/relatorios.py`
- `controllers/vendas_controller.py`
- `templates/index.html`
- `static/script.js`

O que faz:

- Relatório por período.
- Exportação CSV.
- Relatório por vendedor.
- Relatório por produto.
- Relatório por cliente.
- Vendas diárias.
- Estoque baixo.
- Valor de estoque.
- Ranking de vendedores.

## Fluxos de Uso

### Fluxo inicial recomendado

1. Abrir o sistema.
2. Cadastrar categorias.
3. Cadastrar produtos.
4. Cadastrar vendedores.
5. Cadastrar clientes, se necessário.
6. Abrir o caixa.
7. Registrar vendas.
8. Fechar o caixa ao final do expediente.
9. Consultar relatórios e contas.

### Fluxo de venda comum

1. Acessar `Vendas > Registrar Venda`.
2. Abrir o caixa, se ainda estiver fechado.
3. Escolher vendedor ativo.
4. Escolher cliente, se aplicável.
5. Adicionar produtos e quantidades.
6. Escolher forma de pagamento ou pagamentos múltiplos.
7. Conferir total e troco.
8. Finalizar venda.

Resultado:

- Estoque do produto é reduzido.
- Venda é registrada.
- Lucro é calculado.
- Caixa recebe o valor vendido.
- Fidelidade do cliente é atualizada, se cliente informado.
- Conta a receber é criada, se houver fiado.

### Fluxo de fiado

1. Selecionar cliente ativo.
2. Informar forma de pagamento `Fiado` ou valor fiado em pagamentos múltiplos.
3. Finalizar venda.

Resultado:

- Uma conta a receber pendente é criada.
- O vencimento é definido para 30 dias após a venda.

### Fluxo de fidelidade

1. Cliente compra e acumula crédito.
2. A cada R$ 100,00 acumulados, o sistema ativa desconto de 5%.
3. Na próxima compra com o cliente selecionado, o desconto é aplicado uma vez.
4. Após usar o desconto, `fidelidade_ativo` volta para falso.

## Regras de Negócio

### Caixa

- Não é permitido vender sem caixa aberto.
- Não é permitido abrir mais de um caixa simultaneamente.
- O fechamento recalcula o total do caixa pelas vendas vinculadas.

### Estoque

- Venda só ocorre se houver estoque suficiente.
- A quantidade vendida reduz o estoque do produto.
- Produto com estoque abaixo do limite aparece no relatório de estoque baixo.

### Clientes

- Cliente pode ser inativado sem apagar histórico.
- Cliente inativo não pode ser usado em venda.
- Cliente com vendas ou contas não pode ser excluído.

### Vendedores

- Vendedor pode ser inativado sem apagar histórico.
- Vendedor inativo não pode registrar venda.
- Vendedor com vendas não pode ser excluído.

### Categorias

- Categoria não pode ser duplicada.
- Categoria com produtos não pode ser excluída.

### Produtos

- Produto exige categoria.
- Produto exige preço de custo e preço de venda.
- Produto pode ser removido; ao remover, lotes e promoções associados também são removidos pela rota de produtos.

### Fiado

- Fiado exige cliente ativo.
- Conta a receber é criada com status `Pendente`.
- Conta pode ser marcada como `Paga` ou `Cancelada`.

## Rotas e APIs

### Páginas principais

| Método | Rota | Descrição |
|---|---|---|
| GET | `/` | Página inicial |
| GET | `/index` | Painel principal com abas |
| GET | `/fornecedores` | Página de fornecedores |
| GET | `/lotes` | Página de lotes |
| GET | `/contas_pagar/pagina` | Página de contas a pagar |
| GET | `/contas_receber/` | Página de contas a receber |
| GET | `/promocoes/pagina` | Página de promoções |
| GET | `/aniversariantes/clientes/aniversariantes` | Página de aniversariantes |
| GET | `/vendedores/ranking?format=html` | Ranking de vendedores em HTML |

### Categorias

| Método | Rota | Descrição |
|---|---|---|
| POST | `/categorias/cadastrar` | Cadastra categoria |
| GET | `/categorias/listar` | Lista categorias |
| GET | `/categorias/buscar?nome=...` | Busca categorias por nome |
| PUT | `/categorias/<categoria_id>` | Edita categoria |
| DELETE | `/categorias/<categoria_id>` | Exclui categoria |

Exemplo de cadastro:

```json
{
  "nome": "Vinhos"
}
```

### Produtos

| Método | Rota | Descrição |
|---|---|---|
| POST | `/produtos/cadastrar` | Cadastra produto |
| GET | `/produtos/listar` | Lista produtos |
| PUT | `/produtos/editar/<produto_id>` | Edita produto |
| DELETE | `/produtos/<produto_id>` | Remove produto |
| GET | `/produtos/estoque-baixo?limite=10` | Lista estoque baixo |
| GET | `/produtos/estoque-total?limite=10` | Retorna total de unidades e contagem abaixo do limite |
| GET | `/produtos/valor-estoque` | Retorna valor total de estoque |

Exemplo de cadastro:

```json
{
  "produto": "Vinho Tinto",
  "categoria_id": 1,
  "preco_custo": 25.0,
  "preco_venda": 45.0,
  "quantidade": 10
}
```

### Clientes

| Método | Rota | Descrição |
|---|---|---|
| POST | `/clientes/cadastrar` | Cadastra cliente |
| GET | `/clientes/listar` | Lista clientes |
| PUT | `/clientes/<cliente_id>` | Edita ou ativa/inativa cliente |
| DELETE | `/clientes/<cliente_id>` | Remove cliente sem histórico |

Exemplo de cadastro:

```json
{
  "nome": "Maria",
  "cpf": "12345678900",
  "data_nascimento": "1990-05-15",
  "telefone": "11999999999",
  "email": "maria@email.com"
}
```

Exemplo de inativação:

```json
{
  "ativo": false
}
```

### Vendedores

| Método | Rota | Descrição |
|---|---|---|
| POST | `/vendedores/cadastrar` | Cadastra vendedor |
| GET | `/vendedores/listar` | Lista vendedores |
| PUT | `/vendedores/<vendedor_id>` | Edita ou ativa/inativa vendedor |
| DELETE | `/vendedores/<vendedor_id>` | Remove vendedor sem histórico |
| GET | `/vendedores/ranking` | Ranking de vendedores em JSON |
| GET | `/vendedores/ranking?format=html` | Ranking de vendedores em HTML |

Exemplo de cadastro:

```json
{
  "nome": "João",
  "email": "joao@email.com",
  "telefone": "11988888888"
}
```

### Vendas

| Método | Rota | Descrição |
|---|---|---|
| POST | `/vendas/realizar` | Registra venda |
| GET | `/vendas/relatorio` | Relatório geral de vendas |
| GET | `/vendas/diarias` | Vendas do dia |

Exemplo de venda:

```json
{
  "vendedor_id": 1,
  "cliente_id": 2,
  "forma_pagamento": "Dinheiro",
  "produtos": [
    {
      "produto_nome": "Vinho Tinto",
      "quantidade": 2
    }
  ],
  "pagamentos": [
    {
      "metodo": "Dinheiro",
      "valor": 100.0
    }
  ],
  "troco": 10.0
}
```

### Caixa

| Método | Rota | Descrição |
|---|---|---|
| POST | `/caixa/abrir` | Abre caixa |
| POST | `/caixa/fechar` | Fecha caixa |
| GET | `/caixa/status` | Retorna status do caixa |
| GET | `/caixa/historico` | Lista histórico de caixas |
| GET | `/caixa/<caixa_id>/vendas` | Lista vendas de um caixa |

### Relatórios

| Método | Rota | Descrição |
|---|---|---|
| GET | `/relatorios/periodo?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` | Relatório por período |
| GET | `/relatorios/periodo/export?inicio=YYYY-MM-DD&fim=YYYY-MM-DD` | Exporta CSV |
| GET | `/relatorios/vendedor?vendedor_id=1` | Relatório por vendedor |
| GET | `/relatorios/produto` | Relatório por produto |
| GET | `/relatorios/cliente?cliente_id=1` | Relatório por cliente |

### Fornecedores

| Método | Rota | Descrição |
|---|---|---|
| GET | `/fornecedores/` | Lista fornecedores |
| POST | `/fornecedores/` | Cadastra fornecedor |
| PUT | `/fornecedores/<id>` | Edita fornecedor |
| DELETE | `/fornecedores/<id>` | Remove fornecedor |

### Lotes

| Método | Rota | Descrição |
|---|---|---|
| GET | `/lotes/` | Lista lotes em JSON |
| POST | `/lotes/` | Cadastra lote |
| PUT | `/lotes/<id>` | Edita lote |
| DELETE | `/lotes/<id>` | Remove lote |
| GET | `/lotes` | Página de lotes |

### Promoções

| Método | Rota | Descrição |
|---|---|---|
| GET | `/promocoes/` | Lista promoções |
| POST | `/promocoes/` | Cadastra promoção |
| PUT | `/promocoes/<id>` | Edita promoção |
| DELETE | `/promocoes/<id>` | Remove promoção |
| GET | `/promocoes/pagina` | Página de promoções |

### Contas a Pagar

| Método | Rota | Descrição |
|---|---|---|
| GET | `/contas_pagar/` | Lista contas |
| POST | `/contas_pagar/` | Cadastra conta |
| PUT | `/contas_pagar/<id>` | Edita conta |
| DELETE | `/contas_pagar/<id>` | Remove conta |
| GET | `/contas_pagar/pagina` | Página de contas a pagar |

### Contas a Receber

| Método | Rota | Descrição |
|---|---|---|
| GET | `/contas_receber/` | Página de contas pendentes |
| GET | `/contas_receber/api?status=Pendente` | Lista contas por status |
| POST | `/contas_receber/<id>/pagar` | Marca conta como paga |
| POST | `/contas_receber/<id>/cancelar` | Cancela conta |
| GET | `/contas_receber/resumo/api` | Resumo financeiro das contas |

### Aniversariantes

| Método | Rota | Descrição |
|---|---|---|
| GET | `/aniversariantes/clientes/aniversariantes` | Página de aniversariantes |
| GET | `/aniversariantes/clientes/aniversariantes/api` | Lista aniversariantes em JSON |

## Frontend

### Templates

- `base.html`: estrutura HTML base.
- `navbar.html`: menu principal.
- `home.html`: página inicial.
- `index.html`: painel principal com abas.
- `fornecedores.html`: fornecedores.
- `lotes.html`: lotes.
- `contas_pagar.html`: contas a pagar.
- `contas_receber.html`: contas a receber.
- `promocoes.html`: promoções.
- `aniversariantes.html`: aniversariantes do mês.
- `vendedores_ranking.html`: ranking de vendedores.

### JavaScript

Arquivo principal:

```text
static/script.js
```

Responsável por:

- Enviar formulários por `fetch`.
- Atualizar listas após cadastro, edição ou exclusão.
- Controlar formulários de edição.
- Preencher selects de produtos, vendedores e clientes.
- Calcular resumo de venda, pagamentos e troco.
- Exibir status de caixa.
- Carregar relatórios.
- Controlar fidelidade exibida na venda.

Arquivo de abas:

```text
static/tabs.js
```

Responsável por:

- Ativar abas internas pelo hash da URL.
- Exemplo: `/index#tab-clientes`.

### CSS

Arquivo:

```text
static/style.css
```

Responsável por:

- Layout das páginas.
- Cards.
- Botões.
- Listas.
- Dashboard.
- Formulários.
- Estados visuais de itens inativos.

## Manutenção

### Adicionar nova tabela

1. Criar modelo em `models/`.
2. Importar o modelo antes de `db.create_all()`.
3. Criar blueprint em `routes/`.
4. Registrar blueprint em `app.py`.
5. Criar template, se houver tela.
6. Adicionar chamadas no `static/script.js`, se necessário.

### Adicionar novo campo a tabela existente

Como o projeto não usa Flask-Migrate, campos novos em bancos já existentes precisam de ajuste manual ou alteração em `ensure_database_schema()`.

Exemplo já existente:

```python
if 'ativo' not in cliente_columns:
    conn.execute(text("ALTER TABLE cliente ADD COLUMN ativo BOOLEAN DEFAULT 1"))
```

### Atualizar documentação

Quando adicionar ou alterar funcionalidade:

- Atualize a seção do módulo.
- Atualize a tabela de rotas.
- Atualize regras de negócio, se houver.
- Atualize modelos de dados, se houver alteração no banco.

### Backup do banco

Antes de mudanças importantes:

```bash
cp instance/database.db instance/database_backup.db
```

No Windows:

```powershell
Copy-Item instance/database.db instance/database_backup.db
```

## Problemas Comuns

### O sistema não abre

Verifique:

- Ambiente virtual ativado.
- Dependências instaladas.
- Porta 5000 livre.
- Comando executado dentro da pasta correta.

### Erro de módulo não encontrado

Instale dependências:

```bash
pip install -r requirements.txt
```

### Banco não tem coluna nova

Execute a aplicação normalmente para rodar `ensure_database_schema()`.

Se ainda falhar:

- Confira `instance/database.db`.
- Faça backup antes de mexer manualmente.

### Venda não finaliza

Verifique:

- Caixa está aberto.
- Vendedor está ativo.
- Cliente está ativo, se selecionado.
- Produto existe.
- Estoque é suficiente.
- Pagamento cobre o total.
- Cliente foi informado em venda fiado.

### Categoria não exclui

Categorias com produtos vinculados não podem ser excluídas. Edite ou remova os produtos antes.

### Cliente ou vendedor não exclui

Clientes e vendedores com histórico de vendas/contas não são removidos. Use `Inativar`.

### Aniversariantes não aparecem

O sistema lista apenas aniversariantes do mês atual. Confira a data de nascimento cadastrada no cliente.

## Melhorias Futuras

Sugestões para evolução do projeto:

- Autenticação de usuários.
- Permissões por perfil.
- Flask-Migrate para migrações formais.
- Testes automatizados.
- Melhor validação de CPF/CNPJ.
- Máscaras de formulário.
- Aplicação automática de promoção ativa na venda.
- Relatórios financeiros mais detalhados.
- Impressão de recibo.
- Exportação de mais relatórios em CSV/PDF.
- Histórico de alterações.
- Auditoria de caixa.
- Busca e filtros avançados em listas.
- Paginação em listagens grandes.

## Estado Atual

Esta documentação descreve o estado atual do projeto considerando:

- Categorias com editar/excluir.
- Clientes com editar/remover/inativar.
- Vendedores com editar/remover/inativar.
- Aniversariantes corrigidos para consulta mensal em SQLite.
- Caixa obrigatório para venda.
- Fiado integrado a contas a receber.
- Fidelidade por crédito acumulado.

