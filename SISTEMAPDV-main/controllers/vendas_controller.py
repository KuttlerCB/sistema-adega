from models.models_adega import Produto, Venda, Vendedor, Caixa, Cliente, ContaReceber
from datetime import datetime, date, timedelta
from models import db
from sqlalchemy.exc import NoResultFound
from sqlalchemy import func, and_

def _caixa_para_dict(caixa, incluir_vendas=False):
    vendas = Venda.query.filter_by(caixa_id=caixa.id).order_by(Venda.data.desc()).all()
    total_vendido = sum(v.total_venda for v in vendas)
    payload = {
        'id': caixa.id,
        'status': 'Aberto' if caixa.data_fechamento is None else 'Fechado',
        'data_abertura': caixa.data_abertura.strftime('%d/%m/%Y %H:%M'),
        'data_fechamento': caixa.data_fechamento.strftime('%d/%m/%Y %H:%M') if caixa.data_fechamento else None,
        'total_vendido': float(total_vendido),
        'quantidade_vendas': len(vendas)
    }
    if incluir_vendas:
        payload['vendas'] = [
            {
                'id': v.id,
                'produto': v.produto.produto,
                'vendedor': v.vendedor.nome,
                'cliente': v.cliente.nome if v.cliente else None,
                'quantidade': v.quantidade,
                'data': v.data.strftime('%d/%m/%Y %H:%M'),
                'total_venda': v.total_venda,
                'lucro': v.lucro,
                'forma_pagamento': v.forma_pagamento
            }
            for v in vendas
        ]
    return payload

