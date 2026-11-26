
package controller;

import DAO.UsuarioDAO;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.UUID;
import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import javax.servlet.http.Part;
import model.Usuario;

@WebServlet("/FotoPerfilServlet")
@MultipartConfig(
    fileSizeThreshold = 1024 * 1024,
    maxFileSize = 5 * 1024 * 1024,
    maxRequestSize = 6 * 1024 * 1024
)
public class FotoPerfilServlet extends HttpServlet {

    private String obterPastaFotos() {
        return System.getProperty("user.home")
                + File.separator + "ChickenHouseUploads"
                + File.separator + "perfil";
    }

    private void responderJson(
            HttpServletResponse response,
            int status,
            boolean sucesso,
            String mensagem
    ) throws IOException {

        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        response.getWriter().write(
            "{\"sucesso\":" + sucesso
            + ",\"mensagem\":\"" + mensagem + "\"}"
        );
    }

    // SALVAR OU REMOVER FOTO
    @Override
    protected void doPost(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        HttpSession sessao = request.getSession(false);

        String acao = request.getParameter("acao");

        // Verifica se existe usuário logado
        if (sessao == null || sessao.getAttribute("usuario") == null) {

            if ("remover".equals(acao)) {
                responderJson(
                    response,
                    HttpServletResponse.SC_UNAUTHORIZED,
                    false,
                    "Sua sessão expirou. Entre novamente."
                );
            } else {
                response.sendRedirect(
                    request.getContextPath() + "/cadastro.html"
                );
            }

            return;
        }

        Usuario usuario = (Usuario) sessao.getAttribute("usuario");

        // ==========================================
        // REMOVER FOTO
        // ==========================================

        if ("remover".equals(acao)) {

            String nomeAntigo = usuario.getFotoPerfil();

            try {

                UsuarioDAO dao = new UsuarioDAO();

                // Remove a referência da foto no banco
                dao.atualizarFotoPerfil(usuario.getId(), null);

                // Atualiza a sessão
                usuario.setFotoPerfil(null);
                sessao.setAttribute("usuario", usuario);

                // Apaga o arquivo físico
                if (nomeAntigo != null && !nomeAntigo.trim().isEmpty()
                        && nomeAntigo.equals(new File(nomeAntigo).getName())
                        && nomeAntigo.startsWith(
                            "usuario_" + usuario.getId() + "_"
                        )) {

                    File arquivo = new File(
                        obterPastaFotos(),
                        nomeAntigo
                    );

                    if (arquivo.isFile() && !arquivo.delete()) {
                        System.err.println(
                            "Não foi possível excluir o arquivo: "
                            + arquivo.getAbsolutePath()
                        );
                    }
                }

                responderJson(
                    response,
                    HttpServletResponse.SC_OK,
                    true,
                    "Foto removida com sucesso!"
                );

            } catch (Exception e) {

                e.printStackTrace();

                responderJson(
                    response,
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    false,
                    "Não foi possível remover a foto."
                );
            }

            return;
        }

        // ==========================================
        // SALVAR FOTO
        // ==========================================

        try {

            Part foto = request.getPart("foto");

            if (foto == null || foto.getSize() == 0) {
                response.sendRedirect(
                    request.getContextPath() + "/perfil.html"
                );
                return;
            }

            String tipo = foto.getContentType();
            String extensao;

            if ("image/jpeg".equals(tipo)) {
                extensao = ".jpg";
            } else if ("image/png".equals(tipo)) {
                extensao = ".png";
            } else if ("image/webp".equals(tipo)) {
                extensao = ".webp";
            } else {
                response.sendError(
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Formato de imagem não permitido."
                );
                return;
            }

            String nomeArquivo = "usuario_" + usuario.getId()
                    + "_" + UUID.randomUUID() + extensao;

            File diretorio = new File(obterPastaFotos());

            if (!diretorio.exists() && !diretorio.mkdirs()) {
                throw new IOException(
                    "Não foi possível criar a pasta de fotos."
                );
            }

            File arquivo = new File(diretorio, nomeArquivo);

            foto.write(arquivo.getAbsolutePath());

            UsuarioDAO dao = new UsuarioDAO();

            dao.atualizarFotoPerfil(usuario.getId(), nomeArquivo);

            usuario.setFotoPerfil(nomeArquivo);
            sessao.setAttribute("usuario", usuario);

            sessao.setAttribute(
                "mensagem",
                "Foto de perfil atualizada com sucesso!"
            );

            response.sendRedirect(
                request.getContextPath() + "/perfil.html"
            );

        } catch (Exception e) {

            e.printStackTrace();

            sessao.setAttribute(
                "mensagem",
                "Não foi possível atualizar a foto de perfil."
            );

            response.sendRedirect(
                request.getContextPath() + "/perfil.html"
            );
        }
    }

    // ==========================================
    // EXIBIR FOTO
    // ==========================================

    @Override
    protected void doGet(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        HttpSession sessao = request.getSession(false);

        if (sessao == null || sessao.getAttribute("usuario") == null) {
            response.sendError(
                HttpServletResponse.SC_UNAUTHORIZED
            );
            return;
        }

        Usuario usuario = (Usuario) sessao.getAttribute("usuario");

        String nomeArquivo = usuario.getFotoPerfil();

        if (nomeArquivo == null || nomeArquivo.trim().isEmpty()
                || !nomeArquivo.equals(new File(nomeArquivo).getName())
                || !nomeArquivo.startsWith(
                    "usuario_" + usuario.getId() + "_"
                )) {

            response.sendError(
                HttpServletResponse.SC_NOT_FOUND
            );
            return;
        }

        File arquivo = new File(obterPastaFotos(), nomeArquivo);

        if (!arquivo.isFile()) {
            response.sendError(
                HttpServletResponse.SC_NOT_FOUND
            );
            return;
        }

        String tipo = getServletContext().getMimeType(nomeArquivo);

        if (tipo == null || !tipo.startsWith("image/")) {
            response.sendError(
                HttpServletResponse.SC_UNSUPPORTED_MEDIA_TYPE
            );
            return;
        }

        response.setContentType(tipo);
        response.setHeader("Cache-Control", "no-store");

        Files.copy(
            arquivo.toPath(),
            response.getOutputStream()
        );
    }
}
