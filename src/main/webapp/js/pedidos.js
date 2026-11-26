
document.addEventListener("DOMContentLoaded", () => {

    const telaLista = document.getElementById("tela-lista-pedidos");
    const telaAcompanhar = document.getElementById("tela-acompanhar");
    const btnVoltar = document.getElementById("btn-voltar-pedidos");

    const listaPedidos = document.getElementById("pedidos-lista");
    const botoesFiltro = document.querySelectorAll(".filtro-btn");
    const avisoVazio = document.getElementById("pedidos-vazio");
    const toast = document.getElementById("toast-aviso");

    const acompTitulo = document.getElementById("acomp-titulo");
    const acompSubtitulo = document.getElementById("acomp-subtitulo");
    const acompCodigo = document.getElementById("acomp-codigo");
    const acompEndereco = document.getElementById("acomp-endereco");
    const acompItens = document.getElementById("acomp-itens");
    const acompTotal = document.getElementById("acomp-total");

    let toastTimer = null;
    let pedidosCarregados = [];

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function formatarData(data) {
        if (!data) return "Data não informada";

        const partes = data.split("-");

        if (partes.length !== 3) return data;

        return `${partes[2]}/${partes[1]}/${partes[0]}`;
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

    function normalizarStatus(status) {
        const valor = (status || "").toLowerCase();

        if (valor.includes("entregue")) {
            return "entregue";
        }

        return "andamento";
    }

    function agruparPedidos(pedidos) {
        const grupos = new Map();

        pedidos.forEach((pedido) => {

            const codigo = pedido.codigoCompra || `pedido-${pedido.id}`;

            if (!grupos.has(codigo)) {
                grupos.set(codigo, {
                    codigoCompra: codigo,
                    dataPedido: pedido.dataPedido,
                    status: pedido.status,
                    totalCompra: pedido.totalCompra,
                    itens: []
                });
            }

            const grupo = grupos.get(codigo);

            if (pedido.totalCompra != null) {
                grupo.totalCompra = pedido.totalCompra;
            }

            grupo.itens.push(pedido);
        });

        return Array.from(grupos.values());
    }

    function calcularSubtotal(compra) {
        return compra.itens.reduce((soma, item) => {
            return soma +
                (Number(item.quantidade) || 0) *
                (Number(item.preco) || 0);
        }, 0);
    }

    function calcularTotal(compra) {
        const subtotal = calcularSubtotal(compra);

        if (compra.totalCompra != null) {
            return Number(compra.totalCompra);
        }

        return subtotal;
    }

    function criarElemento(tag, classe, texto) {
        const elemento = document.createElement(tag);

        if (classe) elemento.className = classe;

        if (texto !== undefined) {
            elemento.textContent = texto;
        }

        return elemento;
    }

    function criarCard(compra) {

        const card = criarElemento("article", "pedido-card pedido-clicavel");

        const statusFiltro = normalizarStatus(compra.status);

        card.dataset.status = statusFiltro;

        const topo = criarElemento("div", "pedido-topo");

        const numero = criarElemento(
            "h3",
            "pedido-numero",
            `Compra #${compra.codigoCompra.substring(0, 8)}`
        );

        const status = criarElemento(
            "span",
            "status-badge",
            compra.status || "Pendente"
        );

        topo.append(numero, status);

        const data = criarElemento(
            "p",
            "pedido-data",
            formatarData(compra.dataPedido)
        );

        const itensLista = criarElemento("ul", "pedido-itens");

        compra.itens.forEach((item) => {

            const quantidade = Number(item.quantidade) || 0;
            const preco = Number(item.preco) || 0;
            const subtotal = quantidade * preco;

            const linha = criarElemento(
                "li",
                "",
                `${quantidade}x ${item.nome} - ${formatarMoeda(subtotal)}`
            );

            itensLista.appendChild(linha);
        });

        const subtotal = calcularSubtotal(compra);
        const total = calcularTotal(compra);
        const taxaEntrega = total - subtotal;

        const totalContainer = criarElemento("div", "pedido-total");

        if (taxaEntrega > 0) {
            const taxa = criarElemento(
                "p",
                "pedido-taxa",
                `Taxa de entrega: ${formatarMoeda(taxaEntrega)}`
            );

            card.append(topo, data, itensLista, taxa);
        } else {
            card.append(topo, data, itensLista);
        }

        const totalTexto = criarElemento("span", "", "Total:");
        const totalValor = criarElemento(
            "strong",
            "",
            formatarMoeda(total)
        );

        totalContainer.append(totalTexto, totalValor);

        const repetir = criarElemento(
            "button",
            "btn-repetir",
            "Repetir pedido"
        );

        repetir.type = "button";
        repetir.dataset.pedido = compra.codigoCompra;

        card.append(totalContainer, repetir);

        return card;
    }

    function aplicarFiltro(filtro) {

        const cards = listaPedidos.querySelectorAll(".pedido-card");

        let visiveis = 0;

        cards.forEach((card) => {

            const corresponde =
                filtro === "todos" || card.dataset.status === filtro;

            card.classList.toggle("escondida", !corresponde);

            if (corresponde) visiveis++;
        });

        if (avisoVazio) {
            avisoVazio.classList.toggle("escondida", visiveis > 0);
        }
    }

    function carregarCards(pedidos) {

        listaPedidos.innerHTML = "";

        const compras = agruparPedidos(pedidos);

        compras.forEach((compra) => {

            const card = criarCard(compra);

            card.dataset.codigo = compra.codigoCompra;

            listaPedidos.appendChild(card);
        });

        aplicarFiltro("todos");
    }

    function abrirAcompanhamento(card) {

        if (!card || !telaLista || !telaAcompanhar) return;

        const codigo = card.dataset.codigo;

        const compra = pedidosCarregados.find(
            (item) => item.codigoCompra === codigo
        );

        if (!compra) return;

        if (acompTitulo) {
            acompTitulo.textContent =
                `Compra #${compra.codigoCompra.substring(0, 8)}`;
        }

        if (acompSubtitulo) {
            acompSubtitulo.textContent =
                `Realizado em ${formatarData(compra.dataPedido)}`;
        }

        if (acompCodigo) {
            acompCodigo.textContent = compra.codigoCompra;
        }

        if (acompEndereco) {
            acompEndereco.textContent =
                "Endereço não disponível no histórico.";
        }

        if (acompItens) {

            acompItens.innerHTML = "";

            compra.itens.forEach((item) => {

                const linha = document.createElement("li");

                const quantidade = Number(item.quantidade) || 0;
                const preco = Number(item.preco) || 0;

                linha.textContent =
                    `${quantidade}x ${item.nome} - ${formatarMoeda(quantidade * preco)}`;

                acompItens.appendChild(linha);
            });
        }

        const total = calcularTotal(compra);

        if (acompTotal) {
            acompTotal.textContent = formatarMoeda(total);
        }

        telaLista.classList.add("escondida");
        telaAcompanhar.classList.remove("escondida");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    function voltarParaLista() {

        telaAcompanhar.classList.add("escondida");
        telaLista.classList.remove("escondida");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    botoesFiltro.forEach((botao) => {

        botao.addEventListener("click", () => {

            botoesFiltro.forEach((b) => b.classList.remove("ativa"));

            botao.classList.add("ativa");

            aplicarFiltro(botao.dataset.filtro);
        });
    });

    listaPedidos.addEventListener("click", (event) => {

        const botaoRepetir = event.target.closest(".btn-repetir");

        if (botaoRepetir) {

            event.stopPropagation();

            mostrarToast(
                "A função de repetir pedido será conectada ao carrinho."
            );

            return;
        }

        const card = event.target.closest(".pedido-clicavel");

        if (card) {
            abrirAcompanhamento(card);
        }
    });

    btnVoltar?.addEventListener("click", voltarParaLista);

    async function buscarPedidos() {

        try {

            const resposta = await fetch("PedidosUsuarioServlet", {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                },
                cache: "no-store"
            });

            if (resposta.status === 401) {
                mostrarToast("Faça login para visualizar seus pedidos.");
                return;
            }

            if (!resposta.ok) {
                throw new Error("Erro ao consultar pedidos.");
            }

            const pedidos = await resposta.json();

            pedidosCarregados = agruparPedidos(pedidos);

            carregarCards(pedidos);

        } catch (erro) {

            console.error(erro);

            mostrarToast("Não foi possível carregar seus pedidos.");
        }
    }

    buscarPedidos();
});
