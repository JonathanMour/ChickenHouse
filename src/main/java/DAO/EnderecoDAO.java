
package DAO;

import model.Endereco;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import util.Conexao;

public class EnderecoDAO {

    // LISTAR ENDEREÇOS DO USUÁRIO
    public List<Endereco> listarPorUsuario(int usuarioId)
            throws SQLException, ClassNotFoundException {

        List<Endereco> lista = new ArrayList<>();

        String sql = "SELECT * FROM endereco "
                + "WHERE usuario_id = ? "
                + "ORDER BY principal DESC, id DESC";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, usuarioId);

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {
                    Endereco e = new Endereco();

                    e.setId(rs.getInt("id"));
                    e.setUsuarioId(rs.getInt("usuario_id"));
                    e.setCep(rs.getString("cep"));
                    e.setRua(rs.getString("rua"));
                    e.setNumero(rs.getString("numero"));
                    e.setBairro(rs.getString("bairro"));
                    e.setCidade(rs.getString("cidade"));
                    e.setEstado(rs.getString("estado"));
                    e.setComplemento(rs.getString("complemento"));
                    e.setPrincipal(rs.getBoolean("principal"));

                    lista.add(e);
                }
            }
        }

        return lista;
    }

    // ADICIONAR ENDEREÇO
    public void adicionar(Endereco e)
            throws SQLException, ClassNotFoundException {

        String sql = "INSERT INTO endereco "
                + "(usuario_id, cep, rua, numero, bairro, cidade, estado, complemento, principal) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection con = Conexao.getConexao()) {

            con.setAutoCommit(false);

            try {
                boolean primeiro = !possuiEndereco(con, e.getUsuarioId());

                if (primeiro) {
                    e.setPrincipal(true);
                }

                if (e.isPrincipal()) {
                    desmarcarPrincipal(con, e.getUsuarioId());
                }

                try (PreparedStatement ps = con.prepareStatement(sql)) {
                    preencher(ps, e);
                    ps.setBoolean(9, e.isPrincipal());
                    ps.executeUpdate();
                }

                con.commit();

            } catch (SQLException ex) {
                con.rollback();
                throw ex;
            }
        }
    }

    // ATUALIZAR ENDEREÇO
    public boolean atualizar(Endereco e)
            throws SQLException, ClassNotFoundException {

        String sql = "UPDATE endereco SET "
                + "cep = ?, rua = ?, numero = ?, bairro = ?, "
                + "cidade = ?, estado = ?, complemento = ? "
                + "WHERE id = ? AND usuario_id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, e.getCep());
            ps.setString(2, e.getRua());
            ps.setString(3, e.getNumero());
            ps.setString(4, e.getBairro());
            ps.setString(5, e.getCidade());
            ps.setString(6, e.getEstado());
            ps.setString(7, e.getComplemento());
            ps.setInt(8, e.getId());
            ps.setInt(9, e.getUsuarioId());

            return ps.executeUpdate() > 0;
        }
    }

    // EXCLUIR ENDEREÇO
    public boolean excluir(int id, int usuarioId)
            throws SQLException, ClassNotFoundException {

        String sql = "DELETE FROM endereco "
                + "WHERE id = ? AND usuario_id = ?";

        try (Connection con = Conexao.getConexao()) {

            con.setAutoCommit(false);

            try {
                boolean eraPrincipal = false;

                String sqlVerificar = "SELECT principal FROM endereco "
                        + "WHERE id = ? AND usuario_id = ?";

                try (PreparedStatement ps = con.prepareStatement(sqlVerificar)) {
                    ps.setInt(1, id);
                    ps.setInt(2, usuarioId);

                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) {
                            con.rollback();
                            return false;
                        }

                        eraPrincipal = rs.getBoolean("principal");
                    }
                }

                try (PreparedStatement ps = con.prepareStatement(sql)) {
                    ps.setInt(1, id);
                    ps.setInt(2, usuarioId);

                    if (ps.executeUpdate() == 0) {
                        con.rollback();
                        return false;
                    }
                }

                // Se excluiu o principal, escolhe outro automaticamente.
                if (eraPrincipal) {
                    definirPrimeiroDisponivel(con, usuarioId);
                }

                con.commit();
                return true;

            } catch (SQLException ex) {
                con.rollback();
                throw ex;
            }
        }
    }

    // DEFINIR ENDEREÇO PRINCIPAL
    public boolean definirPrincipal(int id, int usuarioId)
            throws SQLException, ClassNotFoundException {

        try (Connection con = Conexao.getConexao()) {

            con.setAutoCommit(false);

            try {
                String sqlVerificar = "SELECT id FROM endereco "
                        + "WHERE id = ? AND usuario_id = ?";

                try (PreparedStatement ps = con.prepareStatement(sqlVerificar)) {
                    ps.setInt(1, id);
                    ps.setInt(2, usuarioId);

                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) {
                            con.rollback();
                            return false;
                        }
                    }
                }

                desmarcarPrincipal(con, usuarioId);

                String sql = "UPDATE endereco SET principal = TRUE "
                        + "WHERE id = ? AND usuario_id = ?";

                try (PreparedStatement ps = con.prepareStatement(sql)) {
                    ps.setInt(1, id);
                    ps.setInt(2, usuarioId);
                    ps.executeUpdate();
                }

                con.commit();
                return true;

            } catch (SQLException ex) {
                con.rollback();
                throw ex;
            }
        }
    }

    // VERIFICAR SE O USUÁRIO JÁ POSSUI ENDEREÇO
    private boolean possuiEndereco(Connection con, int usuarioId)
            throws SQLException {

        String sql = "SELECT COUNT(*) FROM endereco WHERE usuario_id = ?";

        try (PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, usuarioId);

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1) > 0;
            }
        }
    }

    // RETIRAR MARCAÇÃO DE ENDEREÇO PRINCIPAL
    private void desmarcarPrincipal(Connection con, int usuarioId)
            throws SQLException {

        String sql = "UPDATE endereco SET principal = FALSE "
                + "WHERE usuario_id = ?";

        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, usuarioId);
            ps.executeUpdate();
        }
    }

    // DEFINIR O PRIMEIRO ENDEREÇO DISPONÍVEL COMO PRINCIPAL
    private void definirPrimeiroDisponivel(Connection con, int usuarioId)
            throws SQLException {

        String sql = "UPDATE endereco SET principal = TRUE "
                + "WHERE usuario_id = ? "
                + "ORDER BY id ASC LIMIT 1";

        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, usuarioId);
            ps.executeUpdate();
        }
    }

    // PREENCHER OS DADOS DO ENDEREÇO
    private void preencher(PreparedStatement ps, Endereco e)
            throws SQLException {

        ps.setInt(1, e.getUsuarioId());
        ps.setString(2, e.getCep());
        ps.setString(3, e.getRua());
        ps.setString(4, e.getNumero());
        ps.setString(5, e.getBairro());
        ps.setString(6, e.getCidade());
        ps.setString(7, e.getEstado());
        ps.setString(8, e.getComplemento());
    }
    public Endereco buscarPrincipal(Connection con, int usuarioId)
        throws SQLException {

    String sql = "SELECT * FROM endereco "
            + "WHERE usuario_id = ? AND principal = TRUE "
            + "ORDER BY id DESC LIMIT 1";

    try (PreparedStatement ps = con.prepareStatement(sql)) {

        ps.setInt(1, usuarioId);

        try (ResultSet rs = ps.executeQuery()) {

            if (rs.next()) {
                Endereco e = new Endereco();

                e.setId(rs.getInt("id"));
                e.setUsuarioId(rs.getInt("usuario_id"));
                e.setCep(rs.getString("cep"));
                e.setRua(rs.getString("rua"));
                e.setNumero(rs.getString("numero"));
                e.setBairro(rs.getString("bairro"));
                e.setCidade(rs.getString("cidade"));
                e.setEstado(rs.getString("estado"));
                e.setComplemento(rs.getString("complemento"));
                e.setPrincipal(rs.getBoolean("principal"));

                return e;
            }
        }
    }

    return null;
}
    
}
