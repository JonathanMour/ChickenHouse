
package controller;

import DAO.PedidoDAO;
import DAO.PagamentoDAO;
import DAO.ProdutoDAO;
import DAO.EnderecoDAO;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.BufferedReader;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.UUID;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.Pedido;
import model.Pagamento;
import model.Produto;
import model.Endereco;
import util.Conexao;

@WebServlet("/PedidoController")
public class PedidoController extends HttpServlet {

    private final Gson gson = new Gson();
    private static final BigDecimal TAXA_ENTREGA =
            new BigDecimal("6.00");

    @Override
    protected void doPost(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json;charset=UTF-8");

        try {
            StringBuilder jsonRecebido = new StringBuilder();
            String linha;

            try (BufferedReader reader = request.getReader()) {
                while ((linha = reader.readLine()) != null) {
                    jsonRecebido.append(linha);
                }
            }

            JsonObject dados = JsonParser.parseString(
                    jsonRecebido.toString()
            ).getAsJsonObject();

            HttpSession session = request.getSession(false);

            if (session == null
                    || session.getAttribute("usuario") == null) {

                response.setStatus(
                        HttpServletResponse.SC_UNAUTHORIZED
                );

                response.getWriter().write(
                        "{\"sucesso\":false,"
                        + "\"mensagem\":\"Usuário não está logado.\"}"
                );
                return;
            }

            Object usuario = session.getAttribute("usuario");
            int usuarioId;

            try {
                Object id = usuario.getClass()
                        .getMethod("getId")
                        .invoke(usuario);

                usuarioId = ((Number) id).intValue();

            } catch (Exception e) {
                response.setStatus(
                        HttpServletResponse.SC_INTERNAL_SERVER_ERROR
                );

                response.getWriter().write(
                        "{\"sucesso\":false,"
                        + "\"mensagem\":\"Não foi possível identificar o usuário.\"}"
                );
                return;
            }

            if (!dados.has("formaPagamento")
                    || dados.get("formaPagamento").isJsonNull()) {

                response.setStatus(
                        HttpServletResponse.SC_BAD_REQUEST
                );

                response.getWriter().write(
                        "{\"sucesso\":false,"
                        + "\"mensagem\":\"Informe a forma de pagamento.\"}"
                );
                return;
            }

            String formaPagamento =
                    dados.get("formaPagamento").getAsString();

            String formaBanco;

            switch (formaPagamento) {
                case "pix":
                    formaBanco = "PIX";
                    break;

                case "credito":
                case "debito":
                    formaBanco = "CARTAO";
                    break;

                case "dinheiro":
                    formaBanco = "DINHEIRO";
                    break;

                default:
                    response.setStatus(
                            HttpServletResponse.SC_BAD_REQUEST
                    );

                    response.getWriter().write(
                            "{\"sucesso\":false,"
                            + "\"mensagem\":\"Forma de pagamento inválida.\"}"
                    );
                    return;
            }

            boolean precisaTroco =
                    formaPagamento.equals("dinheiro")
                    && dados.has("precisaTroco")
                    && !dados.get("precisaTroco").isJsonNull()
                    && dados.get("precisaTroco").getAsBoolean();

            BigDecimal valorTroco =
                    dados.has("valorTroco")
                    && !dados.get("valorTroco").isJsonNull()
                    ? dados.get("valorTroco").getAsBigDecimal()
                    : BigDecimal.ZERO;

            if (precisaTroco
                    && valorTroco.compareTo(BigDecimal.ZERO) <= 0) {

                throw new SQLException(
                        "Informe um valor válido para o troco."
                );
            }

            if (!dados.has("itens")
                    || !dados.get("itens").isJsonArray()
                    || dados.getAsJsonArray("itens").size() == 0) {

                response.setStatus(
                        HttpServletResponse.SC_BAD_REQUEST
                );

                response.getWriter().write(
                        "{\"sucesso\":false,"
                        + "\"mensagem\":\"O pedido não possui itens.\"}"
                );
                return;
            }

            String codigoCompra = UUID.randomUUID().toString();

            PedidoDAO pedidoDAO = new PedidoDAO();
            PagamentoDAO pagamentoDAO = new PagamentoDAO();
            ProdutoDAO produtoDAO = new ProdutoDAO();
            EnderecoDAO enderecoDAO = new EnderecoDAO();

            BigDecimal subtotal = BigDecimal.ZERO;
            BigDecimal total;
            BigDecimal trocoDevolver = BigDecimal.ZERO;

            int primeiroPedidoId = 0;

            try (Connection con = Conexao.getConexao()) {

                con.setAutoCommit(false);

                try {

                    // BUSCAR ENDEREÇO PRINCIPAL
                    Endereco endereco =
                            enderecoDAO.buscarPrincipal(con, usuarioId);

                    // TESTE PARA IDENTIFICAR O PROBLEMA
                    System.out.println(
                            "========== TESTE ENDERECO =========="
                    );

                    System.out.println(
                            "ID DO USUARIO: " + usuarioId
                    );

                    if (endereco == null) {

                        System.out.println(
                                "ENDERECO: NULL"
                        );

                        throw new SQLException(
                                "Nenhum endereço principal encontrado. "
                                + "Cadastre ou selecione um endereço antes de comprar."
                        );
                    }

                    System.out.println(
                            "RUA: " + endereco.getRua()
                    );

                    System.out.println(
                            "NUMERO: " + endereco.getNumero()
                    );

                    System.out.println(
                            "BAIRRO: " + endereco.getBairro()
                    );

                    System.out.println(
                            "CIDADE: " + endereco.getCidade()
                    );

                    System.out.println(
                            "ESTADO: " + endereco.getEstado()
                    );

                    System.out.println(
                            "CEP: " + endereco.getCep()
                    );

                    System.out.println(
                            "===================================="
                    );

                    // VALIDAR ENDEREÇO
                    if (endereco.getRua() == null
                            || endereco.getRua().trim().isEmpty()
                            || endereco.getCidade() == null
                            || endereco.getCidade().trim().isEmpty()) {

                        throw new SQLException(
                                "O endereço principal está incompleto."
                        );
                    }

                    // PERCORRER OS PRODUTOS
                    for (com.google.gson.JsonElement elemento
                            : dados.getAsJsonArray("itens")) {

                        JsonObject item = elemento.getAsJsonObject();

                        if (!item.has("id") || !item.has("qtd")) {
                            throw new SQLException(
                                    "Produto sem identificação ou quantidade."
                            );
                        }

                        int idProduto = item.get("id").getAsInt();
                        int quantidade = item.get("qtd").getAsInt();

                        if (idProduto <= 0 || quantidade <= 0) {
                            throw new SQLException(
                                    "Produto ou quantidade inválida."
                            );
                        }

                        Produto produto =
                                produtoDAO.consultarPorId(con, idProduto);

                        if (produto == null) {
                            throw new SQLException(
                                    "Produto não encontrado: " + idProduto
                            );
                        }

                        if (!produto.isDisponivel()
                                || produto.getQuantidade() < quantidade) {

                            throw new SQLException(
                                    "Estoque insuficiente para o produto: "
                                    + produto.getNome()
                            );
                        }

                        if (!produtoDAO.baixarEstoque(
                                con, idProduto, quantidade)) {

                            throw new SQLException(
                                    "Não foi possível atualizar o estoque de: "
                                    + produto.getNome()
                            );
                        }

                        BigDecimal preco =
                                BigDecimal.valueOf(produto.getPreco());

                        if (preco.compareTo(BigDecimal.ZERO) <= 0) {
                            throw new SQLException(
                                    "Preço inválido para o produto: "
                                    + produto.getNome()
                            );
                        }

                        Pedido pedido = new Pedido();

                        pedido.setNome(produto.getNome());
                        pedido.setQuantidade(quantidade);
                        pedido.setPreco(preco);
                        pedido.setDataPedido(LocalDate.now());
                        pedido.setStatus("Pendente");

                        pedido.setObservacao(
                                precisaTroco
                                ? "Troco para R$ " + valorTroco
                                : "Não precisa de troco"
                        );

                        pedido.setDescricao(
                                "Forma de pagamento: " + formaBanco
                        );

                        pedido.setUsuarioId(usuarioId);
                        pedido.setCodigoCompra(codigoCompra);

                        // COPIAR ENDEREÇO PARA O PEDIDO
                        pedido.setEnderecoCep(endereco.getCep());
                        pedido.setEnderecoRua(endereco.getRua());
                        pedido.setEnderecoNumero(endereco.getNumero());
                        pedido.setEnderecoBairro(endereco.getBairro());
                        pedido.setEnderecoCidade(endereco.getCidade());
                        pedido.setEnderecoEstado(endereco.getEstado());
                        pedido.setEnderecoComplemento(
                                endereco.getComplemento()
                        );

                        // CONFERIR ENDEREÇO ANTES DE GRAVAR
                        System.out.println(
                                "ENDERECO NO PEDIDO: "
                                + pedido.getEnderecoRua()
                        );

                        // CADASTRAR PEDIDO
                        int id = pedidoDAO.cadastrar(con, pedido);

                        if (primeiroPedidoId == 0) {
                            primeiroPedidoId = id;
                        }

                        subtotal = subtotal.add(
                                preco.multiply(
                                        BigDecimal.valueOf(quantidade)
                                )
                        );
                    }

                    // CALCULAR TOTAL
                    total = subtotal.add(TAXA_ENTREGA);

                    if (precisaTroco
                            && valorTroco.compareTo(total) < 0) {

                        throw new SQLException(
                                "O valor informado para troco deve ser "
                                + "maior ou igual ao total da compra."
                        );
                    }

                    if (precisaTroco) {
                        trocoDevolver = valorTroco.subtract(total);
                    }

                    // CADASTRAR PAGAMENTO
                    Pagamento pagamento = new Pagamento();

                    pagamento.setPedido_id(primeiroPedidoId);
                    pagamento.setValor(total);
                    pagamento.setForma_pagamento(formaBanco);

                    pagamento.setMomento_pagamento(
                            formaPagamento.equals("dinheiro")
                            ? "Na entrega"
                            : "No ato da compra"
                    );

                    pagamento.setStatus_pagamento("Pendente");
                    pagamento.setDataPagamento(null);
                    pagamento.setIdentificador_transacao(null);

                    pagamentoDAO.cadastrar(con, pagamento);

                    con.commit();

                } catch (Exception e) {

                    con.rollback();
                    throw e;
                }
            }

            // RETORNO DE SUCESSO
            JsonObject resultado = new JsonObject();

            resultado.addProperty("sucesso", true);
            resultado.addProperty("codigoCompra", codigoCompra);
            resultado.addProperty("total", total);

            resultado.addProperty(
                    "valorPago",
                    precisaTroco ? valorTroco : BigDecimal.ZERO
            );

            resultado.addProperty("troco", trocoDevolver);

            resultado.addProperty(
                    "mensagem",
                    "Pedido cadastrado com sucesso!"
            );

            response.getWriter().write(
                    gson.toJson(resultado)
            );

        } catch (Exception e) {

            e.printStackTrace();

            response.setStatus(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR
            );

            JsonObject erro = new JsonObject();

            erro.addProperty("sucesso", false);

            erro.addProperty(
                    "mensagem",
                    "Erro ao finalizar pedido: " + e.getMessage()
            );

            erro.addProperty("erro", e.getMessage());

            response.getWriter().write(
                    gson.toJson(erro)
            );
        }
    }
}
