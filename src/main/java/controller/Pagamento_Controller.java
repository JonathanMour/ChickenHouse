
package controller;

import DAO.PagamentoDAO;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import model.Pagamento;

@WebServlet("/Pagamento_Controller")
public class Pagamento_Controller extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String op = request.getParameter("op");
        try {
            PagamentoDAO dao = new PagamentoDAO();
            if ("Cadastrar".equals(op)) {
                Pagamento pag = new Pagamento();
                pag.setPedido_id(Integer.parseInt(request.getParameter("pedido_id")));
                pag.setValor(new BigDecimal(request.getParameter("valor")));
                pag.setForma_pagamento(request.getParameter("forma_pagamento"));
                pag.setMomento_pagamento(request.getParameter("momento_pagamento"));
                pag.setStatus_pagamento("Pendente");
                String data = request.getParameter("data_pagamento");
                if (data != null && !data.isEmpty()) {
                    pag.setDataPagamento(LocalDateTime.parse(data));
                }
                pag.setIdentificador_transacao(
                        request.getParameter("identificador_transacao")
                );
                String resultado = realizarPagamento(pag);
                if (resultado.equals("Forma de pagamento inválida!")
                        || resultado.equals("Valor de pagamento inválido!")) {
                    response.getWriter().println(resultado);
                    return;
                }
                dao.cadastrar(pag);
                response.getWriter().println(resultado);
            } else if ("Deletar".equals(op)) {
                int id = Integer.parseInt(request.getParameter("txtid"));
                dao.Deletar(id);
                response.getWriter().println("Pagamento excluído com sucesso!");
            } else if ("Atualizar".equals(op)) {
                Pagamento pag = new Pagamento();
                pag.setId(Integer.parseInt(request.getParameter("id")));
                pag.setPedido_id(Integer.parseInt(request.getParameter("pedido_id")));
                pag.setValor(new BigDecimal(request.getParameter("valor")));
                pag.setForma_pagamento(request.getParameter("forma_pagamento"));
                pag.setMomento_pagamento(request.getParameter("momento_pagamento"));
                pag.setStatus_pagamento(request.getParameter("status_pagamento"));
                String data = request.getParameter("data_pagamento");
                if (data != null && !data.isEmpty()) {
                    pag.setDataPagamento(LocalDateTime.parse(data));
                }
                pag.setIdentificador_transacao(
                        request.getParameter("identificador_transacao")
                );
                dao.atualizar(pag);
                response.getWriter().println("Pagamento atualizado com sucesso!");
            } else if ("CONSULTAR BY ID".equals(op)) {
                Pagamento pag = new Pagamento();
                int id = Integer.parseInt(request.getParameter("txtid"));
                pag.setId(id);
                pag = dao.consultarById(pag);
                response.setContentType("text/html;charset=UTF-8");
                if (pag != null) {
                    response.getWriter().println("<h1>Pagamento encontrado!</h1>");
                    response.getWriter().println("<p>ID: " + pag.getId() + "</p>");
                    response.getWriter().println("<p>Pedido: " + pag.getPedido_id() + "</p>");
                    response.getWriter().println("<p>Valor: " + pag.getValor() + "</p>");
                    response.getWriter().println("<p>Forma: " + pag.getForma_pagamento() + "</p>");
                    response.getWriter().println("<p>Momento: " + pag.getMomento_pagamento() + "</p>");
                    response.getWriter().println("<p>Status: " + pag.getStatus_pagamento() + "</p>");
                    response.getWriter().println("<p>Data: " + pag.getDataPagamento() + "</p>");
                    response.getWriter().println("<p>Transação: " + pag.getIdentificador_transacao() + "</p>");
                } else {
                    response.getWriter().println("Pagamento não encontrado!");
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
    private String realizarPagamento(Pagamento pag) {
        if (pag.getValor() == null
                || pag.getValor().compareTo(BigDecimal.ZERO) <= 0) {
            return "Valor de pagamento inválido!";
        }
        String forma = pag.getForma_pagamento();
        if ("PIX".equals(forma)) {
            return "Pagamento PIX aguardando confirmação!";
        } else if ("CARTAO".equals(forma)) {
            return "Pagamento com cartão aguardando aprovação!";
        } else if ("DINHEIRO".equals(forma)) {
            return "Pagamento em dinheiro aguardando recebimento!";
        } else {
            return "Forma de pagamento inválida!";
        }
    }
}
