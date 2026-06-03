from flask import Blueprint, render_template, request, jsonify
from models import db
from models.models_adega import ContaReceber, Cliente, Venda
from datetime import datetime, timedelta

contas_receber_bp = Blueprint('contas_receber', __name__)

@contas_receber_bp.route('/')
@contas_receber_bp.route('/contas_receber')
def listar_contas_receber():
    """Retorna página com todas as contas a receber pendentes"""
    contas = ContaReceber.query.filter_by(status='Pendente').all()
    return render_template('contas_receber.html', contas=contas, now=datetime.now().date())

@contas_receber_bp.route('/api', methods=['GET'])
@contas_receber_bp.route('/contas_receber/api', methods=['GET'])
def api_listar_contas():
    """API para retornar contas a receber em JSON"""
    status_filter = request.args.get('status', 'Pendente')
    contas = ContaReceber.query.filter_by(status=status_filter).all()
    
    contas_data = [{
        'id': c.id,
        'cliente_nome': c.cliente.nome if c.cliente else 'Cliente não encontrado',
        'cliente_telefone': c.cliente.telefone if c.cliente and c.cliente.telefone else 'N/A',
        'valor': f"{c.valor:.2f}",
        'data_vencimento': c.data_vencimento.strftime('%d/%m/%Y'),
        'status': c.status,
        'dias_atraso': (datetime.now().date() - c.data_vencimento).days if c.data_vencimento < datetime.now().date() else 0
    } for c in contas]
    
    return jsonify(contas_data)

@contas_receber_bp.route('/<int:id>/pagar', methods=['POST'])
@contas_receber_bp.route('/contas_receber/<int:id>/pagar', methods=['POST'])
def marcar_paga(id):
    """Marca uma conta como paga"""
    conta = ContaReceber.query.get(id)
    if not conta:
        return jsonify({'erro': 'Conta não encontrada'}), 404
    
    conta.status = 'Paga'
    db.session.commit()
    return jsonify({'sucesso': True, 'mensagem': 'Conta marcada como paga'})

@contas_receber_bp.route('/<int:id>/cancelar', methods=['POST'])
@contas_receber_bp.route('/contas_receber/<int:id>/cancelar', methods=['POST'])
def cancelar_conta(id):
    """Cancela uma conta a receber"""
    conta = ContaReceber.query.get(id)
    if not conta:
        return jsonify({'erro': 'Conta não encontrada'}), 404
    
    conta.status = 'Cancelada'
    db.session.commit()
    return jsonify({'sucesso': True, 'mensagem': 'Conta cancelada'})

@contas_receber_bp.route('/resumo/api', methods=['GET'])
@contas_receber_bp.route('/contas_receber/resumo/api', methods=['GET'])
def api_resumo_contas():
    """Retorna resumo de contas a receber"""
    pendentes = ContaReceber.query.filter_by(status='Pendente').all()
    vencidas = [c for c in pendentes if c.data_vencimento < datetime.now().date()]
    
    total_pendente = sum(c.valor for c in pendentes)
    total_vencido = sum(c.valor for c in vencidas)
    
    return jsonify({
        'total_pendente': f"{total_pendente:.2f}",
        'total_vencido': f"{total_vencido:.2f}",
        'quantidade_pendente': len(pendentes),
        'quantidade_vencida': len(vencidas)
    })
