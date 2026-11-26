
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
import model.Perfil;
import org.mindrot.jbcrypt.BCrypt;

@WebServlet("/LoginServlet")
public class LoginServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        String email = request.getParameter("login_email");
        String senha = request.getParameter("login_senha");

        try {
            UsuarioDAO dao = new UsuarioDAO();
            Usuario usuario = dao.consultarPorEmail(email);

            if (usuario == null || senha == null
                    || usuario.getSenha() == null
                    || !BCrypt.checkpw(senha, usuario.getSenha())) {

                response.sendRedirect(
                    request.getContextPath() + "/cadastro.html?erro=login"
                );
                return;
            }

            HttpSession sessao = request.getSession(true);

            sessao.setAttribute("usuario", usuario);
            sessao.setAttribute("perfil", usuario.getPerfil());

            if (usuario.getPerfil() == Perfil.ADMIN) {
                response.sendRedirect(
                    request.getContextPath() + "/admin.html"
                );
            } else {
                response.sendRedirect(
                    request.getContextPath() + "/index.html"
                );
            }

        } catch (Exception e) {
            e.printStackTrace();
            response.sendError(
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Erro ao realizar login."
            );
        }
    }
}
