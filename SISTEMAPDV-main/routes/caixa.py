from flask import Blueprint, jsonify
from controllers.vendas_controller import (
    abrir_caixa,
    fechar_caixa,
    historico_caixas,
    status_caixa,
    vendas_por_caixa,
)

caixa_bp = Blueprint('caixa', __name__)

@caixa_bp.route('/abrir', methods=['POST'])
def abrir():
    result = abrir_caixa()
    if isinstance(result, tuple):  # Verifica se há um status code
        return jsonify(result[0]), result[1]
    return jsonify(result)

@caixa_bp.route('/fechar', methods=['POST'])
def fechar():
    result = fechar_caixa()
    if isinstance(result, tuple):  # Verifica se há um status code
        return jsonify(result[0]), result[1]
    return jsonify(result)

@caixa_bp.route('/status', methods=['GET'])
def status():
    result = status_caixa()
    return jsonify(result)

@caixa_bp.route('/historico', methods=['GET'])
def historico():
    return jsonify(historico_caixas())

@caixa_bp.route('/<int:caixa_id>/vendas', methods=['GET'])
def vendas(caixa_id):
    result = vendas_por_caixa(caixa_id)
    if isinstance(result, tuple):
        return jsonify(result[0]), result[1]
    return jsonify(result)
