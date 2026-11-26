
package DAO;

import model.Produto;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import util.Conexao;

public class ProdutoDAO {

    public void cadastrar(Produto produto)
            throws SQLException, ClassNotFoundException {

        String sql = "INSERT INTO produto "
                + "(nome, descricao, categoria, preco, foto, quantidade, disponivel) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?)";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, produto.getNome());
            ps.setString(2, produto.getDescricao());
            ps.setString(3, produto.getCategoria());
            ps.setDouble(4, produto.getPreco());
            ps.setString(5, produto.getFoto());
            ps.setInt(6, produto.getQuantidade());

            ps.setBoolean(7,
                    produto.getQuantidade() > 0 && produto.isDisponivel());

            ps.executeUpdate();
        }
    }

    public List<Produto> listarTodos()
            throws SQLException, ClassNotFoundException {

        List<Produto> produtos = new ArrayList<>();

        String sql = "SELECT * FROM produto ORDER BY id DESC";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                produtos.add(montarProduto(rs));
            }
        }

        return produtos;
    }

    public List<Produto> listarDisponiveis()
            throws SQLException, ClassNotFoundException {

        List<Produto> produtos = new ArrayList<>();

        String sql = "SELECT * FROM produto "
                + "WHERE disponivel = TRUE AND quantidade > 0 "
                + "ORDER BY id DESC";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                produtos.add(montarProduto(rs));
            }
        }

        return produtos;
    }

    public Produto consultarPorId(int id)
            throws SQLException, ClassNotFoundException {

        String sql = "SELECT * FROM produto WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, id);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return montarProduto(rs);
                }
            }
        }

        return null;
    }

    public boolean atualizar(Produto produto)
            throws SQLException, ClassNotFoundException {

        String sql = "UPDATE produto SET "
                + "nome = ?, descricao = ?, categoria = ?, "
                + "preco = ?, foto = ?, quantidade = ?, disponivel = ? "
                + "WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, produto.getNome());
            ps.setString(2, produto.getDescricao());
            ps.setString(3, produto.getCategoria());
            ps.setDouble(4, produto.getPreco());
            ps.setString(5, produto.getFoto());
            ps.setInt(6, produto.getQuantidade());

            ps.setBoolean(7,
                    produto.getQuantidade() > 0 && produto.isDisponivel());

            ps.setInt(8, produto.getId());

            return ps.executeUpdate() > 0;
        }
    }

    public boolean excluir(int id)
            throws SQLException, ClassNotFoundException {

        String sql = "DELETE FROM produto WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, id);

            return ps.executeUpdate() > 0;
        }
    }

    private Produto montarProduto(ResultSet rs) throws SQLException {

        Produto produto = new Produto();

        produto.setId(rs.getInt("id"));
        produto.setNome(rs.getString("nome"));
        produto.setDescricao(rs.getString("descricao"));
        produto.setCategoria(rs.getString("categoria"));
        produto.setPreco(rs.getDouble("preco"));
        produto.setFoto(rs.getString("foto"));
        produto.setQuantidade(rs.getInt("quantidade"));
        produto.setDisponivel(rs.getBoolean("disponivel"));

        return produto;
    }
    public boolean baixarEstoque(int idProduto, int quantidade)
        throws SQLException, ClassNotFoundException {

    String sql = "UPDATE produto SET "
            + "quantidade = quantidade - ?, "
            + "disponivel = (quantidade - ?) > 0 "
            + "WHERE id = ? AND quantidade >= ?";

    try (Connection con = Conexao.getConexao();
         PreparedStatement ps = con.prepareStatement(sql)) {

        ps.setInt(1, quantidade);
        ps.setInt(2, quantidade);
        ps.setInt(3, idProduto);
        ps.setInt(4, quantidade);

        return ps.executeUpdate() > 0;
    }
}
    public Produto consultarPorId(Connection con, int id)
        throws SQLException {

    String sql = "SELECT * FROM produto WHERE id = ?";

    try (PreparedStatement ps = con.prepareStatement(sql)) {
        ps.setInt(1, id);

        try (ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                return montarProduto(rs);
            }
        }
    }

    return null;
}

public boolean baixarEstoque(Connection con, int idProduto, int quantidade)
        throws SQLException {

    String sql = "UPDATE produto SET "
            + "disponivel = (quantidade - ?) > 0, "
            + "quantidade = quantidade - ? "
            + "WHERE id = ? AND quantidade >= ? AND disponivel = TRUE";

    try (PreparedStatement ps = con.prepareStatement(sql)) {
        ps.setInt(1, quantidade);
        ps.setInt(2, quantidade);
        ps.setInt(3, idProduto);
        ps.setInt(4, quantidade);

        return ps.executeUpdate() > 0;
    }
}
}
