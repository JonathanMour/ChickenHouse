
package controller;

import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.Usuario;

@WebServlet("/SessaoServlet")
public class SessaoServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        HttpSession sessao = request.getSession(false);

        if (sessao == null || sessao.getAttribute("usuario") == null) {
            response.getWriter().write("{\"logado\":false}");
            return;
        }

        Usuario usuario = (Usuario) sessao.getAttribute("usuario");

        String nome = usuario.getNome() != null ? usuario.getNome() : "";
        String email = usuario.getEmail() != null ? usuario.getEmail() : "";
        String telefone = usuario.getTelefone() != null ? usuario.getTelefone() : "";
        String cpf = usuario.getCpf() != null ? usuario.getCpf() : "";
        String fotoPerfil = usuario.getFotoPerfil() != null
                ? usuario.getFotoPerfil() : "";

        String perfil = usuario.getPerfil() != null
                ? usuario.getPerfil().name() : "";

        String mensagem = (String) sessao.getAttribute("mensagem");

        sessao.removeAttribute("mensagem");

        response.getWriter().write(
            "{"
            + "\"logado\":true,"
            + "\"nome\":\"" + escaparJSON(nome) + "\","
            + "\"email\":\"" + escaparJSON(email) + "\","
            + "\"telefone\":\"" + escaparJSON(telefone) + "\","
            + "\"cpf\":\"" + escaparJSON(cpf) + "\","
            + "\"fotoPerfil\":\"" + escaparJSON(fotoPerfil) + "\","
            + "\"perfil\":\"" + escaparJSON(perfil) + "\","
            + "\"mensagem\":\"" + escaparJSON(mensagem != null ? mensagem : "") + "\""
            + "}"
        );
    }

    private String escaparJSON(String valor) {
        return valor.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r")
                    .replace("\t", "\\t");
    }
}