def realizar_venda(data):
    print("Dados recebidos para venda:", data)  # Log para depuração
    if not data:
        return {'message': 'Dados da venda não enviados'}, 400

    caixa_aberto = Caixa.query.filter_by(data_fechamento=None).first()
    if not caixa_aberto:
        return {'message': 'Abra o caixa antes de realizar uma venda.'}, 400

    produtos = data.get('produtos') or []
    vendedor_id = data.get('vendedor_id')
    forma_pagamento = data.get('forma_pagamento')
    pagamentos = data.get('pagamentos') or []

    if not produtos:
        return {'message': 'Adicione pelo menos um produto na venda'}, 400

    if not vendedor_id:
        return {'message': 'Selecione um vendedor'}, 400

    if not forma_pagamento and not pagamentos:
        return {'message': 'Selecione a forma de pagamento'}, 400

    if pagamentos:
        pagamentos_validos = []
        for pagamento in pagamentos:
            metodo = pagamento.get('metodo')
            try:
                valor = float(pagamento.get('valor') or 0)
            except (TypeError, ValueError):
                return {'message': f"Valor inválido para pagamento em {metodo or 'forma desconhecida'}"}, 400

            if metodo and valor > 0:
                pagamentos_validos.append({'metodo': metodo, 'valor': valor})
        pagamentos = pagamentos_validos

    valor_fiado = sum(p['valor'] for p in pagamentos if p['metodo'].lower() == 'fiado')

    vendedor = Vendedor.query.get(vendedor_id)
    cliente_id = data.get('cliente_id')
    cliente = Cliente.query.get(cliente_id) if cliente_id else None

    if not vendedor or not vendedor.ativo:
        return {'message': 'Vendedor não encontrado ou inativo'}, 404

    if cliente_id and (not cliente or not cliente.ativo):
        return {'message': 'Cliente não encontrado ou inativo'}, 404

    if (valor_fiado > 0 or (forma_pagamento and forma_pagamento.lower() == 'fiado')) and not cliente:
        return {'message': 'Venda fiado precisa de um cliente válido'}, 400

    vendas = []
    desconto_aplicado = False
    try:
        for item in produtos:
            produto_nome = item.get('produto_nome')
            quantidade = item.get('quantidade')

            if not produto_nome or not quantidade:
                return {'message': 'Produto e quantidade são obrigatórios'}, 400

            try:
                quantidade = int(quantidade)
            except (TypeError, ValueError):
                return {'message': f"Quantidade inválida para o produto '{produto_nome}'"}, 400

            if quantidade <= 0:
                return {'message': f"Quantidade deve ser maior que zero para o produto '{produto_nome}'"}, 400

            print(f"Processando produto: {produto_nome}, Quantidade: {quantidade}")  # Log para depuração

            # Buscar o produto pelo nome
            produto = Produto.query.filter(Produto.produto.ilike(f'%{produto_nome}%')).first()
            if not produto:
                print(f"Produto com nome '{produto_nome}' não encontrado!")  # Log de erro
                return {'message': f"Produto com nome '{produto_nome}' não encontrado"}, 404

            if produto.quantidade < quantidade:
                print(f"Estoque insuficiente para o produto {produto.produto}")  # Log de erro
                return {'message': f"Estoque insuficiente para o produto {produto.produto}"}, 400

            # Atualizar estoque
            produto.quantidade -= quantidade

            # Calcular total da venda e lucro
            total_venda = produto.preco_venda * quantidade
            lucro = (produto.preco_venda - produto.preco_custo) * quantidade

            # Fidelidade: aplicar desconto se houver
            desconto = 0.0
            if cliente and cliente.fidelidade_ativo and not desconto_aplicado:
                desconto = total_venda * 0.05
                total_venda -= desconto
                cliente.fidelidade_ativo = False  # Desativa o desconto após uso
                desconto_aplicado = True

            # Criar a venda
            venda = Venda(
                produto_id=produto.id,
                vendedor_id=vendedor.id,
                quantidade=quantidade,
                total_venda=total_venda,
                lucro=lucro,
                data=datetime.utcnow(),  # Aqui a data está sendo definida
                forma_pagamento=forma_pagamento,
                cliente_id=cliente_id,  # <-- NOVO
                caixa_id=caixa_aberto.id
            )
            vendas.append(venda)
            db.session.add(venda)

        db.session.flush()  # Garante que as vendas estão na sessão
        valor_total = sum(v.total_venda for v in vendas)
        caixa_aberto.total_vendido = (caixa_aberto.total_vendido or 0.0) + valor_total

        if pagamentos:
            valor_pago = sum(p['valor'] for p in pagamentos)
            if valor_pago + 0.009 < valor_total:
                db.session.rollback()
                return {'message': f"Valor pago insuficiente. Total: R${valor_total:.2f}, informado: R${valor_pago:.2f}"}, 400

        # Fidelidade: acumular crédito e ativar desconto se necessário
        if cliente:
            valor_gasto = valor_total
            cliente.fidelidade_credito += valor_gasto
            while cliente.fidelidade_credito >= 100:
                cliente.fidelidade_credito -= 100
                cliente.fidelidade_ativo = True  # Ativa desconto para próxima compra

        # Criar conta a receber se a venda for no fiado
        if cliente and (valor_fiado > 0 or (forma_pagamento and forma_pagamento.lower() == 'fiado')):
            valor_total_fiado = valor_fiado if valor_fiado > 0 else valor_total
            valor_total_fiado = min(valor_total_fiado, valor_total)
            data_vencimento = datetime.now() + timedelta(days=30)  # Vencimento em 30 dias

            conta_receber = ContaReceber(
                cliente_id=cliente.id,
                venda_id=vendas[0].id,
                valor=valor_total_fiado,
                data_vencimento=data_vencimento.date(),
                status='Pendente'
            )
            db.session.add(conta_receber)

        db.session.commit()
        print("Vendas realizadas com sucesso:", vendas)  # Log para depuração
        return {
            'message': 'Venda realizada com sucesso!',
            'valor_total': valor_total,
            'troco': data.get('troco', 0),
            'caixa_id': caixa_aberto.id,
            'total_caixa': caixa_aberto.total_vendido
        }, 201
    except Exception as e:
        db.session.rollback()
        print(f"Erro ao realizar venda: {str(e)}")  # Log de erro
        return {'message': f"Erro ao realizar venda: {str(e)}"}, 500

def relatorio():
    vendas = Venda.query.all()
    relatorio = []
    for v in vendas:
        relatorio.append({
            'id': v.id,
            'produto': v.produto.produto,  # Nome do produto
            'vendedor': v.vendedor.nome,  # Nome do vendedor
            'quantidade': v.quantidade,
            'data': v.data.strftime('%d/%m/%Y %H:%M'),
            'total_venda': v.total_venda,
            'lucro': v.lucro,
            'forma_pagamento': v.forma_pagamento,
            'caixa_id': v.caixa_id
        })
    
    total = sum(v['total_venda'] for v in relatorio)
    lucro_total = sum(v['lucro'] for v in relatorio)
    
    print("Relatório gerado:", relatorio)  # Log para depuração
    return {
        'total_vendas': total,
        'lucro_total': lucro_total,
        'vendas': relatorio
    }

