from flask import Flask, render_template
from flask_cors import CORS
from models import db
from sqlalchemy import text
from models.models_adega import Produto, Venda, Vendedor, Categoria, Cliente, ContaReceber, Caixa  # Removido Marca
from routes.produtos import produtos_bp
from routes.vendas import vendas_bp
from routes.vendedores import vendedores_bp
from routes.categorias import categorias_bp
from routes.caixa import caixa_bp
from routes.home import home_bp
from routes.relatorios import relatorios_bp
from routes.clientes import clientes_bp
from routes.fornecedores import fornecedores_bp
from routes.lotes import lotes_bp
from routes.contas_pagar import contas_pagar_bp
from routes.promocoes import promocoes_bp
from routes.contas_receber_fiado import contas_receber_bp
from routes.aniversariantes import aniversariantes_bp

def ensure_database_schema():
    """Aplica ajustes pequenos no SQLite existente sem apagar dados."""
    with db.engine.connect() as conn:
        venda_columns = {row[1] for row in conn.execute(text("PRAGMA table_info(venda)"))}
        caixa_columns = {row[1] for row in conn.execute(text("PRAGMA table_info(caixa)"))}
        cliente_columns = {row[1] for row in conn.execute(text("PRAGMA table_info(cliente)"))}

        if 'caixa_id' not in venda_columns:
            conn.execute(text("ALTER TABLE venda ADD COLUMN caixa_id INTEGER"))

        if 'total_vendido' not in caixa_columns:
            conn.execute(text("ALTER TABLE caixa ADD COLUMN total_vendido FLOAT DEFAULT 0.0"))

        if 'ativo' not in cliente_columns:
            conn.execute(text("ALTER TABLE cliente ADD COLUMN ativo BOOLEAN DEFAULT 1"))

        conn.commit()

def create_app():
    app = Flask(__name__, static_folder='static', template_folder='templates')
    
    # Configuração básica
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SECRET_KEY'] = 'sua_chave_secreta_aqui'
    
    # Habilitar CORS
    CORS(app)

    # Inicializa o banco de dados
    db.init_app(app)

    # Registrar blueprints
    app.register_blueprint(home_bp)
    app.register_blueprint(produtos_bp, url_prefix='/produtos')
    app.register_blueprint(vendas_bp, url_prefix='/vendas')
    app.register_blueprint(vendedores_bp, url_prefix='/vendedores')
    app.register_blueprint(categorias_bp, url_prefix='/categorias')
    app.register_blueprint(caixa_bp, url_prefix='/caixa')
    app.register_blueprint(relatorios_bp, url_prefix='/relatorios')
    app.register_blueprint(clientes_bp, url_prefix='/clientes')
    app.register_blueprint(fornecedores_bp, url_prefix='/fornecedores')
    app.register_blueprint(lotes_bp, url_prefix='/lotes')
    app.register_blueprint(contas_pagar_bp, url_prefix='/contas_pagar')
    app.register_blueprint(promocoes_bp, url_prefix='/promocoes')
    app.register_blueprint(contas_receber_bp, url_prefix='/contas_receber')
    app.register_blueprint(aniversariantes_bp, url_prefix='/aniversariantes')

    @app.route('/index')
    def index():
        return render_template('index.html')

    @app.route('/fornecedores')
    def fornecedores_page():
        return render_template('fornecedores.html')

    @app.route('/lotes')
    def lotes_page():
        from models.models_adega import Produto
        produtos = Produto.query.all()
        return render_template('lotes.html', produtos=produtos)

    with app.app_context():
        db.create_all()
        ensure_database_schema()

    return app

if __name__ == '__main__':
    app = create_app()

    # Criar as tabelas do banco na primeira execução
    app.run(debug=True)
