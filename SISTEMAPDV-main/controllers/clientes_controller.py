from models.models_adega import Cliente, db
from datetime import datetime

def cadastrar_cliente(data):
    if not data.get('nome') or not data.get('cpf') or not data.get('data_nascimento') or not data.get('email'):
        return {'message': 'Nome, CPF, data de nascimento e email são obrigatórios!'}, 400

    # Verificar se o CPF ou email já está cadastrado
    if Cliente.query.filter_by(cpf=data['cpf']).first():
        return {'message': 'CPF já cadastrado!'}, 400
    if Cliente.query.filter_by(email=data['email']).first():
        return {'message': 'Email já cadastrado!'}, 400

    try:
        cliente = Cliente(
            nome=data['nome'],
            cpf=data['cpf'],
            data_nascimento=datetime.strptime(data['data_nascimento'], '%Y-%m-%d').date(),
            telefone=data.get('telefone'),
            email=data['email'],
            ativo=data.get('ativo', True)
        )
        db.session.add(cliente)
        db.session.commit()
        return {'message': 'Cliente cadastrado com sucesso!'}, 201
    except Exception as e:
        db.session.rollback()
        return {'message': f'Erro ao cadastrar cliente: {str(e)}'}, 500

def listar_clientes():
    clientes = Cliente.query.all()
    return [
        {
            'id': c.id,
            'nome': c.nome,
            'cpf': c.cpf,
            'data_nascimento': c.data_nascimento.strftime('%Y-%m-%d'),
            'telefone': c.telefone,
            'email': c.email,
            'ativo': c.ativo,
            'fidelidade_credito': c.fidelidade_credito,
            'fidelidade_ativo': c.fidelidade_ativo
        }
        for c in clientes
    ]

def atualizar_cliente(cliente_id, data):
    cliente = Cliente.query.get(cliente_id)
    if not cliente:
        return {'message': 'Cliente não encontrado!'}, 404

    cpf = data.get('cpf')
    email = data.get('email')

    if cpf:
        cliente_com_cpf = Cliente.query.filter(
            Cliente.cpf == cpf,
            Cliente.id != cliente_id
        ).first()
        if cliente_com_cpf:
            return {'message': 'CPF já cadastrado para outro cliente!'}, 400

    if email:
        cliente_com_email = Cliente.query.filter(
            Cliente.email == email,
            Cliente.id != cliente_id
        ).first()
        if cliente_com_email:
            return {'message': 'Email já cadastrado para outro cliente!'}, 400

    try:
        cliente.nome = data.get('nome', cliente.nome)
        cliente.cpf = cpf or cliente.cpf
        if data.get('data_nascimento'):
            cliente.data_nascimento = datetime.strptime(data['data_nascimento'], '%Y-%m-%d').date()
        cliente.telefone = data.get('telefone', cliente.telefone)
        cliente.email = email or cliente.email
        cliente.ativo = data.get('ativo', cliente.ativo)
        db.session.commit()
        return {'message': 'Cliente atualizado com sucesso!'}, 200
    except ValueError:
        db.session.rollback()
        return {'message': 'Data de nascimento inválida. Use o formato YYYY-MM-DD.'}, 400
    except Exception as e:
        db.session.rollback()
        return {'message': f'Erro ao atualizar cliente: {str(e)}'}, 500

def deletar_cliente(cliente_id):
    cliente = Cliente.query.get(cliente_id)
    if not cliente:
        return {'message': 'Cliente não encontrado!'}, 404

    if cliente.vendas or cliente.contas_receber:
        return {'message': 'Este cliente possui vendas ou contas registradas. Use Inativar para preservar o historico.'}, 400

    try:
        db.session.delete(cliente)
        db.session.commit()
        return {'message': 'Cliente deletado com sucesso!'}, 200
    except Exception as e:
        db.session.rollback()
        return {'message': f'Erro ao deletar cliente: {str(e)}'}, 500
