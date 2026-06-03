from flask import Blueprint, request, jsonify
from models.models_adega import db, Categoria

categorias_bp = Blueprint('categorias', __name__)

@categorias_bp.route('/cadastrar', methods=['POST'])
def cadastrar_categoria():
    data = request.json
    if not data or not data.get('nome'):
        return jsonify({'message': 'Nome da categoria é obrigatório!'}), 400

    nome = data['nome'].strip()
    if Categoria.query.filter(Categoria.nome.ilike(nome)).first():
        return jsonify({'message': 'Categoria já cadastrada!'}), 400

    try:
        nova_categoria = Categoria(nome=nome)
        db.session.add(nova_categoria)
        db.session.commit()
        return jsonify({'message': 'Categoria cadastrada com sucesso!'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erro ao cadastrar categoria: {str(e)}'}), 500

@categorias_bp.route('/listar', methods=['GET'])
def listar_categorias():
    categorias = Categoria.query.all()
    categorias_list = [{'id': c.id, 'nome': c.nome} for c in categorias]
    return jsonify(categorias_list)

@categorias_bp.route('/buscar', methods=['GET'])
def buscar_por_nome():
    nome = request.args.get('nome', '')
    if not nome:
        return jsonify([]), 200

    categorias = Categoria.query.filter(Categoria.nome.ilike(f'%{nome}%')).all()
    categorias_list = [{'id': c.id, 'nome': c.nome} for c in categorias]
    return jsonify(categorias_list), 200

@categorias_bp.route('/<int:categoria_id>', methods=['PUT'])
def editar_categoria(categoria_id):
    data = request.json
    if not data or not data.get('nome'):
        return jsonify({'message': 'Nome da categoria é obrigatório!'}), 400

    categoria = Categoria.query.get(categoria_id)
    if not categoria:
        return jsonify({'message': 'Categoria não encontrada!'}), 404

    nome = data['nome'].strip()
    categoria_com_nome = Categoria.query.filter(
        Categoria.nome.ilike(nome),
        Categoria.id != categoria_id
    ).first()
    if categoria_com_nome:
        return jsonify({'message': 'Categoria já cadastrada!'}), 400

    try:
        categoria.nome = nome
        db.session.commit()
        return jsonify({'message': 'Categoria atualizada com sucesso!'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erro ao atualizar categoria: {str(e)}'}), 500

@categorias_bp.route('/<int:categoria_id>', methods=['DELETE'])
def remover_categoria(categoria_id):
    categoria = Categoria.query.get(categoria_id)
    if not categoria:
        return jsonify({'message': 'Categoria não encontrada!'}), 404

    if categoria.produtos:
        return jsonify({'message': 'Esta categoria possui produtos cadastrados. Remova ou edite os produtos antes de excluir.'}), 400

    try:
        db.session.delete(categoria)
        db.session.commit()
        return jsonify({'message': 'Categoria removida com sucesso!'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erro ao remover categoria: {str(e)}'}), 500
