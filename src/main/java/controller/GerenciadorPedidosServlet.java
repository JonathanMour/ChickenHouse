
package controller;

import DAO.PedidoDAO;
import com.google.gson.Gson;
import java.io.IOException;
import java.sql.SQLException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/GerenciadorPedidosServlet")
public class GerenciadorPedidosServlet extends HttpServlet {

    private final PedidoDAO pedidoDAO = new PedidoDAO();
    private final Gson gson = new Gson();

    @Override
    protected void doGet(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        String operacao = request.getParameter("op");

        if (!"listar".equals(operacao)) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"Operação inválida.\"}");
            return;
        }

        try {
            response.getWriter().write(
                    gson.toJson(pedidoDAO.listarPedidosGerenciador())
            );
        } catch (ClassNotFoundException | SQLException e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write(
                    "{\"erro\":\"Erro ao consultar pedidos.\"}"
            );
        }
    }

    @Override
    protected void doPost(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String operacao = request.getParameter("op");

        if (!"atualizarStatus".equals(operacao)) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write("{\"erro\":\"Operação inválida.\"}");
            return;
        }

        String codigoCompra = request.getParameter("codigoCompra");
        String status = request.getParameter("status");

        if (codigoCompra == null || codigoCompra.trim().isEmpty()
                || status == null || status.trim().isEmpty()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write(
                    "{\"erro\":\"Informe o pedido e o status.\"}"
            );
            return;
        }

        if (!status.equals("Pendente")
                && !status.equals("Preparando")
                && !status.equals("A caminho")
                && !status.equals("Entregue")) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write(
                    "{\"erro\":\"Status inválido.\"}"
            );
            return;
        }

        try {
            boolean atualizado = pedidoDAO.atualizarStatusCompra(
                    codigoCompra,
                    status
            );

            if (atualizado) {
                response.getWriter().write(
                        "{\"mensagem\":\"Status atualizado com sucesso!\"}"
                );
            } else {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                response.getWriter().write(
                        "{\"erro\":\"Pedido não encontrado.\"}"
                );
            }
        } catch (ClassNotFoundException | SQLException e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write(
                    "{\"erro\":\"Erro ao atualizar o status.\"}"
            );
        }
    }
}
