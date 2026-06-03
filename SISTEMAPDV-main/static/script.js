document.addEventListener('DOMContentLoaded', function () {
    let produtosVenda = [];

    function fecharSugestoesProduto() {
        document.querySelectorAll('.product-suggestions').forEach(list => {
            list.innerHTML = '';
            list.classList.remove('active');
        });
    }

    function configurarBuscaProduto(input) {
        if (!input || input.dataset.searchReady === 'true') return;
        input.dataset.searchReady = 'true';

        const productItem = input.closest('.product-item');
        if (!productItem) return;

        let suggestions = productItem.querySelector('.product-suggestions');
        if (!suggestions) {
            suggestions = document.createElement('div');
            suggestions.className = 'product-suggestions';
            input.insertAdjacentElement('afterend', suggestions);
        }

        input.removeAttribute('list');

        input.addEventListener('input', function () {
            const termo = input.value.trim().toLowerCase();
            suggestions.innerHTML = '';
            atualizarResumoVenda();

            if (!termo) {
                suggestions.classList.remove('active');
                return;
            }

            const encontrados = produtosVenda
                .filter(produto => produto.produto.toLowerCase().includes(termo))
                .slice(0, 8);

            if (!encontrados.length) {
                const empty = document.createElement('div');
                empty.className = 'product-suggestion empty';
                empty.textContent = 'Nenhum produto encontrado';
                suggestions.appendChild(empty);
                suggestions.classList.add('active');
                return;
            }

            encontrados.forEach(produto => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'product-suggestion';

                const name = document.createElement('span');
                name.textContent = produto.produto;

                const details = document.createElement('small');
                details.textContent = `Estoque: ${produto.quantidade} | R$${Number(produto.preco_venda).toFixed(2)}`;

                button.append(name, details);
                button.addEventListener('click', function () {
                    input.value = produto.produto;
                    fecharSugestoesProduto();
                    atualizarResumoVenda();
                    const quantityInput = productItem.querySelector('.product-quantity');
                    if (quantityInput) quantityInput.focus();
                });
                suggestions.appendChild(button);
            });

            suggestions.classList.add('active');
        });

        input.addEventListener('focus', function () {
            if (input.value.trim()) {
                input.dispatchEvent(new Event('input'));
            }
        });
    }

    function produtoVendaPorNome(nome) {
        const termo = nome.trim().toLowerCase();
        return produtosVenda.find(produto => produto.produto.toLowerCase() === termo);
    }

    function valorInput(input) {
        return Number.parseFloat(String(input.value || '0').replace(',', '.')) || 0;
    }

    function calcularTotalVenda() {
        let total = 0;
        document.querySelectorAll('#products-container .product-item').forEach(item => {
            const productNameInput = item.querySelector('.product-name');
            const quantityInput = item.querySelector('.product-quantity');
            if (!productNameInput || !quantityInput) return;

            const produto = produtoVendaPorNome(productNameInput.value);
            const quantidade = parseInt(quantityInput.value, 10) || 0;
            if (produto && quantidade > 0) {
                total += Number(produto.preco_venda || 0) * quantidade;
            }
        });
        return total;
    }

    function coletarPagamentos() {
        return Array.from(document.querySelectorAll('.payment-value'))
            .map(input => ({
                metodo: input.dataset.paymentMethod,
                valor: valorInput(input)
            }))
            .filter(pagamento => pagamento.valor > 0);
    }

    function temPagamentoFiado() {
        return coletarPagamentos().some(pagamento => pagamento.metodo === 'Fiado');
    }

    function atualizarObrigatoriedadeClienteFiado() {
        const clientSelect = document.getElementById('sales-client-id');
        if (!clientSelect) return;

        if (temPagamentoFiado()) {
            clientSelect.required = true;
            clientSelect.options[0].textContent = 'Cliente cadastrado obrigatório no fiado';
        } else {
            clientSelect.required = false;
            clientSelect.options[0].textContent = 'Cliente opcional';
        }
    }

    function atualizarResumoVenda() {
        const total = calcularTotalVenda();
        const pagamentos = coletarPagamentos();
        const totalPago = pagamentos.reduce((soma, pagamento) => soma + pagamento.valor, 0);
        const dinheiro = pagamentos
            .filter(pagamento => pagamento.metodo === 'Dinheiro')
            .reduce((soma, pagamento) => soma + pagamento.valor, 0);
        const totalSemDinheiro = totalPago - dinheiro;
        const devidoEmDinheiro = Math.max(total - totalSemDinheiro, 0);
        const falta = Math.max(total - totalPago, 0);
        const troco = Math.max(dinheiro - devidoEmDinheiro, 0);

        const saleTotal = document.getElementById('sale-total');
        const paymentTotal = document.getElementById('payment-total');
        const paymentMissing = document.getElementById('payment-missing');
        const paymentChange = document.getElementById('payment-change');

        if (saleTotal) saleTotal.textContent = total.toFixed(2);
        if (paymentTotal) paymentTotal.textContent = totalPago.toFixed(2);
        if (paymentMissing) paymentMissing.textContent = falta.toFixed(2);
        if (paymentChange) paymentChange.textContent = troco.toFixed(2);
        atualizarObrigatoriedadeClienteFiado();

        return { total, totalPago, falta, troco };
    }

    function configurarItemVenda(productItem) {
        if (!productItem) return;

        configurarBuscaProduto(productItem.querySelector('.product-name'));
        const quantityInput = productItem.querySelector('.product-quantity');
        if (quantityInput && quantityInput.dataset.summaryReady !== 'true') {
            quantityInput.dataset.summaryReady = 'true';
            quantityInput.addEventListener('input', atualizarResumoVenda);
            quantityInput.addEventListener('change', atualizarResumoVenda);
        }
    }

    function preencherProdutosVenda() {
        fetch('/produtos/listar')
            .then(response => response.json())
            .then(produtos => {
                produtosVenda = produtos;
                let datalist = document.getElementById('datalist-produtos');
                if (!datalist) {
                    datalist = document.createElement('datalist');
                    datalist.id = 'datalist-produtos';
                    document.body.appendChild(datalist);
                }

                datalist.innerHTML = '';
                produtos.forEach(produto => {
                    const option = document.createElement('option');
                    option.value = produto.produto;
                    option.label = `Estoque: ${produto.quantidade} | R$${Number(produto.preco_venda).toFixed(2)}`;
                    datalist.appendChild(option);
                });

                document.querySelectorAll('.product-name').forEach(input => {
                    configurarBuscaProduto(input);
                });
                atualizarResumoVenda();
            })
            .catch(error => console.error('Erro ao listar produtos para venda:', error));
    }

    function preencherVendedoresVenda() {
        const select = document.getElementById('sales-vendor-id');
        if (!select) return;

        fetch('/vendedores/listar')
            .then(response => response.json())
            .then(vendedores => {
                select.innerHTML = '<option value="">Selecione o vendedor</option>';
                vendedores
                    .filter(vendedor => vendedor.ativo)
                    .forEach(vendedor => {
                        const option = document.createElement('option');
                        option.value = vendedor.id;
                        option.textContent = vendedor.nome;
                        select.appendChild(option);
                    });
            })
            .catch(error => console.error('Erro ao listar vendedores para venda:', error));
    }

    // Adicionar mais campos de produto na seção de vendas
    const addProductButton = document.getElementById('add-product');
    if (addProductButton) {
        addProductButton.addEventListener('click', function () {
        const productsContainer = document.getElementById('products-container');
        if (!productsContainer) return;

        const productItem = document.createElement('div');
        productItem.classList.add('product-item');
        productItem.innerHTML = `
            <input type="text" class="product-name" placeholder="Buscar produto pelo nome" autocomplete="off" required>
            <div class="product-suggestions"></div>
            <input type="number" class="product-quantity" placeholder="Quantidade" min="1" required>
            <button type="button" class="remove-product">Remover Produto</button>
        `;
        productsContainer.appendChild(productItem);
        configurarItemVenda(productItem);

        productItem.querySelector('.remove-product').addEventListener('click', function () {
            productItem.remove();
            atualizarResumoVenda();
        });
        });
    }
    preencherProdutosVenda();
    preencherVendedoresVenda();
    document.querySelectorAll('#products-container .product-item').forEach(configurarItemVenda);
    document.querySelectorAll('.payment-value').forEach(input => {
        input.addEventListener('input', atualizarResumoVenda);
        input.addEventListener('change', atualizarResumoVenda);
    });

    // Preencher o select de clientes no formulário de venda
    function preencherClientesVenda() {
        const select = document.getElementById('sales-client-id');
        if (!select) return;

        fetch('/clientes/listar')
            .then(response => response.json())
            .then(clientes => {
                select.innerHTML = '<option value="">Selecione o Cliente (opcional)</option>';
                clientes
                    .filter(cliente => cliente.ativo)
                    .forEach(cliente => {
                        const option = document.createElement('option');
                        option.value = cliente.id;
                        option.textContent = `${cliente.nome} (${cliente.cpf})`;
                        select.appendChild(option);
                    });
            });
    }
    preencherClientesVenda();

    const salesForm = document.getElementById('sales-form');
    if (salesForm) {
        salesForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const products = [];
        document.querySelectorAll('.product-item').forEach(item => {
            const productName = item.querySelector('.product-name').value.trim();
            const quantity = parseInt(item.querySelector('.product-quantity').value, 10);
            if (productName && quantity > 0) {
                products.push({ produto_nome: productName, quantidade: quantity });
            }
        });

        const resumoVenda = atualizarResumoVenda();
        const pagamentos = coletarPagamentos();
        const vendorId = document.getElementById('sales-vendor-id').value;
        const clientSelect = document.getElementById('sales-client-id');
        const clientId = clientSelect ? clientSelect.value : '';

        if (!products.length) {
            alert('Adicione pelo menos um produto com quantidade válida.');
            return;
        }

        if (!vendorId) {
            alert('Selecione um vendedor.');
            return;
        }

        if (resumoVenda.total <= 0) {
            alert('Selecione produtos cadastrados e quantidades válidas para calcular o total.');
            return;
        }

        if (!pagamentos.length) {
            alert('Informe pelo menos uma forma de pagamento.');
            return;
        }

        if (resumoVenda.falta > 0.009) {
            alert(`Ainda falta R$${resumoVenda.falta.toFixed(2)} para finalizar a venda.`);
            return;
        }

        if (pagamentos.some(pagamento => pagamento.metodo === 'Fiado') && !clientId) {
            alert('Venda fiado precisa de um cliente cadastrado selecionado.');
            return;
        }

        const paymentMethod = pagamentos
            .map(pagamento => `${pagamento.metodo}: R$${pagamento.valor.toFixed(2)}`)
            .join(' + ');

        fetch('/vendas/realizar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                produtos: products,
                forma_pagamento: paymentMethod,
                pagamentos: pagamentos,
                troco: resumoVenda.troco,
                vendedor_id: vendorId,
                cliente_id: clientId || null // NOVO
            }),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao realizar venda.');
                    return;
                }
                const trocoMsg = Number(data.troco || 0) > 0 ? ` | Troco: R$${Number(data.troco).toFixed(2)}` : '';
                alert(`${data.message || 'Venda realizada com sucesso!'} Total: R$${Number(data.valor_total || 0).toFixed(2)}${trocoMsg}`);
                salesForm.reset();
                const productsContainer = document.getElementById('products-container');
                if (productsContainer) {
                    productsContainer.innerHTML = `
                        <div class="product-item">
                            <input type="text" class="product-name" placeholder="Buscar produto pelo nome" autocomplete="off" required>
                            <div class="product-suggestions"></div>
                            <input type="number" class="product-quantity" placeholder="Quantidade" min="1" required>
                        </div>
                    `;
                    configurarItemVenda(productsContainer.querySelector('.product-item'));
                }
                document.querySelectorAll('.payment-value').forEach(input => {
                    input.value = '';
                });
                atualizarResumoVenda();
                atualizarStatusCaixa();
                atualizarRelatorio();
                listarProdutos();
                preencherProdutosVenda();
            })
            .catch(error => console.error('Erro ao realizar venda:', error));
        });
    }

    function atualizarRelatorio() {
        const salesReport = document.getElementById('sales-report');
        if (!salesReport) return;

        fetch('/vendas/relatorio')
            .then(response => response.json())
            .then(data => {
                salesReport.innerHTML = '';
                const vendas = Array.isArray(data) ? data : (data.vendas || []);
                vendas.forEach(venda => {
                    const li = document.createElement('li');
                    li.textContent = `Produto: ${venda.produto} | Vendedor: ${venda.vendedor} | Quantidade: ${venda.quantidade} | Total: R$${venda.total_venda.toFixed(2)} | Data: ${venda.data}`;
                    salesReport.appendChild(li);
                });
            })
            .catch(error => console.error('Erro ao atualizar relatório:', error));
    }

    // Inicializar relatório de vendas
    atualizarRelatorio();

    document.addEventListener('click', function (event) {
        if (!event.target.closest('.product-item')) {
            fecharSugestoesProduto();
        }
    });

    // Adicionar Categoria
    const categoryForm = document.getElementById('category-form');
    if (categoryForm) categoryForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const categoryName = document.getElementById('category-name').value;

        fetch('/categorias/cadastrar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ nome: categoryName }),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao adicionar categoria.');
                    return;
                }

                alert(data.message || 'Categoria adicionada com sucesso!');
                categoryForm.reset();
                listarCategorias();
            })
            .catch(error => console.error('Erro ao adicionar categoria:', error));
    });

    // Listar Categorias
    function listarCategorias() {
        fetch('/categorias/listar')
            .then(response => response.json())
            .then(data => {
                const categoryList = document.getElementById('category-list');
                if (categoryList) categoryList.innerHTML = '';

                let datalist = document.getElementById('datalist-categorias');
                if (!datalist) {
                    datalist = document.createElement('datalist');
                    datalist.id = 'datalist-categorias';
                    document.body.appendChild(datalist);
                }
                datalist.innerHTML = '';

                data.forEach(categoria => {
                    if (categoryList) {
                        const li = document.createElement('li');
                        const nome = document.createElement('span');
                        nome.textContent = categoria.nome;

                        const actions = document.createElement('span');
                        actions.className = 'list-actions';

                        const editButton = document.createElement('button');
                        editButton.type = 'button';
                        editButton.className = 'edit-category';
                        editButton.textContent = 'Editar';
                        editButton.addEventListener('click', function () {
                            preencherFormularioEdicaoCategoria(categoria);
                        });

                        const removeButton = document.createElement('button');
                        removeButton.type = 'button';
                        removeButton.className = 'remove-category';
                        removeButton.textContent = 'Excluir';
                        removeButton.addEventListener('click', function () {
                            removerCategoria(categoria.id);
                        });

                        actions.appendChild(editButton);
                        actions.appendChild(removeButton);
                        li.appendChild(nome);
                        li.appendChild(actions);
                        categoryList.appendChild(li);
                    }

                    const option = document.createElement('option');
                    option.value = categoria.nome;
                    option.dataset.id = categoria.id;
                    datalist.appendChild(option);
                });

                const productCategoryInput = document.getElementById('product-category');
                if (productCategoryInput) {
                    productCategoryInput.setAttribute('list', 'datalist-categorias');
                }
            })
            .catch(error => console.error('Erro ao listar categorias:', error));
    }

    function preencherFormularioEdicaoCategoria(categoria) {
        const editCategoryPanel = document.getElementById('edit-category-panel');
        const editCategoryId = document.getElementById('edit-category-id');
        const editCategoryName = document.getElementById('edit-category-name');

        if (!editCategoryPanel || !editCategoryId || !editCategoryName) {
            alert('Formulario de edicao de categoria nao esta disponivel nesta tela.');
            return;
        }

        editCategoryId.value = categoria.id;
        editCategoryName.value = categoria.nome;
        editCategoryPanel.hidden = false;
        editCategoryPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function removerCategoria(categoriaId) {
        if (!confirm('Tem certeza de que deseja excluir esta categoria?')) return;

        fetch(`/categorias/${categoriaId}`, {
            method: 'DELETE',
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao excluir categoria.');
                    return;
                }

                alert(data.message || 'Categoria removida com sucesso!');
                listarCategorias();
                listarProdutos();
            })
            .catch(error => console.error('Erro ao excluir categoria:', error));
    }

    const editCategoryForm = document.getElementById('edit-category-form');
    if (editCategoryForm) {
        editCategoryForm.addEventListener('submit', function (event) {
            event.preventDefault();

            const categoriaId = document.getElementById('edit-category-id').value;
            const nome = document.getElementById('edit-category-name').value;

            fetch(`/categorias/${categoriaId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ nome }),
            })
                .then(response => response.json().then(data => ({ ok: response.ok, data })))
                .then(({ ok, data }) => {
                    if (!ok) {
                        alert(data.message || 'Erro ao editar categoria.');
                        return;
                    }

                    alert(data.message || 'Categoria atualizada com sucesso!');
                    editCategoryForm.reset();
                    const editCategoryPanel = document.getElementById('edit-category-panel');
                    if (editCategoryPanel) editCategoryPanel.hidden = true;
                    listarCategorias();
                    listarProdutos();
                })
                .catch(error => console.error('Erro ao editar categoria:', error));
        });
    }

    const cancelEditCategoryButton = document.getElementById('cancel-edit-category');
    if (cancelEditCategoryButton) {
        cancelEditCategoryButton.addEventListener('click', function () {
            const editCategoryPanel = document.getElementById('edit-category-panel');
            if (editCategoryForm) editCategoryForm.reset();
            if (editCategoryPanel) editCategoryPanel.hidden = true;
        });
    }

    // Inicializar listagem de categorias
    listarCategorias();

    // Função para buscar categorias pelo nome
    function buscarCategoriasPorNome(inputElement) {
        const query = inputElement.value;
        if (query.length < 2) return; // Buscar apenas se houver pelo menos 2 caracteres

        fetch(`/categorias/buscar?nome=${encodeURIComponent(query)}`)
            .then(response => response.json())
            .then(data => {
                const datalistId = `datalist-categorias`;
                let datalist = document.getElementById(datalistId);

                if (!datalist) {
                    datalist = document.createElement('datalist');
                    datalist.id = datalistId;
                    document.body.appendChild(datalist);
                }

                datalist.innerHTML = '';
                data.forEach(categoria => {
                    const option = document.createElement('option');
                    option.value = categoria.nome;
                    option.dataset.id = categoria.id;
                    datalist.appendChild(option);
                });

                inputElement.setAttribute('list', datalistId);

                // Atualizar o campo oculto com o ID da categoria selecionada
                inputElement.addEventListener('change', function () {
                    const selectedOption = Array.from(datalist.options).find(
                        option => option.value === inputElement.value
                    );
                    const categoryIdInput = document.getElementById('product-category-id');
                    if (categoryIdInput) {
                        categoryIdInput.value = selectedOption ? selectedOption.dataset.id : '';
                    }
                });
            })
            .catch(error => console.error('Erro ao buscar categorias:', error));
    }

    // Adicionar funcionalidade de autocompletar no campo de categoria
    const categoryInput = document.getElementById('product-category');
    function atualizarCategoriaSelecionada() {
        const categoryIdInput = document.getElementById('product-category-id');
        const datalist = document.getElementById('datalist-categorias');
        if (!categoryInput || !categoryIdInput || !datalist) return '';

        const selectedOption = Array.from(datalist.options).find(
            option => option.value.trim().toLowerCase() === categoryInput.value.trim().toLowerCase()
        );
        categoryIdInput.value = selectedOption ? selectedOption.dataset.id : '';
        return categoryIdInput.value;
    }

    function atualizarCategoriaEdicaoSelecionada() {
        const editCategoryInput = document.getElementById('edit-product-category');
        const editCategoryIdInput = document.getElementById('edit-product-category-id');
        const datalist = document.getElementById('datalist-categorias');
        if (!editCategoryInput || !editCategoryIdInput || !datalist) return '';

        const selectedOption = Array.from(datalist.options).find(
            option => option.value.trim().toLowerCase() === editCategoryInput.value.trim().toLowerCase()
        );
        if (selectedOption) {
            editCategoryIdInput.value = selectedOption.dataset.id;
        } else if (editCategoryInput.value !== editCategoryInput.dataset.currentValue) {
            editCategoryIdInput.value = '';
        }
        return editCategoryIdInput.value;
    }

    function nomeCategoriaPorId(categoryId) {
        const datalist = document.getElementById('datalist-categorias');
        if (!datalist) return '';

        const option = Array.from(datalist.options).find(
            item => String(item.dataset.id) === String(categoryId)
        );
        return option ? option.value : '';
    }

    if (categoryInput) {
        categoryInput.addEventListener('input', function () {
            buscarCategoriasPorNome(categoryInput);
            atualizarCategoriaSelecionada();
        });

        categoryInput.addEventListener('change', function () {
            atualizarCategoriaSelecionada();
        });
    }

    const editCategoryInput = document.getElementById('edit-product-category');
    if (editCategoryInput) {
        editCategoryInput.setAttribute('list', 'datalist-categorias');
        editCategoryInput.addEventListener('input', atualizarCategoriaEdicaoSelecionada);
        editCategoryInput.addEventListener('change', atualizarCategoriaEdicaoSelecionada);
    }

    // Adicionar Produto
    const productForm = document.getElementById('product-form');
    if (productForm) {
        productForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const productName = document.getElementById('product-name').value;
        const categoryIdInput = document.getElementById('product-category-id');
        const categoryId = atualizarCategoriaSelecionada() || (categoryIdInput ? categoryIdInput.value : '');
        const purchasePrice = parseFloat(document.getElementById('purchase-price').value);
        const sellingPrice = parseFloat(document.getElementById('selling-price').value);
        const quantity = parseInt(document.getElementById('product-quantity').value, 10);

        if (!categoryId) {
            alert('Por favor, selecione uma categoria válida!');
            return;
        }

        fetch('/produtos/cadastrar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                produto: productName,
                categoria_id: Number(categoryId),
                preco_custo: purchasePrice,
                preco_venda: sellingPrice,
                quantidade: quantity,
            }),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao cadastrar produto.');
                    return;
                }
                showToast(data.message || 'Produto cadastrado com sucesso!');
                productForm.reset();
                if (categoryIdInput) categoryIdInput.value = '';
                listarProdutos();
            })
            .catch(error => console.error('Erro ao cadastrar produto:', error));
        });
    }

    // Atualizar a função listarProdutos
    function listarProdutos() {
        const productList = document.getElementById('product-list');
        if (!productList) return;

        fetch('/produtos/listar')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Erro ao listar produtos');
                }
                return response.json();
            })
            .then(data => {
                productList.innerHTML = '';
                data.forEach(produto => {
                    const li = document.createElement('li');
                    li.innerHTML = `
                        <span>ID: ${produto.id} | Nome: ${produto.produto} | Preço de Venda: R$${produto.preco_venda.toFixed(2)} | Quantidade: ${produto.quantidade}</span>
                        <span class="list-actions">
                            <button type="button" class="edit-product" data-id="${produto.id}" data-nome="${produto.produto}" data-categoria="${produto.categoria_id}" data-categoria-nome="${produto.categoria_nome || ''}" data-preco-custo="${produto.preco_custo}" data-preco-venda="${produto.preco_venda}" data-quantidade="${produto.quantidade}">Editar</button>
                            <button type="button" class="remove-product" data-id="${produto.id}">Remover</button>
                        </span>
                    `;
                    productList.appendChild(li);

                    // Adicionar evento de clique ao botão "Editar"
                    li.querySelector('.edit-product').addEventListener('click', function () {
                        const editProductPanel = document.getElementById('edit-product-panel');
                        const editProductId = document.getElementById('edit-product-id');
                        const editProductName = document.getElementById('edit-product-name');
                        const editProductCategory = document.getElementById('edit-product-category');
                        const editProductCategoryId = document.getElementById('edit-product-category-id');
                        const editPurchasePrice = document.getElementById('edit-purchase-price');
                        const editSellingPrice = document.getElementById('edit-selling-price');
                        const editProductQuantity = document.getElementById('edit-product-quantity');

                        if (!editProductPanel || !editProductId || !editProductName || !editProductCategory || !editProductCategoryId || !editPurchasePrice || !editSellingPrice || !editProductQuantity) {
                            alert('Formulario de edicao de produto nao esta disponivel nesta tela.');
                            return;
                        }

                        const categoryId = this.getAttribute('data-categoria');

                        editProductId.value = this.getAttribute('data-id');
                        editProductName.value = this.getAttribute('data-nome');
                        editProductCategory.value = this.getAttribute('data-categoria-nome') || nomeCategoriaPorId(categoryId);
                        editProductCategory.dataset.currentValue = editProductCategory.value;
                        editProductCategoryId.value = categoryId;
                        editPurchasePrice.value = this.getAttribute('data-preco-custo');
                        editSellingPrice.value = this.getAttribute('data-preco-venda');
                        editProductQuantity.value = this.getAttribute('data-quantidade');

                        editProductPanel.hidden = false;
                        editProductPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });

                    // Adicionar evento de clique ao botão "Remover"
                    li.querySelector('.remove-product').addEventListener('click', function () {
                        const productId = this.getAttribute('data-id');
                        removerProduto(productId);
                    });
                });
            })
            .catch(error => console.error('Erro ao listar produtos:', error));
    }

    function removerProduto(productId) {
        if (confirm('Tem certeza de que deseja remover este produto?')) {
            fetch(`/produtos/${productId}`, {
                method: 'DELETE',
            })
                .then(response => response.json().then(data => ({ ok: response.ok, data })))
                .then(({ ok, data }) => {
                    if (!ok) {
                        alert(data.message || 'Erro ao remover produto.');
                        return;
                    }
                    alert(data.message || 'Produto removido com sucesso!');
                    listarProdutos(); // Atualizar a lista de produtos
                })
                .catch(error => console.error('Erro ao remover produto:', error));
        }
    }

    // Inicializar listagem de produtos
    listarProdutos();

    // Função para editar um produto
    function editarProduto() {
        const produtoId = document.getElementById('edit-product-id').value;
        const productName = document.getElementById('edit-product-name').value;
        const categoryId = atualizarCategoriaEdicaoSelecionada() || document.getElementById('edit-product-category-id').value;
        const purchasePrice = parseFloat(document.getElementById('edit-purchase-price').value);
        const sellingPrice = parseFloat(document.getElementById('edit-selling-price').value);
        const quantity = parseInt(document.getElementById('edit-product-quantity').value, 10);

        if (!produtoId || isNaN(produtoId)) {
            alert('Por favor, insira um ID de produto válido.');
            return;
        }

        if (!categoryId) {
            alert('Por favor, selecione uma categoria válida para o produto.');
            return;
        }

        const payload = {
            produto: productName || undefined,
            categoria_id: Number(categoryId),
            preco_custo: isNaN(purchasePrice) ? undefined : purchasePrice,
            preco_venda: isNaN(sellingPrice) ? undefined : sellingPrice,
            quantidade: isNaN(quantity) ? undefined : quantity,
        };

        fetch(`/produtos/editar/${produtoId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao editar produto.');
                    return;
                }
                alert(data.message || 'Produto editado com sucesso!');
                const editProductPanel = document.getElementById('edit-product-panel');
                const editProductForm = document.getElementById('edit-product-form');
                if (editProductForm) editProductForm.reset();
                if (editProductPanel) editProductPanel.hidden = true;
                listarProdutos(); // Atualizar a lista de produtos
            })
            .catch(error => console.error('Erro ao editar produto:', error));
    }

    const editProductForm = document.getElementById('edit-product-form');
    if (editProductForm) {
        editProductForm.addEventListener('submit', function (event) {
            event.preventDefault();
            editarProduto();
        });
    }

    const cancelEditProductButton = document.getElementById('cancel-edit-product');
    if (cancelEditProductButton) {
        cancelEditProductButton.addEventListener('click', function () {
            const editProductPanel = document.getElementById('edit-product-panel');
            const form = document.getElementById('edit-product-form');
            if (form) form.reset();
            if (editProductPanel) editProductPanel.hidden = true;
        });
    }

    // Adicionar Vendedor
    const vendorForm = document.getElementById('vendor-form');
    if (vendorForm) vendorForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const vendorName = document.getElementById('vendor-name').value;
        const vendorEmail = document.getElementById('vendor-email').value;
        const vendorPhone = document.getElementById('vendor-phone').value;

        fetch('/vendedores/cadastrar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                nome: vendorName,
                email: vendorEmail,
                telefone: vendorPhone,
            }),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao cadastrar vendedor.');
                    return;
                }

                alert(data.message || 'Vendedor cadastrado com sucesso!');
                vendorForm.reset();
                listarVendedores();
                preencherVendedoresVenda();
            })
            .catch(error => console.error('Erro ao cadastrar vendedor:', error));
    });

    // Listar Vendedores
    function listarVendedores() {
        fetch('/vendedores/listar')
            .then(response => response.json())
            .then(data => {
                const vendorList = document.getElementById('vendor-list');
                vendorList.innerHTML = '';
                data.forEach(vendedor => {
                    const li = document.createElement('li');
                    li.className = vendedor.ativo ? '' : 'inactive-item';

                    const info = document.createElement('span');
                    const nome = document.createElement('strong');
                    nome.textContent = vendedor.nome;
                    const detalhes = document.createElement('small');
                    detalhes.textContent = `ID: ${vendedor.id} | Email: ${vendedor.email} | Telefone: ${vendedor.telefone || 'N/A'} | Ativo: ${vendedor.ativo ? 'Sim' : 'Não'}`;
                    info.appendChild(nome);
                    info.appendChild(detalhes);

                    const actions = document.createElement('span');
                    actions.className = 'list-actions';

                    const editButton = document.createElement('button');
                    editButton.type = 'button';
                    editButton.className = 'edit-vendor';
                    editButton.textContent = 'Editar';
                    editButton.addEventListener('click', function () {
                        preencherFormularioEdicaoVendedor(vendedor);
                    });

                    const statusButton = document.createElement('button');
                    statusButton.type = 'button';
                    statusButton.className = vendedor.ativo ? 'deactivate-vendor' : 'activate-vendor';
                    statusButton.textContent = vendedor.ativo ? 'Inativar' : 'Ativar';
                    statusButton.addEventListener('click', function () {
                        alterarStatusVendedor(vendedor, !vendedor.ativo);
                    });

                    const removeButton = document.createElement('button');
                    removeButton.type = 'button';
                    removeButton.className = 'remove-vendor';
                    removeButton.textContent = 'Remover';
                    removeButton.addEventListener('click', function () {
                        removerVendedor(vendedor.id);
                    });

                    actions.appendChild(editButton);
                    actions.appendChild(statusButton);
                    actions.appendChild(removeButton);
                    li.appendChild(info);
                    li.appendChild(actions);
                    vendorList.appendChild(li);
                });
            })
            .catch(error => console.error('Erro ao listar vendedores:', error));
    }

    function preencherFormularioEdicaoVendedor(vendedor) {
        const editVendorPanel = document.getElementById('edit-vendor-panel');
        const editVendorId = document.getElementById('edit-vendor-id');
        const editVendorName = document.getElementById('edit-vendor-name');
        const editVendorEmail = document.getElementById('edit-vendor-email');
        const editVendorPhone = document.getElementById('edit-vendor-phone');
        const editVendorActive = document.getElementById('edit-vendor-active');

        if (!editVendorPanel || !editVendorId || !editVendorName || !editVendorEmail || !editVendorPhone || !editVendorActive) {
            alert('Formulario de edicao de vendedor nao esta disponivel nesta tela.');
            return;
        }

        editVendorId.value = vendedor.id;
        editVendorName.value = vendedor.nome;
        editVendorEmail.value = vendedor.email;
        editVendorPhone.value = vendedor.telefone || '';
        editVendorActive.checked = Boolean(vendedor.ativo);
        editVendorPanel.hidden = false;
        editVendorPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function atualizarVendedor(vendedorId, payload, mensagemErro) {
        return fetch(`/vendedores/${vendedorId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || mensagemErro);
                    return false;
                }

                alert(data.message || 'Vendedor atualizado com sucesso!');
                listarVendedores();
                preencherVendedoresVenda();
                return true;
            });
    }

    function alterarStatusVendedor(vendedor, ativo) {
        const acao = ativo ? 'ativar' : 'inativar';
        if (!confirm(`Tem certeza que deseja ${acao} este vendedor?`)) return;

        atualizarVendedor(vendedor.id, {
            nome: vendedor.nome,
            email: vendedor.email,
            telefone: vendedor.telefone,
            ativo: ativo,
        }, 'Erro ao alterar status do vendedor.');
    }

    function removerVendedor(vendedorId) {
        if (!confirm('Tem certeza de que deseja remover este vendedor?')) return;

        fetch(`/vendedores/${vendedorId}`, {
            method: 'DELETE',
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao remover vendedor.');
                    return;
                }

                alert(data.message || 'Vendedor removido com sucesso!');
                listarVendedores();
                preencherVendedoresVenda();
            })
            .catch(error => console.error('Erro ao remover vendedor:', error));
    }

    const editVendorForm = document.getElementById('edit-vendor-form');
    if (editVendorForm) {
        editVendorForm.addEventListener('submit', function (event) {
            event.preventDefault();

            const vendedorId = document.getElementById('edit-vendor-id').value;
            const payload = {
                nome: document.getElementById('edit-vendor-name').value,
                email: document.getElementById('edit-vendor-email').value,
                telefone: document.getElementById('edit-vendor-phone').value,
                ativo: document.getElementById('edit-vendor-active').checked,
            };

            atualizarVendedor(vendedorId, payload, 'Erro ao editar vendedor.')
                .then(sucesso => {
                    if (!sucesso) return;

                    editVendorForm.reset();
                    const editVendorPanel = document.getElementById('edit-vendor-panel');
                    if (editVendorPanel) editVendorPanel.hidden = true;
                })
                .catch(error => console.error('Erro ao editar vendedor:', error));
        });
    }

    const cancelEditVendorButton = document.getElementById('cancel-edit-vendor');
    if (cancelEditVendorButton) {
        cancelEditVendorButton.addEventListener('click', function () {
            const editVendorPanel = document.getElementById('edit-vendor-panel');
            if (editVendorForm) editVendorForm.reset();
            if (editVendorPanel) editVendorPanel.hidden = true;
        });
    }

    // Inicializar listagem de vendedores
    listarVendedores();

    // Atualizar vendas diárias
    const dailySalesRefreshBtn = document.getElementById('daily-sales-refresh');
    if (dailySalesRefreshBtn) dailySalesRefreshBtn.addEventListener('click', function () {
        fetch('/vendas/diarias')
            .then(response => response.json())
            .then(data => {
                document.getElementById('daily-total-sales').textContent = data.total_vendas.toFixed(2);
                document.getElementById('daily-total-profit').textContent = data.lucro_total.toFixed(2);

                const paymentMethodsList = document.getElementById('daily-payment-methods');
                paymentMethodsList.innerHTML = '';
                for (const [method, total] of Object.entries(data.formas_pagamento)) {
                    const li = document.createElement('li');
                    li.textContent = `${method}: R$${total.toFixed(2)}`;
                    paymentMethodsList.appendChild(li);
                }
            })
            .catch(error => console.error('Erro ao buscar vendas diárias:', error));
    });

    // Função para atualizar os dados do caixa
    function preencherVendasCaixa(vendas) {
        const salesList = document.getElementById('cash-register-sales-list');
        if (!salesList) return;

        salesList.innerHTML = '';
        if (!vendas || !vendas.length) {
            const li = document.createElement('li');
            li.textContent = 'Nenhuma venda registrada neste caixa.';
            salesList.appendChild(li);
            return;
        }

        vendas.forEach(venda => {
            const li = document.createElement('li');
            li.textContent = `#${venda.id} | ${venda.produto} | ${venda.vendedor} | Qtde: ${venda.quantidade} | R$${Number(venda.total_venda || 0).toFixed(2)} | ${venda.data}`;
            salesList.appendChild(li);
        });
    }

    function renderizarCaixa(data) {
        const statusElement = document.getElementById('cash-register-state');
        const idElement = document.getElementById('cash-register-id');
        const openedAtElement = document.getElementById('cash-register-opened-at');
        const totalElement = document.getElementById('cash-register-total');
        const salesCountElement = document.getElementById('cash-register-sales-count');
        const openButton = document.getElementById('open-cash-register');
        const closeButton = document.getElementById('close-cash-register');

        if (!statusElement) return;

        const caixa = data.status === 'Aberto' ? data : data.ultimo_caixa;
        statusElement.textContent = data.status;
        if (idElement) idElement.textContent = caixa ? caixa.id : '--';
        if (openedAtElement) openedAtElement.textContent = caixa ? caixa.data_abertura : '--';
        if (totalElement) totalElement.textContent = Number((caixa && caixa.total_vendido) || 0).toFixed(2);
        if (salesCountElement) salesCountElement.textContent = (caixa && caixa.quantidade_vendas) || 0;

        if (openButton) openButton.disabled = data.status === 'Aberto';
        if (closeButton) closeButton.disabled = data.status !== 'Aberto';

        preencherVendasCaixa((caixa && caixa.vendas) || []);
    }

    function atualizarCaixa() {
        atualizarStatusCaixa();
    }

    // Adicionar evento ao botão de atualizar caixa
    const refreshCashRegisterBtn = document.getElementById('refresh-cash-register');
    if (refreshCashRegisterBtn) {
        refreshCashRegisterBtn.addEventListener('click', function () {
            atualizarCaixa();
        });
    }

    // Função para atualizar o status do caixa
    function atualizarStatusCaixa() {
        fetch('/caixa/status')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Erro ao obter o status do caixa');
                }
                return response.json();
            })
            .then(data => {
                renderizarCaixa(data);
                return;
                const statusElement = document.getElementById('cash-register-state');
                const openButton = document.getElementById('open-cash-register');
                const closeButton = document.getElementById('close-cash-register');

                if (!statusElement || !openButton || !closeButton) return;

                // Atualizar o texto do status
                statusElement.textContent = data.status;

                // Habilitar/desabilitar botões com base no status
                if (data.status === 'Aberto') {
                    openButton.disabled = true;
                    closeButton.disabled = false;
                } else {
                    openButton.disabled = false;
                    closeButton.disabled = true;
                }
            })
            .catch(error => console.error('Erro ao atualizar status do caixa:', error));
    }

    // Abrir o caixa
    const openCashRegisterBtn = document.getElementById('open-cash-register');
    if (openCashRegisterBtn) openCashRegisterBtn.addEventListener('click', function () {
        fetch('/caixa/abrir', { method: 'POST' })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Erro ao abrir o caixa');
                }
                return response.json();
            })
            .then(data => {
                alert(data.message || 'Caixa aberto com sucesso!');
                atualizarStatusCaixa(); // Atualizar o status do caixa
            })
            .catch(error => console.error('Erro ao abrir o caixa:', error));
    });

    // Fechar o caixa
    const closeCashRegisterBtn = document.getElementById('close-cash-register');
    if (closeCashRegisterBtn) closeCashRegisterBtn.addEventListener('click', function () {
        if (confirm('Deseja realmente fechar o caixa?')) {
            fetch('/caixa/fechar', { method: 'POST' })
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Erro ao fechar o caixa');
                    }
                    return response.json();
                })
                .then(data => {
                    alert(data.message || 'Caixa fechado com sucesso!');
                    atualizarStatusCaixa(); // Atualizar o status do caixa
                })
                .catch(error => console.error('Erro ao fechar o caixa:', error));
        }
    });

    // Inicializar o status do caixa ao carregar a página
    atualizarStatusCaixa();

    // Relatório por Período
    const gerarRelatorioPeriodoBtn = document.getElementById('gerar-relatorio-periodo');
    if (gerarRelatorioPeriodoBtn) gerarRelatorioPeriodoBtn.addEventListener('click', function () {
        const inicio = document.getElementById('inicio').value;
        const fim = document.getElementById('fim').value;

        fetch(`/relatorios/periodo?inicio=${inicio}&fim=${fim}`)
            .then(response => response.json())
            .then(data => {
                const resultado = document.getElementById('resultado-periodo');
                resultado.innerHTML = `
                    <p>Total de Vendas: R$ ${data.total_vendas.toFixed(2)}</p>
                    <p>Lucro Total: R$ ${data.lucro_total.toFixed(2)}</p>
                `;
            })
            .catch(error => console.error('Erro ao gerar relatório por período:', error));
    });

    // Relatório por Vendedor
    const gerarRelatorioVendedorBtn = document.getElementById('gerar-relatorio-vendedor');
    if (gerarRelatorioVendedorBtn) gerarRelatorioVendedorBtn.addEventListener('click', function () {
        const vendedorId = document.getElementById('vendedor-id').value;

        fetch(`/relatorios/vendedor?vendedor_id=${vendedorId}`)
            .then(response => response.json())
            .then(data => {
                const resultado = document.getElementById('resultado-vendedor');
                resultado.innerHTML = `
                    <p>Total de Vendas: R$ ${data.total_vendas.toFixed(2)}</p>
                    <p>Lucro Total: R$ ${data.lucro_total.toFixed(2)}</p>
                `;
            })
            .catch(error => console.error('Erro ao gerar relatório por vendedor:', error));
    });

    // Relatório por Produto
    const gerarRelatorioProdutoBtn = document.getElementById('gerar-relatorio-produto');
    if (gerarRelatorioProdutoBtn) gerarRelatorioProdutoBtn.addEventListener('click', function () {
        fetch('/relatorios/produto')
            .then(response => response.json())
            .then(data => {
                const resultado = document.getElementById('resultado-produto');
                resultado.innerHTML = data.map(produto => `
                    <p>Produto: ${produto.produto}</p>
                    <p>Total de Vendas: R$ ${produto.total_vendas.toFixed(2)}</p>
                    <p>Lucro Total: R$ ${produto.lucro_total.toFixed(2)}</p>
                    <hr>
                `).join('');
            })
            .catch(error => console.error('Erro ao gerar relatório por produto:', error));
    });

    // Função para listar produtos com estoque baixo
    function listarEstoqueBaixo() {
        const limiteInput = document.getElementById('low-stock-limit');
        if (!limiteInput) return;
        const limite = parseInt(limiteInput.value, 10);

        if (isNaN(limite) || limite <= 0) {
            alert('Por favor, insira um número válido para o limite de estoque.');
            return;
        }

        fetch(`/produtos/estoque-baixo?limite=${limite}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Erro ao buscar produtos com estoque baixo');
                }
                return response.json();
            })
            .then(data => {
                const lowStockList = document.getElementById('low-stock-list');
                if (!lowStockList) return;
                lowStockList.innerHTML = '';
                if (data.length === 0) {
                    lowStockList.innerHTML = '<li>Nenhum produto com estoque baixo encontrado.</li>';
                    return;
                }
                data.forEach(produto => {
                    const li = document.createElement('li');
                    li.textContent = `ID: ${produto.id} | Nome: ${produto.produto} | Quantidade: ${produto.quantidade} | Categoria: ${produto.categoria}`;
                    lowStockList.appendChild(li);
                });
            })
            .catch(error => console.error('Erro ao listar produtos com estoque baixo:', error));
    }

    // Adicionar evento ao botão de estoque baixo
    const lowStockButton = document.getElementById('low-stock-button');
    if (lowStockButton) lowStockButton.addEventListener('click', listarEstoqueBaixo);

    // Função para obter e exibir o resumo de estoque (total e produtos abaixo do limite)
    function atualizarResumoEstoque() {
        const limiteInput = document.getElementById('low-stock-limit');
        if (!limiteInput) return;
        const limite = parseInt(limiteInput.value, 10) || 10;

        fetch(`/produtos/estoque-total?limite=${limite}`)
            .then(response => {
                if (!response.ok) throw new Error('Erro ao buscar resumo de estoque');
                return response.json();
            })
            .then(data => {
                const resumo = document.getElementById('estoque-resumo');
                if (!resumo) return;
                resumo.innerHTML = `
                    <p><strong>Total em estoque:</strong> ${data.total_estoque}</p>
                    <p><strong>Produtos abaixo do limite (${data.limite}):</strong> ${data.produtos_abaixo_limite}</p>
                `;
            })
            .catch(error => console.error('Erro ao atualizar resumo de estoque:', error));
    }

    // Evento do botão de resumo de estoque
    const stockSummaryBtn = document.getElementById('stock-summary-button');
    if (stockSummaryBtn) stockSummaryBtn.addEventListener('click', atualizarResumoEstoque);

    // Atualizar automaticamente o resumo ao gerar relatório de estoque baixo
    if (lowStockButton) lowStockButton.addEventListener('click', function(){
        listarEstoqueBaixo();
        setTimeout(atualizarResumoEstoque, 300); // pequeno delay para consistência visual
    });

    // Inicializar resumo ao carregar a página
    setTimeout(atualizarResumoEstoque, 500);

    // Função para obter e exibir o valor total do estoque
    function atualizarValorEstoque() {
        fetch('/produtos/valor-estoque')
            .then(response => {
                if (!response.ok) throw new Error('Erro ao buscar valor do estoque');
                return response.json();
            })
            .then(data => {
                const container = document.getElementById('valor-estoque');
                if (!container) return;
                const margem = data.margem_media !== null ? (data.margem_media * 100).toFixed(2) + '%' : 'N/A';
                container.innerHTML = `
                    <p><strong>Produtos distintos:</strong> ${data.produtos_count}</p>
                    <p><strong>Total de unidades:</strong> ${data.total_unidades}</p>
                    <p><strong>Valor (custo):</strong> R$ ${data.valor_custo.toFixed(2)}</p>
                    <p><strong>Valor (venda):</strong> R$ ${data.valor_venda.toFixed(2)}</p>
                    <p><strong>Margem média:</strong> ${margem}</p>
                `;
            })
            .catch(error => console.error('Erro ao atualizar valor do estoque:', error));
    }

    const valorEstoqueBtn = document.getElementById('valor-estoque-button');
    if (valorEstoqueBtn) valorEstoqueBtn.addEventListener('click', atualizarValorEstoque);

    // Atualiza automaticamente o valor do estoque ao carregar
    setTimeout(atualizarValorEstoque, 800);

    // Cadastrar Cliente
    const clientForm = document.getElementById('client-form');
    if (clientForm) clientForm.addEventListener('submit', function (event) {
        event.preventDefault();

        const nome = document.getElementById('client-name').value;
        const cpf = document.getElementById('client-cpf').value;
        const data_nascimento = document.getElementById('client-birthdate').value;
        const telefone = document.getElementById('client-phone').value;
        const email = document.getElementById('client-email').value;

        fetch('/clientes/cadastrar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                nome,
                cpf,
                data_nascimento,
                telefone,
                email
            }),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                alert(data.message || 'Cliente cadastrado com sucesso!');
                if (!ok) return;
                clientForm.reset();
                listarClientes();
                preencherClientesVenda();
                preencherClientesRelatorio();
            })
            .catch(error => console.error('Erro ao cadastrar cliente:', error));
    });

    // Listar Clientes
    function listarClientes() {
        fetch('/clientes/listar')
            .then(response => response.json())
            .then(data => {
                const clientList = document.getElementById('client-list');
                if (!clientList) return;
                clientList.innerHTML = '';
                data.forEach(cliente => {
                    const li = document.createElement('li');
                    li.className = cliente.ativo ? '' : 'inactive-item';

                    const info = document.createElement('span');
                    const nome = document.createElement('strong');
                    nome.textContent = cliente.nome;
                    const detalhes = document.createElement('small');
                    detalhes.textContent = `ID: ${cliente.id} | CPF: ${cliente.cpf} | Nascimento: ${cliente.data_nascimento} | Telefone: ${cliente.telefone || 'N/A'} | Email: ${cliente.email} | Ativo: ${cliente.ativo ? 'Sim' : 'Não'}`;
                    info.appendChild(nome);
                    info.appendChild(detalhes);

                    const actions = document.createElement('span');
                    actions.className = 'list-actions';

                    const editButton = document.createElement('button');
                    editButton.type = 'button';
                    editButton.className = 'edit-client';
                    editButton.textContent = 'Editar';
                    editButton.addEventListener('click', function () {
                        preencherFormularioEdicaoCliente(cliente);
                    });

                    const statusButton = document.createElement('button');
                    statusButton.type = 'button';
                    statusButton.className = cliente.ativo ? 'deactivate-client' : 'activate-client';
                    statusButton.textContent = cliente.ativo ? 'Inativar' : 'Ativar';
                    statusButton.addEventListener('click', function () {
                        alterarStatusCliente(cliente, !cliente.ativo);
                    });

                    const removeButton = document.createElement('button');
                    removeButton.type = 'button';
                    removeButton.className = 'remove-client';
                    removeButton.textContent = 'Remover';
                    removeButton.addEventListener('click', function () {
                        removerCliente(cliente.id);
                    });

                    actions.appendChild(editButton);
                    actions.appendChild(statusButton);
                    actions.appendChild(removeButton);
                    li.appendChild(info);
                    li.appendChild(actions);
                    clientList.appendChild(li);
                });
            })
            .catch(error => console.error('Erro ao listar clientes:', error));
    }

    function preencherFormularioEdicaoCliente(cliente) {
        const editClientPanel = document.getElementById('edit-client-panel');
        const editClientId = document.getElementById('edit-client-id');
        const editClientName = document.getElementById('edit-client-name');
        const editClientCpf = document.getElementById('edit-client-cpf');
        const editClientBirthdate = document.getElementById('edit-client-birthdate');
        const editClientPhone = document.getElementById('edit-client-phone');
        const editClientEmail = document.getElementById('edit-client-email');
        const editClientActive = document.getElementById('edit-client-active');

        if (!editClientPanel || !editClientId || !editClientName || !editClientCpf || !editClientBirthdate || !editClientPhone || !editClientEmail || !editClientActive) {
            alert('Formulario de edicao de cliente nao esta disponivel nesta tela.');
            return;
        }

        editClientId.value = cliente.id;
        editClientName.value = cliente.nome;
        editClientCpf.value = cliente.cpf;
        editClientBirthdate.value = cliente.data_nascimento;
        editClientPhone.value = cliente.telefone || '';
        editClientEmail.value = cliente.email;
        editClientActive.checked = Boolean(cliente.ativo);
        editClientPanel.hidden = false;
        editClientPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function atualizarCliente(clienteId, payload, mensagemErro) {
        return fetch(`/clientes/${clienteId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || mensagemErro);
                    return false;
                }

                alert(data.message || 'Cliente atualizado com sucesso!');
                listarClientes();
                preencherClientesVenda();
                preencherClientesRelatorio();
                return true;
            });
    }

    function alterarStatusCliente(cliente, ativo) {
        const acao = ativo ? 'ativar' : 'inativar';
        if (!confirm(`Tem certeza que deseja ${acao} este cliente?`)) return;

        atualizarCliente(cliente.id, {
            nome: cliente.nome,
            cpf: cliente.cpf,
            data_nascimento: cliente.data_nascimento,
            telefone: cliente.telefone,
            email: cliente.email,
            ativo: ativo,
        }, 'Erro ao alterar status do cliente.');
    }

    function removerCliente(clienteId) {
        if (!confirm('Tem certeza de que deseja remover este cliente?')) return;

        fetch(`/clientes/${clienteId}`, {
            method: 'DELETE',
        })
            .then(response => response.json().then(data => ({ ok: response.ok, data })))
            .then(({ ok, data }) => {
                if (!ok) {
                    alert(data.message || 'Erro ao remover cliente.');
                    return;
                }

                alert(data.message || 'Cliente removido com sucesso!');
                listarClientes();
                preencherClientesVenda();
                preencherClientesRelatorio();
            })
            .catch(error => console.error('Erro ao remover cliente:', error));
    }

    const editClientForm = document.getElementById('edit-client-form');
    if (editClientForm) {
        editClientForm.addEventListener('submit', function (event) {
            event.preventDefault();

            const clienteId = document.getElementById('edit-client-id').value;
            const payload = {
                nome: document.getElementById('edit-client-name').value,
                cpf: document.getElementById('edit-client-cpf').value,
                data_nascimento: document.getElementById('edit-client-birthdate').value,
                telefone: document.getElementById('edit-client-phone').value,
                email: document.getElementById('edit-client-email').value,
                ativo: document.getElementById('edit-client-active').checked,
            };

            atualizarCliente(clienteId, payload, 'Erro ao editar cliente.')
                .then(sucesso => {
                    if (!sucesso) return;

                    editClientForm.reset();
                    const editClientPanel = document.getElementById('edit-client-panel');
                    if (editClientPanel) editClientPanel.hidden = true;
                })
                .catch(error => console.error('Erro ao editar cliente:', error));
        });
    }

    const cancelEditClientButton = document.getElementById('cancel-edit-client');
    if (cancelEditClientButton) {
        cancelEditClientButton.addEventListener('click', function () {
            const editClientPanel = document.getElementById('edit-client-panel');
            if (editClientForm) editClientForm.reset();
            if (editClientPanel) editClientPanel.hidden = true;
        });
    }

    // Inicializar listagem de clientes
    listarClientes();

    // Preencher o select de clientes para relatório
    function preencherClientesRelatorio() {
        fetch('/clientes/listar')
            .then(response => response.json())
            .then(clientes => {
                const select = document.getElementById('cliente-relatorio-id');
                if (!select) return;
                select.innerHTML = '<option value="">Selecione o Cliente</option>';
                clientes.forEach(cliente => {
                    const option = document.createElement('option');
                    option.value = cliente.id;
                    option.textContent = `${cliente.nome} (${cliente.cpf})`;
                    select.appendChild(option);
                });
            });
    }
    preencherClientesRelatorio();

    // Gerar relatório por cliente
    const gerarRelatorioClienteBtn = document.getElementById('gerar-relatorio-cliente');
    if (gerarRelatorioClienteBtn) gerarRelatorioClienteBtn.addEventListener('click', function () {
        const clienteId = document.getElementById('cliente-relatorio-id').value;
        if (!clienteId) {
            alert('Selecione um cliente!');
            return;
        }
        fetch(`/relatorios/cliente?cliente_id=${clienteId}`)
            .then(response => response.json())
            .then(data => {
                const resultado = document.getElementById('resultado-cliente');
                if (data.error) {
                    resultado.innerHTML = `<p>Erro: ${data.error}</p>`;
                    return;
                }
                resultado.innerHTML = `
                    <p>Total de Vendas: R$ ${data.total_vendas.toFixed(2)}</p>
                    <p>Lucro Total: R$ ${data.lucro_total.toFixed(2)}</p>
                    <h4>Vendas:</h4>
                    <ul>
                        ${data.vendas.map(venda => `
                            <li>
                                Produto: ${venda.produto} |
                                Quantidade: ${venda.quantidade} |
                                Data: ${venda.data} |
                                Total: R$${venda.total_venda.toFixed(2)} |
                                Lucro: R$${venda.lucro.toFixed(2)} |
                                Pagamento: ${venda.forma_pagamento}
                            </li>
                        `).join('')}
                    </ul>
                `;
            })
            .catch(error => {
                document.getElementById('resultado-cliente').innerHTML = `<p>Erro ao gerar relatório: ${error}</p>`;
            });
    });

    // Exibir status de fidelidade do cliente selecionado
    function mostrarStatusFidelidade(cliente) {
        const fidelidadeDiv = document.getElementById('fidelidade-status');
        if (!fidelidadeDiv) return;

        if (!cliente) {
            fidelidadeDiv.textContent = '';
            return;
        }

        if (cliente.fidelidade_ativo) {
            fidelidadeDiv.textContent = 'Desconto de 5% disponível para esta compra!';
            fidelidadeDiv.style.color = 'green';
        } else {
            const falta = 100 - (cliente.fidelidade_credito || 0);
            fidelidadeDiv.textContent = `Faltam R$${falta.toFixed(2)} em compras para ganhar 5% de desconto na próxima compra.`;
            fidelidadeDiv.style.color = 'black';
        }
    }

    // Atualizar status de fidelidade ao trocar o cliente
    function atualizarStatusFidelidade() {
        const select = document.getElementById('sales-client-id');
        const clienteId = select.value;
        if (!clienteId) {
            mostrarStatusFidelidade(null);
            return;
        }
        fetch('/clientes/listar')
            .then(response => response.json())
            .then(clientes => {
                const cliente = clientes.find(c => c.id == clienteId);
                mostrarStatusFidelidade(cliente);
            });
    }

    // Adicione um div no HTML onde deseja mostrar o status, por exemplo:
    // <div id="fidelidade-status"></div>

    // Chame a função ao trocar o cliente
    const salesClientSelect = document.getElementById('sales-client-id');
    if (salesClientSelect) salesClientSelect.addEventListener('change', atualizarStatusFidelidade);

    // Também chame após preencher os clientes
    setTimeout(atualizarStatusFidelidade, 500); // Pequeno delay para garantir que o select foi preenchido

    // --- Dashboard: carregar KPIs e gráfico ---
    let topProdutosChart = null;

    function renderTopProdutosList(produtos) {
        const list = document.getElementById('top-produtos-list');
        if (!list) return;

        list.innerHTML = '';

        if (!produtos.length || produtos.every(p => Number(p.quantidade_total || 0) === 0)) {
            const li = document.createElement('li');
            li.textContent = 'Nenhum produto vendido ainda.';
            list.appendChild(li);
            return;
        }

        produtos.forEach(produto => {
            const li = document.createElement('li');
            li.textContent = `${produto.produto}: ${Number(produto.quantidade_total || 0)} un. vendidas`;
            list.appendChild(li);
        });
    }

    function renderTopProdutosChart(labels, values) {
        const ctx = document.getElementById('chart-top-produtos');
        if (!ctx) return;
        if (typeof Chart === 'undefined') {
            console.error('Chart.js nao foi carregado.');
            return;
        }

        const data = {
            labels: labels,
            datasets: [{
                label: 'Quantidade Vendida',
                data: values,
                backgroundColor: 'rgba(54, 162, 235, 0.6)'
            }]
        };

        if (topProdutosChart) {
            topProdutosChart.data = data;
            topProdutosChart.update();
            return;
        }

        topProdutosChart = new Chart(ctx.getContext('2d'), {
            type: 'bar',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });
    }

    async function loadDashboard() {
        try {
            // Buscar vendas diárias, valor do estoque, resumo de estoque e relatório por produto
            const [vendasResp, valorResp, resumoResp, produtosResp] = await Promise.all([
                fetch('/vendas/diarias'),
                fetch('/produtos/valor-estoque'),
                fetch('/produtos/estoque-total'),
                fetch('/relatorios/produto')
            ]);

            const vendas = await vendasResp.json();
            const valor = await valorResp.json();
            const resumo = await resumoResp.json();
            const produtos = await produtosResp.json();

            // Atualizar KPIs
            const vendasValorEl = document.getElementById('kpi-vendas-diarias-valor');
            const valorEstoqueEl = document.getElementById('kpi-valor-estoque-valor');
            const estoqueBaixoEl = document.getElementById('kpi-estoque-baixo-valor');
            const produtosCountEl = document.getElementById('kpi-produtos-count-valor');

            if (vendasValorEl && vendas.total_vendas !== undefined) vendasValorEl.textContent = vendas.total_vendas.toFixed(2);
            if (valorEstoqueEl && valor.valor_custo !== undefined) valorEstoqueEl.textContent = valor.valor_custo.toFixed(2);
            if (estoqueBaixoEl && resumo.produtos_abaixo_limite !== undefined) estoqueBaixoEl.textContent = resumo.produtos_abaixo_limite;
            if (produtosCountEl && valor.produtos_count !== undefined) produtosCountEl.textContent = valor.produtos_count;

            // Preparar top produtos (usar relatorio_por_produto retornado em produtos)
            // produtos is expected to be a list of {produto, quantidade_total, total_vendas, lucro_total}
            const sorted = produtos.sort((a,b) => (b.quantidade_total || 0) - (a.quantidade_total || 0));
            const top = sorted.slice(0, 8);
            const labels = top.map(p => p.produto);
            const values = top.map(p => Number(p.quantidade_total || 0));

            renderTopProdutosList(top);
            renderTopProdutosChart(labels, values);
        } catch (err) {
            console.error('Erro ao carregar dashboard:', err);
        }
    }

    // Ativar recarregamento quando aba Dashboard for clicada
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function (e) {
            const tab = btn.getAttribute('data-tab');
            if (tab === 'tab-dashboard') {
                setTimeout(loadDashboard, 150); // pequeno delay to allow tab show
            }
        });
    });

    // Carregar inicialmente caso queira pré-popular
    setTimeout(loadDashboard, 1000);

    function showToast(msg) {
        const toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.style.display = 'block';
        setTimeout(() => { toast.style.display = 'none'; }, 2500);
    }
});
