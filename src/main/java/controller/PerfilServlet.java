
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

@WebServlet("/PerfilServlet")
public class PerfilServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        HttpSession sessao = request.getSession(false);

        // Verifica se existe um usuário logado
        if (sessao == null || sessao.getAttribute("usuario") == null) {
            response.sendRedirect(request.getContextPath() + "/cadastro.html");
            return;
        }

        Usuario usuario = (Usuario) sessao.getAttribute("usuario");

        // Recebe os dados enviados pelo formulário HTML
        String nome = request.getParameter("nome");
        String email = request.getParameter("email");

        // Valida os campos
        if (nome == null || nome.trim().isEmpty()
                || email == null || email.trim().isEmpty()) {

            sessao.setAttribute("mensagem", "Preencha todos os campos.");

            response.sendRedirect(request.getContextPath() + "/perfil.html");
            return;
        }

        usuario.setNome(nome.trim());
        usuario.setEmail(email.trim());

        try {
            UsuarioDAO dao = new UsuarioDAO();

            dao.atualizarPerfil(usuario);

            // Atualiza os dados do usuário na sessão
            sessao.setAttribute("usuario", usuario);
            sessao.setAttribute("mensagem", "Perfil atualizado com sucesso!");

        } catch (Exception e) {
            e.printStackTrace();

            sessao.setAttribute(
                "mensagem",
                "Erro ao atualizar os dados. Verifique se o e-mail já está cadastrado."
            );
        }

        response.sendRedirect(request.getContextPath() + "/perfil.html");
    }
}
