
package controller;

import DAO.PedidoDAO;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import com.google.gson.JsonSerializer;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import model.Pedido;
import model.Usuario;

@WebServlet("/PedidosUsuarioServlet")
public class PedidosUsuarioServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        HttpSession sessao = request.getSession(true);

        if (sessao.getAttribute("usuario") == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().write("{\"erro\":\"Usuário não autenticado\"}");
            return;
        }

        Usuario usuario = (Usuario) sessao.getAttribute("usuario");

        try {
            PedidoDAO dao = new PedidoDAO();

            List<Pedido> pedidos =
                    dao.listarPorUsuario(usuario.getId());

            Map<String, BigDecimal> totais =
                    dao.listarTotaisPagamentoPorUsuario(usuario.getId());

            Gson gson = new GsonBuilder()
                    .registerTypeAdapter(
                            LocalDate.class,
                            (JsonSerializer<LocalDate>) (data, tipo, contexto)
                            -> new JsonPrimitive(data.toString())
                    )
                    .create();

            JsonArray resultado = new JsonArray();

            for (Pedido pedido : pedidos) {

                JsonObject objeto =
                        gson.toJsonTree(pedido).getAsJsonObject();

                BigDecimal totalCompra =
                        totais.get(pedido.getCodigoCompra());

                if (totalCompra != null) {
                    objeto.addProperty("totalCompra", totalCompra);
                }

                resultado.add(objeto);
            }

            response.getWriter().write(gson.toJson(resultado));

        } catch (ClassNotFoundException | SQLException e) {

            response.setStatus(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR
            );

            response.getWriter().write(
                    "{\"erro\":\"Erro ao consultar pedidos\"}"
            );

            e.printStackTrace();
        }
    }
}
