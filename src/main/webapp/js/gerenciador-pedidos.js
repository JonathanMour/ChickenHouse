
document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("container-pedidos");
    const btnAtualizar = document.getElementById("btn-atualizar-pedidos");
    const toast = document.getElementById("toast-aviso");
    const API = "GerenciadorPedidosServlet";

    let pedidos = [];
    let filtroAtual = "todos";
    let toastTimer = null;

    function escaparHTML(valor) {
        return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[caractere]);
    }

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function mostrarToast(mensagem) {
        if (!toast) return;

        toast.textContent = mensagem;
        toast.classList.add("visivel");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.classList.remove("visivel");
        }, 3000);
    }

    async function requisicao(url, configuracao = {}) {
        const resposta = await fetch(url, configuracao);
        const texto = await resposta.text();

        let dados;

        try {
            dados = texto ? JSON.parse(texto) : null;
        } catch (erro) {
            dados = texto;
        }

        if (!resposta.ok) {
            throw new Error(
                dados?.erro || dados?.mensagem || "Não foi possível realizar a operação."
            );
        }

        return dados;
    }

    function normalizarStatus(status) {
        return String(status || "Pendente").trim().toLowerCase();
    }

    function classeStatus(status) {
        const valor = normalizarStatus(status);

        if (valor === "preparando") return "preparando";
        if (valor === "a caminho") return "a-caminho";
        if (valor === "entregue") return "entregue";

        return "pendente";
    }

    function atualizarContadores() {
        const total = pedidos.length;

        const pendentes = pedidos.filter(p =>
            normalizarStatus(p.status) === "pendente"
        ).length;

        const andamento = pedidos.filter(p =>
            ["preparando", "a caminho"].includes(normalizarStatus(p.status))
        ).length;

        const entregues = pedidos.filter(p =>
            normalizarStatus(p.status) === "entregue"
        ).length;

        document.getElementById("total-pedidos").textContent = total;
        document.getElementById("pedidos-pendentes").textContent = pendentes;
        document.getElementById("pedidos-andamento").textContent = andamento;
        document.getElementById("pedidos-entregues").textContent = entregues;

        document.getElementById("quantidade-pedidos").textContent =
            `${total} ${total === 1 ? "pedido" : "pedidos"}`;
    }

    function renderizarPedidos() {
        if (!container) return;

        container.innerHTML = "";

        let lista = [...pedidos];

        if (filtroAtual !== "todos") {
            lista = lista.filter(p =>
                normalizarStatus(p.status) === filtroAtual
            );
        }

        document.getElementById("pedidos-vazio")
            ?.classList.toggle("escondida", lista.length > 0);

        if (lista.length === 0) {
            return;
        }

        lista.forEach(pedido => {
            const status = pedido.status || "Pendente";
            const codigoCompra = String(pedido.codigoCompra || "").trim();
            const classe = classeStatus(status);

            const card = document.createElement("article");
            card.className = "pedido-admin-card";

            const itens = String(pedido.itens || "")
                .split(", ")
                .map(item => `<li>${escaparHTML(item)}</li>`)
                .join("");

            card.innerHTML = `
                <div class="pedido-admin-topo">
                    <div>
                        <span class="pedido-admin-codigo">
                            Compra ${escaparHTML(codigoCompra || pedido.pedidoId)}
                        </span>
                        <h3>${escaparHTML(pedido.cliente || "Cliente")}</h3>
                        <p>${escaparHTML(pedido.email || "")}</p>
                        <p>${escaparHTML(pedido.telefone || "")}</p>
                    </div>

                    <span class="pedido-admin-status ${classe}">
                        ${escaparHTML(status)}
                    </span>
                </div>

                <div class="pedido-admin-info">
                    <div>
                        <span>Data do pedido</span>
                        <strong>${escaparHTML(pedido.data || "Não informada")}</strong>
                    </div>

                    <div>
                        <span>Total da compra</span>
                        <strong>${formatarMoeda(pedido.total)}</strong>
                    </div>
                </div>

                <div class="pedido-admin-produtos">
                    <strong>Produtos</strong>
                    <ul>${itens}</ul>
                </div>

                <div class="pedido-admin-acoes">
                    <label>Atualizar andamento</label>

                    <select class="select-status">
                        <option value="Pendente" ${normalizarStatus(status) === "pendente" ? "selected" : ""}>Pendente</option>
                        <option value="Preparando" ${normalizarStatus(status) === "preparando" ? "selected" : ""}>Preparando</option>
                        <option value="A caminho" ${normalizarStatus(status) === "a caminho" ? "selected" : ""}>A caminho</option>
                        <option value="Entregue" ${normalizarStatus(status) === "entregue" ? "selected" : ""}>Entregue</option>
                    </select>

                    <button type="button"
                            class="btn-atualizar-status"
                            data-codigo="${escaparHTML(codigoCompra)}"
                            data-pedido-id="${escaparHTML(pedido.pedidoId)}">
                        Salvar status
                    </button>
                </div>
            `;

            container.appendChild(card);
        });
    }

    async function carregarPedidos() {
        if (!container) return;

        container.innerHTML = "<p>Carregando pedidos...</p>";

        try {
            const resultado = await requisicao(`${API}?op=listar`);

            pedidos = Array.isArray(resultado) ? resultado : [];

            atualizarContadores();
            renderizarPedidos();
        } catch (erro) {
            console.error("Erro ao carregar pedidos:", erro);
            container.innerHTML = "<p>Não foi possível carregar os pedidos.</p>";
            mostrarToast(erro.message);
        }
    }

    async function atualizarStatus(codigoCompra, status, botao) {
        if (!codigoCompra) {
            mostrarToast("O código da compra não foi encontrado.");
            return;
        }

        if (!status) {
            mostrarToast("Selecione um status.");
            return;
        }

        const dados = new URLSearchParams();
        dados.append("codigoCompra", codigoCompra);
        dados.append("status", status);

        try {
            botao.disabled = true;
            botao.textContent = "Salvando...";

            const resposta = await requisicao(`${API}?op=atualizarStatus`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
                },
                body: dados.toString()
            });

            mostrarToast(resposta?.mensagem || "Status atualizado com sucesso!");

            await carregarPedidos();
        } catch (erro) {
            console.error("Erro ao atualizar status:", erro);
            mostrarToast(erro.message);
        } finally {
            botao.disabled = false;
            botao.textContent = "Salvar status";
        }
    }

    container?.addEventListener("click", evento => {
        const botao = evento.target.closest(".btn-atualizar-status");

        if (!botao) return;

        const card = botao.closest(".pedido-admin-card");
        const select = card?.querySelector(".select-status");

        if (!select) {
            mostrarToast("Não foi possível localizar o campo de status.");
            return;
        }

        const codigoCompra = botao.dataset.codigo;
        const status = select.value;

        atualizarStatus(codigoCompra, status, botao);
    });

    document.querySelectorAll("[data-filtro-status]").forEach(botao => {
        botao.addEventListener("click", () => {
            filtroAtual = botao.dataset.filtroStatus;

            document.querySelectorAll("[data-filtro-status]").forEach(item => {
                item.classList.toggle("ativo", item === botao);
            });

            renderizarPedidos();
        });
    });

    btnAtualizar?.addEventListener("click", carregarPedidos);

    carregarPedidos();
});
