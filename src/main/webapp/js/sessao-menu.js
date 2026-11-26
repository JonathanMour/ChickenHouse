
document.addEventListener("DOMContentLoaded", async () => {

    const nomeMenu = document.getElementById("nome-menu");
    const menu = document.querySelector(".menu");

    if (!nomeMenu || !menu) return;

    try {
        const resposta = await fetch("SessaoServlet", {
            credentials: "same-origin",
            cache: "no-store"
        });

        const usuario = await resposta.json();

        menu.querySelectorAll(".link-dashboard").forEach(link => link.remove());

        if (usuario.logado) {

    const primeiroNome = usuario.nome.trim().split(/\s+/)[0];

    nomeMenu.textContent = "👤 " + primeiroNome;
    nomeMenu.href = "perfil.html";

    if (
        usuario.perfil.trim().toUpperCase() === "ADMIN" &&
        !window.location.pathname.endsWith("/admin.html")
    ) {

        const linkDashboard = document.createElement("a");

        linkDashboard.href = "admin.html";
        linkDashboard.className = "link-dashboard";
        linkDashboard.textContent = "📊 Dashboard";

        const linkSobre = menu.querySelector('a[href="sobre.html"]');

        if (linkSobre) {
            menu.insertBefore(linkDashboard, linkSobre);
        } else {
            menu.appendChild(linkDashboard);
        }
    }


        } else {
            nomeMenu.textContent = "👤 Entrar";
            nomeMenu.href = "cadastro.html";
        }

    } catch (erro) {
        console.error("Erro ao carregar usuário:", erro);
    }

});
