
package DAO;

import model.Pedido;
import util.Conexao;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.ArrayList;
import java.util.Map;
import java.util.HashMap;
import java.math.BigDecimal;

public class PedidoDAO {

    // CADASTRAR PEDIDO
    public int cadastrar(Pedido p)
            throws ClassNotFoundException, SQLException {

        String sql = "INSERT INTO pedido "
                + "(nome, quantidade, preco, dataPedido, status, observacao, "
                + "descricao, usuario_id, codigo_compra, endereco_cep, "
                + "endereco_rua, endereco_numero, endereco_bairro, "
                + "endereco_cidade, endereco_estado, endereco_complemento) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(
                     sql, java.sql.Statement.RETURN_GENERATED_KEYS)) {

            LocalDate data = p.getDataPedido() == null
                    ? LocalDate.now() : p.getDataPedido();

            comando.setString(1, p.getNome());
            comando.setInt(2, p.getQuantidade());
            comando.setBigDecimal(3, p.getPreco());
            comando.setDate(4, java.sql.Date.valueOf(data));
            comando.setString(5,
                    p.getStatus() == null ? "Pendente" : p.getStatus());
            comando.setString(6,
                    p.getObservacao() == null ? "Sem observações" : p.getObservacao());
            comando.setString(7, p.getDescricao());
            comando.setInt(8, p.getUsuarioId());
            comando.setString(9, p.getCodigoCompra());

            preencherEndereco(comando, p, 10);

            comando.executeUpdate();

            try (ResultSet rs = comando.getGeneratedKeys()) {
                if (rs.next()) {
                    int idGerado = rs.getInt(1);
                    p.setId(idGerado);
                    return idGerado;
                }
            }
        }

        throw new SQLException("Não foi possível obter o ID do pedido.");
    }

    // CADASTRAR PEDIDO UTILIZANDO CONEXÃO EXTERNA
    public int cadastrar(Connection con, Pedido p)
            throws SQLException {

        String sql = "INSERT INTO pedido "
                + "(nome, quantidade, preco, dataPedido, status, observacao, "
                + "descricao, usuario_id, codigo_compra, endereco_cep, "
                + "endereco_rua, endereco_numero, endereco_bairro, "
                + "endereco_cidade, endereco_estado, endereco_complemento) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (PreparedStatement comando = con.prepareStatement(
                sql, java.sql.Statement.RETURN_GENERATED_KEYS)) {

            LocalDate data = p.getDataPedido() == null
                    ? LocalDate.now() : p.getDataPedido();

            comando.setString(1, p.getNome());
            comando.setInt(2, p.getQuantidade());
            comando.setBigDecimal(3, p.getPreco());
            comando.setDate(4, java.sql.Date.valueOf(data));
            comando.setString(5, p.getStatus());
            comando.setString(6, p.getObservacao());
            comando.setString(7, p.getDescricao());
            comando.setInt(8, p.getUsuarioId());
            comando.setString(9, p.getCodigoCompra());

            preencherEndereco(comando, p, 10);

            comando.executeUpdate();

            try (ResultSet rs = comando.getGeneratedKeys()) {
                if (rs.next()) {
                    int id = rs.getInt(1);
                    p.setId(id);
                    return id;
                }
            }
        }

        throw new SQLException("Não foi possível cadastrar o pedido.");
    }

    // PREENCHER OS CAMPOS DO ENDEREÇO NO INSERT
    private void preencherEndereco(
            PreparedStatement comando, Pedido p, int inicio)
            throws SQLException {

        comando.setString(inicio, p.getEnderecoCep());
        comando.setString(inicio + 1, p.getEnderecoRua());
        comando.setString(inicio + 2, p.getEnderecoNumero());
        comando.setString(inicio + 3, p.getEnderecoBairro());
        comando.setString(inicio + 4, p.getEnderecoCidade());
        comando.setString(inicio + 5, p.getEnderecoEstado());
        comando.setString(inicio + 6, p.getEnderecoComplemento());
    }

    // RECUPERAR OS DADOS DO ENDEREÇO
    private void carregarEndereco(ResultSet rs, Pedido p)
            throws SQLException {

        p.setEnderecoCep(rs.getString("endereco_cep"));
        p.setEnderecoRua(rs.getString("endereco_rua"));
        p.setEnderecoNumero(rs.getString("endereco_numero"));
        p.setEnderecoBairro(rs.getString("endereco_bairro"));
        p.setEnderecoCidade(rs.getString("endereco_cidade"));
        p.setEnderecoEstado(rs.getString("endereco_estado"));
        p.setEnderecoComplemento(rs.getString("endereco_complemento"));
    }

    // DELETAR PEDIDO
    public void Deletar(int id)
            throws ClassNotFoundException, SQLException {

        String sql = "DELETE FROM pedido WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setInt(1, id);
            comando.executeUpdate();
        }
    }

    // ATUALIZAR PEDIDO
    public void atualizar(Pedido p)
            throws ClassNotFoundException, SQLException {

        String sql = "UPDATE pedido SET nome = ?, quantidade = ?, preco = ?, "
                + "status = ?, observacao = ?, descricao = ? WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setString(1, p.getNome());
            comando.setInt(2, p.getQuantidade());
            comando.setBigDecimal(3, p.getPreco());
            comando.setString(4, p.getStatus());
            comando.setString(5, p.getObservacao());
            comando.setString(6, p.getDescricao());
            comando.setInt(7, p.getId());

            comando.executeUpdate();
        }
    }

    // CONSULTAR PEDIDO POR ID
    public Pedido consultarById(Pedido p)
            throws ClassNotFoundException, SQLException {

        String sql = "SELECT * FROM pedido WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setInt(1, p.getId());

            try (ResultSet rs = comando.executeQuery()) {

                if (rs.next()) {
                    Pedido ped = new Pedido();

                    ped.setId(rs.getInt("id"));
                    ped.setNome(rs.getString("nome"));
                    ped.setQuantidade(rs.getInt("quantidade"));
                    ped.setPreco(rs.getBigDecimal("preco"));

                    java.sql.Date data = rs.getDate("dataPedido");
                    ped.setDataPedido(
                            data == null ? null : data.toLocalDate()
                    );

                    ped.setStatus(rs.getString("status"));
                    ped.setObservacao(rs.getString("observacao"));
                    ped.setDescricao(rs.getString("descricao"));
                    ped.setUsuarioId(rs.getInt("usuario_id"));
                    ped.setCodigoCompra(rs.getString("codigo_compra"));

                    carregarEndereco(rs, ped);

                    return ped;
                }
            }
        }

        return null;
    }

    // LISTAR PEDIDOS DO USUÁRIO
    public List<Pedido> listarPorUsuario(int usuarioId)
            throws ClassNotFoundException, SQLException {

        List<Pedido> pedidos = new ArrayList<>();

        String sql = "SELECT * FROM pedido "
                + "WHERE usuario_id = ? ORDER BY dataPedido DESC";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setInt(1, usuarioId);

            try (ResultSet rs = comando.executeQuery()) {

                while (rs.next()) {
                    Pedido p = new Pedido();

                    p.setId(rs.getInt("id"));
                    p.setNome(rs.getString("nome"));
                    p.setQuantidade(rs.getInt("quantidade"));
                    p.setPreco(rs.getBigDecimal("preco"));

                    java.sql.Date data = rs.getDate("dataPedido");
                    p.setDataPedido(
                            data == null ? null : data.toLocalDate()
                    );

                    p.setStatus(rs.getString("status"));
                    p.setObservacao(rs.getString("observacao"));
                    p.setDescricao(rs.getString("descricao"));
                    p.setUsuarioId(rs.getInt("usuario_id"));
                    p.setCodigoCompra(rs.getString("codigo_compra"));

                    carregarEndereco(rs, p);

                    pedidos.add(p);
                }
            }
        }

        return pedidos;
    }

    // LISTAR TOTAIS DE PAGAMENTO POR USUÁRIO
    public Map<String, BigDecimal> listarTotaisPagamentoPorUsuario(int usuarioId)
            throws ClassNotFoundException, SQLException {

        Map<String, BigDecimal> totais = new HashMap<>();

        String sql = "SELECT p.codigo_compra, pg.valor "
                + "FROM pagamento pg "
                + "INNER JOIN pedido p ON p.id = pg.pedido_id "
                + "WHERE p.usuario_id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setInt(1, usuarioId);

            try (ResultSet rs = comando.executeQuery()) {
                while (rs.next()) {
                    totais.put(
                            rs.getString("codigo_compra"),
                            rs.getBigDecimal("valor")
                    );
                }
            }
        }

        return totais;
    }

    // RELATÓRIO DE VENDAS
    public List<Map<String, Object>> listarRelatorioVendas()
            throws ClassNotFoundException, SQLException {

        List<Map<String, Object>> vendas = new ArrayList<>();

        String sql =
                "SELECT c.codigo_compra, c.primeiro_pedido_id, c.data_pedido, "
                + "c.itens, c.status_pedido, c.observacoes, "
                + "u.nome AS cliente, "
                + "pg.valor, pg.forma_pagamento, pg.momento_pagamento, "
                + "pg.status_pagamento, pg.data_pagamento, "
                + "CASE "
                + "WHEN c.pedido_cancelado = 1 "
                + "OR LOWER(COALESCE(pg.status_pagamento, '')) LIKE '%cancel%' "
                + "THEN 'Cancelado' "
                + "WHEN pg.status_pagamento IS NOT NULL "
                + "THEN pg.status_pagamento "
                + "ELSE c.status_pedido "
                + "END AS status_final "
                + "FROM ( "
                + "SELECT "
                + "COALESCE(NULLIF(p.codigo_compra, ''), CONCAT('PED-', p.id)) AS codigo_compra, "
                + "MIN(p.id) AS primeiro_pedido_id, "
                + "MAX(p.usuario_id) AS usuario_id, "
                + "MAX(p.dataPedido) AS data_pedido, "
                + "GROUP_CONCAT(CONCAT(p.nome, ' (', p.quantidade, 'x) ') "
                + "ORDER BY p.id SEPARATOR ', ') AS itens, "
                + "GROUP_CONCAT(DISTINCT p.status SEPARATOR ', ') AS status_pedido, "
                + "GROUP_CONCAT(DISTINCT p.observacao SEPARATOR ', ') AS observacoes, "
                + "MAX(CASE WHEN LOWER(TRIM(p.status)) LIKE '%cancel%' "
                + "THEN 1 ELSE 0 END) AS pedido_cancelado "
                + "FROM pedido p "
                + "GROUP BY COALESCE(NULLIF(p.codigo_compra, ''), CONCAT('PED-', p.id)) "
                + ") c "
                + "LEFT JOIN usuario u ON u.id = c.usuario_id "
                + "LEFT JOIN pagamento pg ON pg.pedido_id = c.primeiro_pedido_id "
                + "ORDER BY c.data_pedido DESC, c.primeiro_pedido_id DESC";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql);
             ResultSet rs = comando.executeQuery()) {

            while (rs.next()) {
                Map<String, Object> venda = new HashMap<>();

                venda.put("codigoCompra", rs.getString("codigo_compra"));
                venda.put("pedidoId", rs.getInt("primeiro_pedido_id"));
                venda.put("cliente", rs.getString("cliente"));
                venda.put("itens", rs.getString("itens"));
                venda.put("pagamento", rs.getString("forma_pagamento"));
                venda.put("momentoPagamento", rs.getString("momento_pagamento"));
                venda.put("statusPagamento", rs.getString("status_pagamento"));
                venda.put("status", rs.getString("status_final"));
                venda.put("retorno", rs.getString("observacoes"));

                BigDecimal valor = rs.getBigDecimal("valor");
                venda.put("valor", valor == null ? BigDecimal.ZERO : valor);

                java.sql.Date dataPedido = rs.getDate("data_pedido");
                venda.put(
                        "data",
                        dataPedido == null ? "" : dataPedido.toLocalDate().toString()
                );

                java.sql.Timestamp dataPagamento =
                        rs.getTimestamp("data_pagamento");

                venda.put(
                        "dataPagamento",
                        dataPagamento == null
                                ? ""
                                : dataPagamento.toLocalDateTime().toString()
                );

                vendas.add(venda);
            }
        }

        return vendas;
    }

    // LISTAR PEDIDOS PARA O GERENCIADOR
    public List<Map<String, Object>> listarPedidosGerenciador()
            throws ClassNotFoundException, SQLException {

        List<Map<String, Object>> pedidos = new ArrayList<>();

        String sql = "SELECT "
                + "p.codigo_compra, "
                + "MIN(p.id) AS pedido_id, "
                + "MAX(p.usuario_id) AS usuario_id, "
                + "u.nome AS cliente, "
                + "u.email AS email, "
                + "u.telefone AS telefone, "
                + "MAX(p.dataPedido) AS data_pedido, "
                + "GROUP_CONCAT(CONCAT(p.nome, ' (', p.quantidade, 'x)') "
                + "ORDER BY p.id SEPARATOR ', ') AS itens, "
                + "SUM(p.preco * p.quantidade) AS total, "
                + "GROUP_CONCAT(DISTINCT p.status SEPARATOR ', ') AS status "
                + "FROM pedido p "
                + "INNER JOIN usuario u ON u.id = p.usuario_id "
                + "GROUP BY p.codigo_compra, u.nome, u.email, u.telefone "
                + "ORDER BY data_pedido DESC";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql);
             ResultSet rs = comando.executeQuery()) {

            while (rs.next()) {
                Map<String, Object> pedido = new HashMap<>();

                pedido.put("codigoCompra", rs.getString("codigo_compra"));
                pedido.put("pedidoId", rs.getInt("pedido_id"));
                pedido.put("usuarioId", rs.getInt("usuario_id"));
                pedido.put("cliente", rs.getString("cliente"));
                pedido.put("email", rs.getString("email"));
                pedido.put("telefone", rs.getString("telefone"));
                pedido.put("itens", rs.getString("itens"));
                pedido.put("total", rs.getBigDecimal("total"));
                pedido.put("status", rs.getString("status"));

                java.sql.Date data = rs.getDate("data_pedido");
                pedido.put(
                        "data",
                        data == null ? "" : data.toLocalDate().toString()
                );

                pedidos.add(pedido);
            }
        }

        return pedidos;
    }

    // ATUALIZAR STATUS DE TODOS OS ITENS DA COMPRA
    public boolean atualizarStatusCompra(String codigoCompra, String status)
            throws ClassNotFoundException, SQLException {

        String sql = "UPDATE pedido SET status = ? WHERE codigo_compra = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setString(1, status);
            comando.setString(2, codigoCompra);

            return comando.executeUpdate() > 0;
        }
    }
}
