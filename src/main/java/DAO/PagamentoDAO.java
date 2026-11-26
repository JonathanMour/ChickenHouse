/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package DAO;
import model.Pedido;
import model.Pagamento;
import util.Conexao;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
/**
 *
 * @author jonat
 */
public class PagamentoDAO {
    public void cadastrar(Pagamento pag) throws ClassNotFoundException, SQLException {

    String sql = "INSERT INTO pagamento" + "(pedido_id, valor, forma_pagamento, momento_pagamento, status_pagamento, data_pagamento, identificador_transacao) "+ "VALUES (?, ?, ?, ?, ?, ?, ?)";

    try (Connection con = Conexao.getConexao();
         PreparedStatement comando = con.prepareStatement(sql)) {
        comando.setInt(1, pag.getPedido_id());
        comando.setBigDecimal(2, pag.getValor());
        comando.setString(3, pag.getForma_pagamento());
        comando.setString(4, pag.getMomento_pagamento());
        comando.setString(5, pag.getStatus_pagamento() == null ? "Pendente" : pag.getStatus_pagamento());
       LocalDateTime data = pag.getDataPagamento();

        if (data == null) {
            comando.setTimestamp(6, null);
        } else {
            comando.setTimestamp(6, java.sql.Timestamp.valueOf(data));
        }
                comando.setString(7, pag.getIdentificador_transacao());
                comando.executeUpdate();
            }
        }
    public void Deletar(int id) throws ClassNotFoundException,SQLException{
    String sql = "DELETE FROM pagamento WHERE id = ?";
    try (Connection con = Conexao.getConexao();
         PreparedStatement comando = con.prepareStatement(sql)) {
        comando.setInt(1, id);
        comando.executeUpdate();
    }
}
      public void atualizar(Pagamento pag) throws ClassNotFoundException,SQLException{
              Connection con = Conexao.getConexao();
      PreparedStatement comando = con.prepareStatement("UPDATE pagamento SET pedido_id = ?, valor = ?,forma_pagamento = ?,  momento_pagamento = ?, data_pagamento = ?, identificador_transacao = ? WHERE id = ?");
             comando.setInt(1, pag.getPedido_id());
             comando.setBigDecimal(2, pag.getValor());
             comando.setString(3, pag.getForma_pagamento());
             comando.setString(4, pag.getMomento_pagamento());
             comando.setString(5, pag.getStatus_pagamento());
             LocalDateTime data = pag.getDataPagamento();
        if (data == null) {
            comando.setTimestamp(6, null);
        } else {
            comando.setTimestamp(6, java.sql.Timestamp.valueOf(data));
        }
             comando.setString(7, pag.getIdentificador_transacao());
             comando.setInt(8, pag.getId());
        comando.executeUpdate();
  }

public Pagamento consultarById(Pagamento pag) throws ClassNotFoundException, SQLException {
    Connection con = Conexao.getConexao();
    PreparedStatement comando = con.prepareStatement("SELECT * FROM pagamento WHERE id = ?");
    comando.setInt(1, pag.getId());
    ResultSet rs = comando.executeQuery();
    if (rs.next()) {
        Pagamento pagamento = new Pagamento();
        pagamento.setId(rs.getInt("id"));
        pagamento.setPedido_id(rs.getInt("pedido_id"));
        pagamento.setValor(rs.getBigDecimal("valor"));
        pagamento.setForma_pagamento(rs.getString("forma_pagamento"));
        pagamento.setMomento_pagamento(rs.getString("momento_pagamento"));
        pagamento.setStatus_pagamento(rs.getString("status_pagamento"));
        pagamento.setDataPagamento(
            rs.getTimestamp("data_pagamento") != null
                ? rs.getTimestamp("data_pagamento").toLocalDateTime()
                : null
        );
        pagamento.setIdentificador_transacao(
            rs.getString("identificador_transacao")
        );
        rs.close();
        comando.close();
        con.close();
        return pagamento;
    }
    rs.close();
    comando.close();
    con.close();

    return null;
}
public void cadastrar(Connection con, Pagamento pag)
        throws SQLException {

    String sql = "INSERT INTO pagamento "
            + "(pedido_id, valor, forma_pagamento, momento_pagamento, status_pagamento, data_pagamento, identificador_transacao) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?)";

    try (PreparedStatement comando = con.prepareStatement(sql)) {

        comando.setInt(1, pag.getPedido_id());
        comando.setBigDecimal(2, pag.getValor());
        comando.setString(3, pag.getForma_pagamento());
        comando.setString(4, pag.getMomento_pagamento());
        comando.setString(5, pag.getStatus_pagamento());

        if (pag.getDataPagamento() == null) {
            comando.setTimestamp(6, null);
        } else {
            comando.setTimestamp(
                    6,
                    java.sql.Timestamp.valueOf(pag.getDataPagamento())
            );
        }

        comando.setString(7, pag.getIdentificador_transacao());

        comando.executeUpdate();
    }
}
}
