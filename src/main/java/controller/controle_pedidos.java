
package controller;

import DAO.PedidoDAO;
import DAO.PagamentoDAO;
import DAO.ProdutoDAO;

import model.Pedido;
import model.Usuario;
import model.Pagamento;
import model.Produto;

import util.Conexao;

import com.google.gson.Gson;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.Connection;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

@WebServlet("/PedidoController")
public class controle_pedidos extends HttpServlet {

    private static class CompraRequest {
        List<ItemRequest> itens;
        String formaPagamento;
    }

    private static class ItemRequest {
        Integer id;
        Integer qtd;
    }

    private final Gson gson = new Gson();

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        String op = request.getParameter("op");

        if ("FinalizarCompra".equals(op)) {
            finalizarCompra(request, response);
            return;
        }

        try {
            PedidoDAO dao = new PedidoDAO();

            if ("Cadastrar".equals(op)) {

                Pedido p = new Pedido();
                p.setNome(request.getParameter("nome"));
                p.setQuantidade(Integer.parseInt(request.getParameter("quantidade")));
                p.setPreco(new BigDecimal(request.getParameter("preco")));
                p.setDescricao(request.getParameter("descricao"));
                p.setDataPedido(LocalDate.now());
                p.setStatus("Pendente");
                p.setObservacao("Sem observações");

                dao.cadastrar(p);

                response.getWriter().println("Pedido cadastrado com sucesso!");

            } else if ("Deletar".equals(op)) {

                int id = Integer.parseInt(request.getParameter("txtid"));
                dao.Deletar(id);

                response.getWriter().println("Pedido excluído com sucesso!");

            } else if ("Atualizar".equals(op)) {

                Pedido p = new Pedido();
                p.setId(Integer.parseInt(request.getParameter("id")));
                p.setNome(request.getParameter("nome"));
                p.setQuantidade(Integer.parseInt(request.getParameter("quantidade")));
                p.setPreco(new BigDecimal(request.getParameter("preco")));
                p.setStatus(request.getParameter("status"));
                p.setObservacao(request.getParameter("observacao"));
                p.setDescricao(request.getParameter("descricao"));

                dao.atualizar(p);

                response.getWriter().println("Pedido atualizado com sucesso!");

            } else if ("CONSULTAR BY ID".equals(op)) {

                Pedido p = new Pedido();
                p.setId(Integer.parseInt(request.getParameter("txtid")));

                p = dao.consultarById(p);

                response.setContentType("text/html;charset=UTF-8");

                if (p != null) {
                    response.getWriter().println("<h1>Pedido encontrado!</h1>");
                    response.getWriter().println("<p>ID: " + p.getId() + "</p>");
                    response.getWriter().println("<p>Nome: " + p.getNome() + "</p>");
                    response.getWriter().println("<p>Quantidade: " + p.getQuantidade() + "</p>");
                    response.getWriter().println("<p>Preço: " + p.getPreco() + "</p>");
                    response.getWriter().println("<p>Status: " + p.getStatus() + "</p>");
                    response.getWriter().println("<p>Observação: " + p.getObservacao() + "</p>");
                    response.getWriter().println("<p>Descrição: " + p.getDescricao() + "</p>");
                } else {
                    response.getWriter().println("Pedido não encontrado!");
                }

            } else {
                response.sendError(
                        HttpServletResponse.SC_BAD_REQUEST,
                        "Operação inválida."
                );
            }

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().println("Erro: " + e.getMessage());
        }
    }

    private void finalizarCompra(HttpServletRequest request,
                                 HttpServletResponse response)
            throws IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        HttpSession sessao = request.getSession(false);

        if (sessao == null || sessao.getAttribute("usuario") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().write(
                    "{\"sucesso\":false,\"erro\":\"Usuário não autenticado\"}"
            );
            return;
        }

        try {
            Usuario usuario = (Usuario) sessao.getAttribute("usuario");

            CompraRequest compra = gson.fromJson(
                    request.getReader(), CompraRequest.class
            );

            if (compra == null || compra.itens == null
                    || compra.itens.isEmpty()) {
                throw new IllegalArgumentException("Carrinho vazio.");
            }

            if (compra.formaPagamento == null
                    || compra.formaPagamento.trim().isEmpty()) {
                throw new IllegalArgumentException(
                        "Forma de pagamento não informada."
                );
            }

            String formaBanco;

            switch (compra.formaPagamento.toLowerCase()) {
                case "credito":
                case "debito":
                    formaBanco = "CARTAO";
                    break;

                case "pix":
                    formaBanco = "PIX";
                    break;

                case "dinheiro":
                    formaBanco = "DINHEIRO";
                    break;

                default:
                    throw new IllegalArgumentException(
                            "Forma de pagamento inválida."
                    );
            }

            String codigoCompra = UUID.randomUUID().toString();

            PedidoDAO pedidoDAO = new PedidoDAO();
            PagamentoDAO pagamentoDAO = new PagamentoDAO();
            ProdutoDAO produtoDAO = new ProdutoDAO();

            BigDecimal totalCompra = BigDecimal.ZERO;
            int primeiroPedidoId = 0;

            try (Connection con = Conexao.getConexao()) {

                con.setAutoCommit(false);

                try {

                    for (ItemRequest item : compra.itens) {

                        if (item == null) {
                            throw new IllegalArgumentException(
                                    "Existe um item vazio no carrinho."
                            );
                        }

                        if (item.id == null || item.id <= 0) {
                            throw new IllegalArgumentException(
                                    "ID do produto inválido. Recebido: "
                                    + item.id
                            );
                        }

                        if (item.qtd == null || item.qtd <= 0) {
                            throw new IllegalArgumentException(
                                    "Quantidade inválida. Recebida: "
                                    + item.qtd
                            );
                        }

                        Produto produto = produtoDAO.consultarPorId(
                                con, item.id
                        );

                        if (produto == null) {
                            throw new IllegalArgumentException(
                                    "Produto não encontrado. ID: " + item.id
                            );
                        }

                        boolean estoqueAtualizado =
                                produtoDAO.baixarEstoque(
                                        con, item.id, item.qtd
                                );

                        if (!estoqueAtualizado) {
                            throw new IllegalArgumentException(
                                    "Estoque insuficiente ou produto indisponível: "
                                    + produto.getNome()
                            );
                        }

                        BigDecimal precoReal = BigDecimal.valueOf(
                                produto.getPreco()
                        );

                        Pedido pedido = new Pedido();

                        pedido.setNome(produto.getNome());
                        pedido.setQuantidade(item.qtd);
                        pedido.setPreco(precoReal);
                        pedido.setDataPedido(LocalDate.now());
                        pedido.setStatus("Pendente");
                        pedido.setObservacao("Sem observações");
                        pedido.setDescricao(produto.getNome());
                        pedido.setUsuarioId(usuario.getId());
                        pedido.setCodigoCompra(codigoCompra);

                        int pedidoId = pedidoDAO.cadastrar(con, pedido);

                        if (primeiroPedidoId == 0) {
                            primeiroPedidoId = pedidoId;
                        }

                        totalCompra = totalCompra.add(
                                precoReal.multiply(
                                        BigDecimal.valueOf(item.qtd)
                                )
                        );
                    }

                    totalCompra = totalCompra.add(
                            new BigDecimal("6.00")
                    );

                    Pagamento pagamento = new Pagamento(
                            0,
                            primeiroPedidoId,
                            totalCompra,
                            formaBanco,
                            formaBanco.equals("DINHEIRO")
                                    ? "Na entrega" : "Online",
                            "Pendente",
                            LocalDateTime.now(),
                            UUID.randomUUID().toString()
                    );

                    pagamentoDAO.cadastrar(con, pagamento);

                    con.commit();

                } catch (Exception e) {
                    con.rollback();
                    throw e;
                }
            }

            Map<String, Object> resultado = new HashMap<>();

            resultado.put("sucesso", true);
            resultado.put("codigoCompra", codigoCompra);
            resultado.put("total", totalCompra);
            resultado.put("formaPagamento", formaBanco);

            response.getWriter().write(gson.toJson(resultado));

        } catch (IllegalArgumentException e) {

            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);

            Map<String, Object> erro = new HashMap<>();
            erro.put("sucesso", false);
            erro.put("erro", e.getMessage());

            response.getWriter().write(gson.toJson(erro));

        } catch (Exception e) {

            e.printStackTrace();

            response.setStatus(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR
            );

            response.getWriter().write(
                    "{\"sucesso\":false,\"erro\":\"Erro ao finalizar compra\"}"
            );
        }
    }
}
