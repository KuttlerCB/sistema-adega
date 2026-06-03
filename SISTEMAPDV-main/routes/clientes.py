from flask import Blueprint, request, jsonify
from controllers.clientes_controller import (
    cadastrar_cliente,
    listar_clientes,
    atualizar_cliente,
    deletar_cliente
)

clientes_bp = Blueprint('clientes', __name__)

@clientes_bp.route('/cadastrar', methods=['POST'])
def cadastrar():
    data = request.json
    if not data:
        return jsonify({'message': 'Dados não fornecidos!'}), 400

    result, status_code = cadastrar_cliente(data)
    return jsonify(result), status_code

@clientes_bp.route('/listar', methods=['GET'])
def listar():
    return jsonify(listar_clientes()), 200

@clientes_bp.route('/<int:cliente_id>', methods=['PUT'])
def atualizar(cliente_id):
    data = request.json
    if not data:
        return jsonify({'message': 'Dados não fornecidos!'}), 400

    result, status_code = atualizar_cliente(cliente_id, data)
    return jsonify(result), status_code

@clientes_bp.route('/<int:cliente_id>', methods=['DELETE'])
def deletar(cliente_id):
    result, status_code = deletar_cliente(cliente_id)
    return jsonify(result), status_code
