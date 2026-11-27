
package controller;

import DAO.EnderecoDAO;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.Endereco;
import model.Usuario;
import com.google.gson.Gson;

@WebServlet("/EnderecoServlet")
public class EnderecoServlet extends HttpServlet {

    private final Gson gson = new Gson();

    private Usuario obterUsuario(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);

        if (sessao == null || sessao.getAttribute("usuario") == null) {
            return null;
        }

        return (Usuario) sessao.getAttribute("usuario");
    }

    private void responderJSON(HttpServletResponse response, Object objeto)
            throws IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try (PrintWriter out = response.getWriter()) {
            out.print(gson.toJson(objeto));
        }
    }

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        response.setCharacterEncoding("UTF-8");

        Usuario usuario = obterUsuario(request);

        if (usuario == null) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        String op = request.getParameter("op");

        if ("Listar".equals(op)) {
            try {
                EnderecoDAO dao = new EnderecoDAO();

                List<Endereco> enderecos =
                        dao.listarPorUsuario(usuario.getId());

                responderJSON(response, enderecos);

            } catch (Exception e) {
                e.printStackTrace();
                response.sendError(
                        HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                        "Erro ao listar endereços."
                );
            }
        } else {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST);
        }
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        Usuario usuario = obterUsuario(request);

        if (usuario == null) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        String op = request.getParameter("op");

        try {
            EnderecoDAO dao = new EnderecoDAO();

            if ("Adicionar".equals(op)) {
                Endereco endereco = criarEndereco(request);
                endereco.setUsuarioId(usuario.getId());

                dao.adicionar(endereco);

                responderJSON(response, resultado(true,
                        "Endereço cadastrado com sucesso."));
                return;
            }

            if ("Atualizar".equals(op)) {
                int id = Integer.parseInt(request.getParameter("id"));

                Endereco endereco = criarEndereco(request);
                endereco.setId(id);
                endereco.setUsuarioId(usuario.getId());

                dao.atualizar(endereco);

                responderJSON(response, resultado(true,
                        "Endereço atualizado com sucesso."));
                return;
            }

            if ("Excluir".equals(op)) {
                int id = Integer.parseInt(request.getParameter("id"));

                dao.excluir(id, usuario.getId());

                responderJSON(response, resultado(true,
                        "Endereço excluído com sucesso."));
                return;
            }

            if ("Principal".equals(op)) {
                int id = Integer.parseInt(request.getParameter("id"));

                dao.definirPrincipal(id, usuario.getId());

                responderJSON(response, resultado(true,
                        "Endereço principal atualizado."));
                return;
            }

            response.sendError(HttpServletResponse.SC_BAD_REQUEST);

        } catch (Exception e) {
            e.printStackTrace();

            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            responderJSON(response, resultado(false,
                    "Erro ao realizar operação com endereço."));
        }
    }

    private Endereco criarEndereco(HttpServletRequest request) {
        Endereco endereco = new Endereco();

        endereco.setCep(request.getParameter("cep"));
        endereco.setRua(request.getParameter("rua"));
        endereco.setNumero(request.getParameter("numero"));
        endereco.setBairro(request.getParameter("bairro"));
        endereco.setCidade(request.getParameter("cidade"));
        endereco.setEstado(request.getParameter("estado"));
        endereco.setComplemento(request.getParameter("complemento"));

        return endereco;
    }

    private Resultado resultado(boolean sucesso, String mensagem) {
        return new Resultado(sucesso, mensagem);
    }

    private static class Resultado {
        private boolean sucesso;
        private String mensagem;

        public Resultado(boolean sucesso, String mensagem) {
            this.sucesso = sucesso;
            this.mensagem = mensagem;
        }
    }
}