def vendas_diarias():
    hoje = date.today()
    vendas = Venda.query.filter(Venda.data >= datetime(hoje.year, hoje.month, hoje.day)).all()

    total_vendas = sum(v.total_venda for v in vendas)
    lucro_total = sum(v.lucro for v in vendas)

    formas_pagamento = {}
    for v in vendas:
        formas_pagamento[v.forma_pagamento] = formas_pagamento.get(v.forma_pagamento, 0) + v.total_venda

    return {
        'total_vendas': total_vendas,
        'lucro_total': lucro_total,
        'formas_pagamento': formas_pagamento
    }

def abrir_caixa():
    caixa_aberto = Caixa.query.filter_by(data_fechamento=None).first()
    if caixa_aberto:
        return {'message': 'Já existe um caixa aberto!'}, 400

    try:
        novo_caixa = Caixa(data_abertura=datetime.utcnow(), total_vendido=0.0)
        db.session.add(novo_caixa)
        db.session.commit()
        print("Caixa aberto com sucesso!")  # Log para depuração
        return {'message': 'Caixa aberto com sucesso!', 'caixa': _caixa_para_dict(novo_caixa, incluir_vendas=True)}
    except Exception as e:
        db.session.rollback()
        print(f"Erro ao abrir caixa: {str(e)}")  # Log de erro
        return {'message': f"Erro ao abrir caixa: {str(e)}"}, 500

def fechar_caixa():
    caixa_aberto = Caixa.query.filter_by(data_fechamento=None).first()
    if not caixa_aberto:
        return {'message': 'Nenhum caixa aberto encontrado!'}, 400

    try:
        caixa_aberto.total_vendido = sum(v.total_venda for v in Venda.query.filter_by(caixa_id=caixa_aberto.id).all())
        caixa_aberto.data_fechamento = datetime.utcnow()
        db.session.commit()
        print("Caixa fechado com sucesso!")  # Log para depuração
        return {'message': 'Caixa fechado com sucesso!', 'caixa': _caixa_para_dict(caixa_aberto, incluir_vendas=True)}
    except Exception as e:
        db.session.rollback()
        print(f"Erro ao fechar caixa: {str(e)}")  # Log de erro
        return {'message': f"Erro ao fechar caixa: {str(e)}"}, 500

def status_caixa():
    caixa_aberto = Caixa.query.filter_by(data_fechamento=None).first()
    if caixa_aberto:
        return _caixa_para_dict(caixa_aberto, incluir_vendas=True)
    ultimo_caixa = Caixa.query.order_by(Caixa.data_abertura.desc()).first()
    result = {'status': 'Fechado'}
    if ultimo_caixa:
        result['ultimo_caixa'] = _caixa_para_dict(ultimo_caixa, incluir_vendas=True)
    return result

def vendas_por_caixa(caixa_id):
    caixa = Caixa.query.get(caixa_id)
    if not caixa:
        return {'message': 'Caixa nÃ£o encontrado'}, 404
    return _caixa_para_dict(caixa, incluir_vendas=True)

def historico_caixas():
    caixas = Caixa.query.order_by(Caixa.data_abertura.desc()).all()
    return [_caixa_para_dict(caixa) for caixa in caixas]

def relatorio_por_periodo(inicio, fim):
    try:
        # Log para depuração
        print(f"Gerando relatório para o período: {inicio} a {fim}")

        # Converter as datas de string para datetime
        inicio_date = datetime.strptime(inicio, '%Y-%m-%d')
        fim_date = datetime.strptime(fim, '%Y-%m-%d')

        # Ajustar o fim_date para incluir o final do dia
        fim_date = fim_date.replace(hour=23, minute=59, second=59)

        # Log para depuração
        print(f"Datas convertidas: início={inicio_date}, fim={fim_date}")

        # Filtrar vendas no intervalo de datas
        vendas = Venda.query.filter(Venda.data >= inicio_date, Venda.data <= fim_date).all()

        # Log para depuração
        print(f"Vendas encontradas: {len(vendas)}")

        # Calcular total de vendas e lucro
        total_vendas = sum(v.total_venda for v in vendas)
        lucro_total = sum(v.lucro for v in vendas)

        # Criar o relatório detalhado
        relatorio = [
            {
                'id': v.id,
                'produto': v.produto.produto,
                'vendedor': v.vendedor.nome,
                'quantidade': v.quantidade,
                'data': v.data.strftime('%d/%m/%Y %H:%M'),
                'total_venda': v.total_venda,
                'lucro': v.lucro,
                'forma_pagamento': v.forma_pagamento
            }
            for v in vendas
        ]

        return {
            'total_vendas': total_vendas,
            'lucro_total': lucro_total,
            'vendas': relatorio
        }
    except ValueError as ve:
        print(f"Erro de conversão de datas: {ve}")
        return {'error': 'Formato de data inválido. Use o formato YYYY-MM-DD.'}
    except Exception as e:
        print(f"Erro ao gerar relatório: {e}")
        return {'error': str(e)}

