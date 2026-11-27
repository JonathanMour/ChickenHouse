
package controller;

import DAO.UsuarioDAO;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.Usuario;

@WebServlet("/ClienteController")
public class Cliente_Controller extends HttpServlet {

    private void retornarCadastro(HttpServletRequest request,
                                  HttpServletResponse response,
                                  String erro) throws IOException {

        response.sendRedirect(
                request.getContextPath() + "/cadastro.html?erro=" + erro
        );
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        String op = request.getParameter("op");

        try {
            UsuarioDAO dao = new UsuarioDAO();

            if ("Cadastrar".equals(op)) {

                String nome = request.getParameter("nome");
                String cpf = request.getParameter("cpf");
                String email = request.getParameter("email");
                String telefone = request.getParameter("telefone");
                String senha = request.getParameter("senha");
                String confirmarSenha = request.getParameter("confirmar_senha");

                String cep = request.getParameter("endereco_cep");
                String rua = request.getParameter("endereco_rua");
                String numero = request.getParameter("endereco_numero");
                String bairro = request.getParameter("endereco_bairro");
                String cidade = request.getParameter("endereco_cidade");
                String estado = request.getParameter("endereco_estado");
                String complemento = request.getParameter("endereco_complemento");

                if (nome == null || cpf == null || email == null
                        || telefone == null || senha == null
                        || confirmarSenha == null || cep == null
                        || rua == null || numero == null || bairro == null
                        || cidade == null || estado == null) {
                    retornarCadastro(request, response, "campos");
                    return;
                }

                nome = nome.trim();
                cpf = cpf.replaceAll("\\D", "");
                email = email.trim();
                telefone = telefone.replaceAll("\\D", "");
                cep = cep.replaceAll("\\D", "");
                rua = rua.trim();
                numero = numero.trim();
                bairro = bairro.trim();
                cidade = cidade.trim();
                estado = estado.trim().toUpperCase();
                complemento = complemento == null ? "" : complemento.trim();

                if (nome.isEmpty() || cpf.isEmpty() || email.isEmpty()
                        || telefone.isEmpty() || senha.trim().isEmpty()
                        || cep.isEmpty() || rua.isEmpty() || numero.isEmpty()
                        || bairro.isEmpty() || cidade.isEmpty() || estado.isEmpty()) {
                    retornarCadastro(request, response, "campos");
                    return;
                }

                if (cpf.length() != 11) {
                    retornarCadastro(request, response, "cpf");
                    return;
                }

                if (telefone.length() < 10 || telefone.length() > 11) {
                    retornarCadastro(request, response, "telefone");
                    return;
                }

                if (senha.length() < 6) {
                    retornarCadastro(request, response, "senha");
                    return;
                }

                if (!senha.equals(confirmarSenha)) {
                    retornarCadastro(request, response, "confirmacao");
                    return;
                }

                if (cep.length() != 8 || estado.length() != 2) {
                    retornarCadastro(request, response, "endereco");
                    return;
                }

                if (dao.existeUsuario(cpf, email)) {
                    retornarCadastro(request, response, "cadastro-duplicado");
                    return;
                }

                Usuario u = new Usuario();
                u.setNome(nome);
                u.setCpf(cpf);
                u.setEmail(email);
                u.setTelefone(telefone);
                u.setSenha(senha);

                dao.cadastrarComEndereco(
                        u, cep, rua, numero, bairro,
                        cidade, estado, complemento
                );

                Usuario usuario = dao.consultarPorEmail(email);

                if (usuario == null) {
                    retornarCadastro(request, response, "recuperacao");
                    return;
                }

                HttpSession sessao = request.getSession(true);
                sessao.setAttribute("usuario", usuario);
                sessao.setAttribute("perfil", usuario.getPerfil());

                response.sendRedirect(request.getContextPath() + "/index.html");
                return;
            }

            if ("Deletar".equals(op)) {
                int id = Integer.parseInt(request.getParameter("txtid"));
                dao.Deletar(id);
                response.getWriter().println("Usuário excluído com sucesso!");
                return;
            }

            if ("Atualizar".equals(op)) {
                Usuario u = new Usuario();

                u.setId(Integer.parseInt(request.getParameter("id")));
                u.setNome(request.getParameter("nome"));
                u.setCpf(request.getParameter("cpf").replaceAll("\\D", ""));
                u.setEmail(request.getParameter("email"));
                u.setTelefone(request.getParameter("telefone").replaceAll("\\D", ""));
                u.setSenha(request.getParameter("senha"));

                if (dao.existeOutroUsuario(u.getCpf(), u.getEmail(), u.getId())) {
                    response.getWriter().println("CPF ou e-mail já utilizado por outro usuário!");
                    return;
                }

                dao.atualizar(u);
                response.getWriter().println("Usuário atualizado com sucesso!");
                return;
            }

            if ("CONSULTAR BY ID".equals(op)) {
                int id = Integer.parseInt(request.getParameter("txtid"));

                Usuario u = new Usuario();
                u.setId(id);
                u = dao.consultarById(u);

                if (u != null) {
                    response.getWriter().println("<h1>Usuário encontrado!</h1>");
                    response.getWriter().println("<p>ID: " + u.getId() + "</p>");
                    response.getWriter().println("<p>Nome: " + u.getNome() + "</p>");
                    response.getWriter().println("<p>CPF: " + u.getCpf() + "</p>");
                    response.getWriter().println("<p>Email: " + u.getEmail() + "</p>");
                    response.getWriter().println("<p>Telefone: " + u.getTelefone() + "</p>");
                } else {
                    response.getWriter().println("Usuário não encontrado!");
                }
                return;
            }

            response.sendError(HttpServletResponse.SC_BAD_REQUEST,
                    "Operação inválida.");

        } catch (Exception e) {
            e.printStackTrace();

            if ("Cadastrar".equals(op)) {
                retornarCadastro(request, response, "servidor");
                return;
            }

            response.sendError(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Erro ao realizar operação."
            );
        }
    }
}
