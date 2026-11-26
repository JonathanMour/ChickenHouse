
package controller;

import DAO.PedidoDAO;
import com.google.gson.Gson;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.Usuario;
import model.Perfil;

@WebServlet("/RelatorioVendasServlet")
public class RelatorioVendasServlet extends HttpServlet {

    private final Gson gson = new Gson();

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        HttpSession sessao = request.getSession(false);

        if (sessao == null || sessao.getAttribute("usuario") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().write(
                "{\"erro\":\"Usuário não autenticado\"}"
            );
            return;
        }

        Usuario usuario = (Usuario) sessao.getAttribute("usuario");

        if (usuario.getPerfil() != Perfil.ADMIN) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.getWriter().write(
                "{\"erro\":\"Acesso permitido somente ao administrador\"}"
            );
            return;
        }

        try {
            PedidoDAO dao = new PedidoDAO();

            List<Map<String, Object>> vendas =
                    dao.listarRelatorioVendas();

            response.getWriter().write(gson.toJson(vendas));

        } catch (ClassNotFoundException | SQLException e) {
            e.printStackTrace();

            response.setStatus(
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR
            );

            response.getWriter().write(
                "{\"erro\":\"Não foi possível carregar o relatório\"}"
            );
        }
    }
}
