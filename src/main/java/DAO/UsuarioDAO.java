
package DAO;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import model.Usuario;
import util.Conexao;
import org.mindrot.jbcrypt.BCrypt;
import model.Perfil;

public class UsuarioDAO {

    public boolean existeUsuario(String cpf, String email)
            throws ClassNotFoundException, SQLException {
        String sql = "SELECT id FROM usuario WHERE cpf = ? OR email = ?";
        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {
            comando.setString(1, cpf);
            comando.setString(2, email);
            try (ResultSet rs = comando.executeQuery()) {
                return rs.next();
            }
        }
    }

    public boolean existeOutroUsuario(String cpf, String email, int id)
            throws ClassNotFoundException, SQLException {
        String sql = "SELECT id FROM usuario WHERE (cpf = ? OR email = ?) AND id != ?";
        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {
            comando.setString(1, cpf);
            comando.setString(2, email);
            comando.setInt(3, id);
            try (ResultSet rs = comando.executeQuery()) {
                return rs.next();
            }
        }
    }

    public void cadastrar(Usuario u)
            throws ClassNotFoundException, SQLException {

        String senhaHash = BCrypt.hashpw(u.getSenha(), BCrypt.gensalt(12));

        String sql = "INSERT INTO usuario "
                + "(nome, cpf, email, telefone, senha, perfil) "
                + "VALUES (?, ?, ?, ?, ?, ?)";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setString(1, u.getNome());
            comando.setString(2, u.getCpf());
            comando.setString(3, u.getEmail());
            comando.setString(4, u.getTelefone());
            comando.setString(5, senhaHash);
            comando.setString(6, Perfil.CLIENTE.name());

            comando.executeUpdate();
        }
    }

    public void cadastrarComEndereco(Usuario u, String cep, String rua,
            String numero, String bairro, String cidade, String estado,
            String complemento)
            throws ClassNotFoundException, SQLException {

        String senhaHash = BCrypt.hashpw(u.getSenha(), BCrypt.gensalt(12));

        String sqlUsuario = "INSERT INTO usuario "
                + "(nome, cpf, email, telefone, senha, perfil) "
                + "VALUES (?, ?, ?, ?, ?, ?)";

        String sqlEndereco = "INSERT INTO endereco "
                + "(usuario_id, cep, rua, numero, bairro, cidade, estado, complemento, principal) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection con = Conexao.getConexao()) {

            con.setAutoCommit(false);

            try {
                int idUsuario;

                try (PreparedStatement comando = con.prepareStatement(
                        sqlUsuario, PreparedStatement.RETURN_GENERATED_KEYS)) {

                    comando.setString(1, u.getNome());
                    comando.setString(2, u.getCpf());
                    comando.setString(3, u.getEmail());
                    comando.setString(4, u.getTelefone());
                    comando.setString(5, senhaHash);
                    comando.setString(6, Perfil.CLIENTE.name());

                    comando.executeUpdate();

                    try (ResultSet rs = comando.getGeneratedKeys()) {
                        if (!rs.next()) {
                            throw new SQLException("Não foi possível recuperar o ID do usuário.");
                        }

                        idUsuario = rs.getInt(1);
                    }
                }

                try (PreparedStatement comando = con.prepareStatement(sqlEndereco)) {

                    comando.setInt(1, idUsuario);
                    comando.setString(2, cep);
                    comando.setString(3, rua);
                    comando.setString(4, numero);
                    comando.setString(5, bairro);
                    comando.setString(6, cidade);
                    comando.setString(7, estado);
                    comando.setString(8, complemento);
                    comando.setBoolean(9, true);

                    comando.executeUpdate();
                }

                con.commit();

            } catch (SQLException e) {
                con.rollback();
                throw e;
            }
        }
    }

    public void Deletar(int id)
            throws ClassNotFoundException, SQLException {
        String sql = "DELETE FROM usuario WHERE id = ?";
        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {
            comando.setInt(1, id);
            comando.executeUpdate();
        }
    }

    public void atualizar(Usuario u)
            throws ClassNotFoundException, SQLException {
        String senhaHash = BCrypt.hashpw(u.getSenha(), BCrypt.gensalt(12));
        String sql = "UPDATE usuario SET nome = ?, cpf = ?, email = ?, telefone = ?, senha = ? WHERE id = ?";
        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {
            comando.setString(1, u.getNome());
            comando.setString(2, u.getCpf());
            comando.setString(3, u.getEmail());
            comando.setString(4, u.getTelefone());
            comando.setString(5, senhaHash);
            comando.setInt(6, u.getId());
            comando.executeUpdate();
        }
    }

    public void atualizarPerfil(Usuario u)
            throws ClassNotFoundException, SQLException {

        String sql = "UPDATE usuario SET nome = ?, email = ? WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setString(1, u.getNome());
            comando.setString(2, u.getEmail());
            comando.setInt(3, u.getId());

            comando.executeUpdate();
        }
    }

    public Usuario consultarById(Usuario u)
            throws ClassNotFoundException, SQLException {
        String sql = "SELECT * FROM usuario WHERE id = ?";
        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {
            comando.setInt(1, u.getId());
            try (ResultSet rs = comando.executeQuery()) {
                if (rs.next()) {
                    Usuario usu = new Usuario();
                    usu.setId(rs.getInt("id"));
                    usu.setNome(rs.getString("nome"));
                    usu.setCpf(rs.getString("cpf"));
                    usu.setEmail(rs.getString("email"));
                    usu.setTelefone(rs.getString("telefone"));
                    usu.setPerfil(Perfil.valueOf(rs.getString("perfil")));
                    usu.setFotoPerfil(rs.getString("foto_perfil"));
                    return usu;
                }
            }
        }
        return null;
    }

    public Usuario consultarPorEmail(String email)
            throws ClassNotFoundException, SQLException {

        String sql = "SELECT * FROM usuario WHERE email = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setString(1, email);

            try (ResultSet rs = comando.executeQuery()) {

                if (rs.next()) {
                    Usuario usu = new Usuario();

                    usu.setId(rs.getInt("id"));
                    usu.setNome(rs.getString("nome"));
                    usu.setCpf(rs.getString("cpf"));
                    usu.setEmail(rs.getString("email"));
                    usu.setTelefone(rs.getString("telefone"));
                    usu.setSenha(rs.getString("senha"));
                    usu.setPerfil(Perfil.valueOf(rs.getString("perfil")));
                    usu.setFotoPerfil(rs.getString("foto_perfil"));

                    return usu;
                }
            }
        }

        return null;
    }

    public void atualizarFotoPerfil(int id, String fotoPerfil)
            throws ClassNotFoundException, SQLException {

        String sql = "UPDATE usuario SET foto_perfil = ? WHERE id = ?";

        try (Connection con = Conexao.getConexao();
             PreparedStatement comando = con.prepareStatement(sql)) {

            comando.setString(1, fotoPerfil);
            comando.setInt(2, id);

            comando.executeUpdate();
        }
    }
}
