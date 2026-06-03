from flask import Blueprint, render_template, jsonify
from models.models_adega import Cliente
from sqlalchemy import func
from datetime import datetime

aniversariantes_bp = Blueprint('aniversariantes', __name__)

MESES = {
    1: 'janeiro',
    2: 'fevereiro',
    3: 'marco',
    4: 'abril',
    5: 'maio',
    6: 'junho',
    7: 'julho',
    8: 'agosto',
    9: 'setembro',
    10: 'outubro',
    11: 'novembro',
    12: 'dezembro',
}


def buscar_aniversariantes_do_mes(mes):
    mes_formatado = f'{mes:02d}'

    return Cliente.query.filter(
        func.strftime('%m', Cliente.data_nascimento) == mes_formatado
    ).order_by(
        func.strftime('%d', Cliente.data_nascimento),
        Cliente.nome
    ).all()


@aniversariantes_bp.route('/clientes/aniversariantes')
def listar_aniversariantes():
    """Página com clientes aniversariantes do mês"""
    mes_atual = datetime.now().month
    clientes = buscar_aniversariantes_do_mes(mes_atual)

    return render_template(
        'aniversariantes.html',
        clientes=clientes,
        mes_atual=mes_atual,
        mes_nome=MESES[mes_atual]
    )

@aniversariantes_bp.route('/clientes/aniversariantes/api', methods=['GET'])
def api_aniversariantes():
    """API para retornar aniversariantes em JSON"""
    mes_atual = datetime.now().month
    clientes = buscar_aniversariantes_do_mes(mes_atual)
    
    clientes_data = [{
        'id': c.id,
        'nome': c.nome,
        'dia_aniversario': c.data_nascimento.strftime('%d'),
        'mes': c.data_nascimento.strftime('%B'),
        'telefone': c.telefone or 'N/A',
        'email': c.email or 'N/A',
        'cpf': c.cpf
    } for c in clientes]
    
    return jsonify(clientes_data)
