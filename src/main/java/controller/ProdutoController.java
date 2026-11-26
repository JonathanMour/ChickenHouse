
package controller;

import DAO.ProdutoDAO;
import com.google.gson.Gson;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;
import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.Part;
import model.Produto;

@WebServlet("/ProdutoController")
@MultipartConfig(
    fileSizeThreshold = 1024 * 1024,
    maxFileSize = 5 * 1024 * 1024,
    maxRequestSize = 6 * 1024 * 1024
)
public class ProdutoController extends HttpServlet {

    private final ProdutoDAO produtoDAO = new ProdutoDAO();
    private final Gson gson = new Gson();

    @Override
    protected void doGet(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        String operacao = request.getParameter("op");

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            if ("listarDisponiveis".equals(operacao)) {
                List<Produto> produtos = produtoDAO.listarDisponiveis();
                response.getWriter().write(gson.toJson(produtos));

            } else if ("listarTodos".equals(operacao)) {
                List<Produto> produtos = produtoDAO.listarTodos();
                response.getWriter().write(gson.toJson(produtos));

            } else {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"Operação inválida.\"}");
            }

        } catch (SQLException | ClassNotFoundException e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("{\"erro\":\"Erro ao consultar produtos.\"}");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        String operacao = request.getParameter("op");

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            if ("cadastrar".equals(operacao)) {

                Produto produto = montarProduto(request);
                produto.setFoto(salvarFoto(request.getPart("foto")));

                produtoDAO.cadastrar(produto);

                response.getWriter().write(
                    "{\"mensagem\":\"Produto cadastrado com sucesso!\"}"
                );

            } else if ("atualizar".equals(operacao)) {

                int id = Integer.parseInt(request.getParameter("id"));

                Produto existente = produtoDAO.consultarPorId(id);

                if (existente == null) {
                    response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    response.getWriter().write(
                        "{\"erro\":\"Produto não encontrado.\"}"
                    );
                    return;
                }

                Produto produto = montarProduto(request);
                produto.setId(id);

                // Mantém a foto atual caso nenhuma nova seja enviada.
                produto.setFoto(existente.getFoto());

                Part arquivo = request.getPart("foto");

                if (arquivo != null && arquivo.getSize() > 0) {
                    produto.setFoto(salvarFoto(arquivo));
                }

                boolean atualizado = produtoDAO.atualizar(produto);

                if (atualizado) {
                    response.getWriter().write(
                        "{\"mensagem\":\"Produto atualizado com sucesso!\"}"
                    );
                } else {
                    response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    response.getWriter().write(
                        "{\"erro\":\"Produto não encontrado.\"}"
                    );
                }

            } else if ("excluir".equals(operacao)) {

                int id = Integer.parseInt(request.getParameter("id"));

                boolean excluido = produtoDAO.excluir(id);

                if (excluido) {
                    response.getWriter().write(
                        "{\"mensagem\":\"Produto excluído com sucesso!\"}"
                    );
                } else {
                    response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    response.getWriter().write(
                        "{\"erro\":\"Produto não encontrado.\"}"
                    );
                }

            } else {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.getWriter().write("{\"erro\":\"Operação inválida.\"}");
            }

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write(
                "{\"erro\":\"Verifique os valores informados.\"}"
            );

        } catch (IllegalArgumentException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.getWriter().write(
                gson.toJson(new ErroResposta(e.getMessage()))
            );

        } catch (SQLException | ClassNotFoundException e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write(
                "{\"erro\":\"Erro ao processar produto.\"}"
            );
        }
    }

    private Produto montarProduto(HttpServletRequest request) {

        Produto produto = new Produto();

        produto.setNome(request.getParameter("nome"));
        produto.setDescricao(request.getParameter("descricao"));
        produto.setCategoria(request.getParameter("categoria"));
        produto.setPreco(Double.parseDouble(request.getParameter("preco")));
        produto.setQuantidade(Integer.parseInt(request.getParameter("quantidade")));
        produto.setDisponivel(
            Boolean.parseBoolean(request.getParameter("disponivel"))
        );

        return produto;
    }

    private String salvarFoto(Part arquivo) throws IOException {

        if (arquivo == null || arquivo.getSize() == 0) {
            return "";
        }

        String tipo = arquivo.getContentType();
        String extensao;

        if ("image/jpeg".equalsIgnoreCase(tipo)) {
            extensao = ".jpg";
        } else if ("image/png".equalsIgnoreCase(tipo)) {
            extensao = ".png";
        } else if ("image/webp".equalsIgnoreCase(tipo)) {
            extensao = ".webp";
        } else {
            throw new IllegalArgumentException(
                "Selecione uma imagem PNG, JPG ou WEBP."
            );
        }

        String nomeArquivo = UUID.randomUUID().toString() + extensao;

        String diretorio = getServletContext().getRealPath("/uploads/produtos");

        if (diretorio == null) {
            throw new IOException("Não foi possível localizar a pasta de uploads.");
        }

        Path caminhoDiretorio = Paths.get(diretorio);
        Files.createDirectories(caminhoDiretorio);

        arquivo.write(caminhoDiretorio.resolve(nomeArquivo).toString());

        return "uploads/produtos/" + nomeArquivo;
    }

    private static class ErroResposta {
        private final String erro;

        ErroResposta(String erro) {
            this.erro = erro;
        }
    }
}