def relatorio_por_vendedor(vendedor_id):
    try:
        vendas = Venda.query.filter_by(vendedor_id=vendedor_id).all()
        total_vendas = sum(v.total_venda for v in vendas)
        lucro_total = sum(v.lucro for v in vendas)

        relatorio = [
            {
                'id': v.id,
                'produto': v.produto.produto,
                'quantidade': v.quantidade,
                'data': v.data.strftime('%d/%m/%Y %H:%M'),
                'total_venda': v.total_venda,
                'lucro': v.lucro,
                'forma_pagamento': v.forma_pagamento
            }
            for v in vendas
        ]

        return {
            'total_vendas': total_vendas,
            'lucro_total': lucro_total,
            'vendas': relatorio
        }
    except Exception as e:
        return {'error': str(e)}

def relatorio_por_produto():
    try:
        produtos = Produto.query.all()
        relatorio = []

        for produto in produtos:
            vendas = Venda.query.filter_by(produto_id=produto.id).all()
            quantidade_total = sum(v.quantidade for v in vendas)
            total_vendas = sum(v.total_venda for v in vendas)
            lucro_total = sum(v.lucro for v in vendas)

            relatorio.append({
                'produto': produto.produto,
                'quantidade_total': quantidade_total,
                'total_vendas': total_vendas,
                'lucro_total': lucro_total
            })

        return relatorio
    except Exception as e:
        return {'error': str(e)}

def relatorio_por_cliente(cliente_id):
    try:
        vendas = Venda.query.filter_by(cliente_id=cliente_id).all()
        total_vendas = sum(v.total_venda for v in vendas)
        lucro_total = sum(v.lucro for v in vendas)

        relatorio = [
            {
                'id': v.id,
                'produto': v.produto.produto,
                'quantidade': v.quantidade,
                'data': v.data.strftime('%d/%m/%Y %H:%M'),
                'total_venda': v.total_venda,
                'lucro': v.lucro,
                'forma_pagamento': v.forma_pagamento
            }
            for v in vendas
        ]

        return {
            'total_vendas': total_vendas,
            'lucro_total': lucro_total,
            'vendas': relatorio
        }
    except Exception as e:
        return {'error': str(e)}


def ranking_vendedores_por_mes(year=None, month=None):
    """Retorna ranking de vendedores por quantidade vendida no mês especificado.
    Se year ou month não forem fornecidos, usa o mês atual.
    Retorna dict com 'ranking' (lista de vendedores ordenada) e 'vendedor_do_mes' (o topo, ou None).
    """
    try:
        hoje = datetime.utcnow()
        if year is None or month is None:
            year = hoje.year
            month = hoje.month

        inicio = datetime(year, month, 1)
        # calcular fim do mês: próximo mês menos 1 segundo
        if month == 12:
            fim = datetime(year + 1, 1, 1)
        else:
            fim = datetime(year, month + 1, 1)

        # Usar outer join para incluir vendedores sem vendas (quantidade 0)
        query = db.session.query(
            Vendedor.id.label('vendedor_id'),
            Vendedor.nome.label('vendedor_nome'),
            func.coalesce(func.sum(Venda.quantidade), 0).label('quantidade_total'),
            func.coalesce(func.sum(Venda.total_venda), 0.0).label('valor_total')
        ).outerjoin(Venda, and_(Venda.vendedor_id == Vendedor.id, Venda.data >= inicio, Venda.data < fim))

        query = query.group_by(Vendedor.id).order_by(func.coalesce(func.sum(Venda.quantidade), 0).desc())

        results = query.all()

        ranking = []
        for row in results:
            ranking.append({
                'vendedor_id': row.vendedor_id,
                'vendedor_nome': row.vendedor_nome,
                'quantidade_total': int(row.quantidade_total),
                'valor_total': float(row.valor_total)
            })

        vendedor_do_mes = ranking[0] if ranking and ranking[0]['quantidade_total'] > 0 else None

        return {
            'year': year,
            'month': month,
            'ranking': ranking,
            'vendedor_do_mes': vendedor_do_mes
        }
    except Exception as e:
        print(f"Erro ao calcular ranking de vendedores: {e}")
        return {'error': str(e)}
