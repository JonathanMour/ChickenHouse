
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

    const timeline = document.querySelectorAll(".timeline-passo");
    const statusBadge = document.querySelector(".acompanhar-topo .status-badge");

    let toastTimer = null;
    let pedidosCarregados = [];
    let codigoCompraAtual = null;
    let buscandoPedidos = false;
    let primeiraBusca = true;

    const etapas = [
        {
            status: "Pendente",
            nome: "Pedido confirmado",
            icone: "✔"
        },
        {
            status: "Preparando",
            nome: "Preparando na cozinha",
            icone: "🔥"
        },
        {
            status: "A caminho",
            nome: "Saiu para entrega",
            icone: "🛵"
        },
        {
            status: "Entregue",
            nome: "Pedido entregue",
            icone: "🏠"
        }
    ];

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

    function obterEtapa(status) {
        const valor = String(status || "Pendente")
            .trim()
            .toLowerCase();

        if (valor === "entregue") return 3;
        if (valor === "a caminho") return 2;
        if (valor === "preparando") return 1;

        return 0;
    }

    function normalizarStatus(status) {
        return obterEtapa(status) === 3 ? "entregue" : "andamento";
    }

    function agruparPedidos(pedidos) {
        const grupos = new Map();

        pedidos.forEach(pedido => {
            const codigo = pedido.codigoCompra || `pedido-${pedido.id}`;

            if (!grupos.has(codigo)) {
                grupos.set(codigo, {
                    codigoCompra: codigo,
                    dataPedido: pedido.dataPedido,
                    status: pedido.status || "Pendente",
                    totalCompra: pedido.totalCompra,
                    itens: []
                });
            }

            const grupo = grupos.get(codigo);

            if (pedido.totalCompra != null) {
                grupo.totalCompra = pedido.totalCompra;
            }

            if (obterEtapa(pedido.status) > obterEtapa(grupo.status)) {
                grupo.status = pedido.status;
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
        if (compra.totalCompra != null) {
            return Number(compra.totalCompra);
        }

        return calcularSubtotal(compra);
    }

    function criarElemento(tag, classe, texto) {
        const elemento = document.createElement(tag);

        if (classe) elemento.className = classe;

        if (texto !== undefined) {
            elemento.textContent = texto;
        }

        return elemento;
    }

    // MONTA O ENDEREÇO SALVO NA COMPRA
    function formatarEndereco(compra) {
        const item = compra.itens.find(p => p.enderecoRua);

        if (!item) {
            return "Endereço não disponível no histórico.";
        }

        const partes = [];

        const rua = [
            item.enderecoRua,
            item.enderecoNumero
        ].filter(Boolean).join(", ");

        if (rua) partes.push(rua);

        if (item.enderecoComplemento) {
            partes.push(item.enderecoComplemento);
        }

        if (item.enderecoBairro) {
            partes.push(item.enderecoBairro);
        }

        const cidadeEstado = [
            item.enderecoCidade,
            item.enderecoEstado
        ].filter(Boolean).join(" - ");

        if (cidadeEstado) partes.push(cidadeEstado);

        if (item.enderecoCep) {
            partes.push("CEP: " + item.enderecoCep);
        }

        return partes.length > 0
            ? partes.join(" | ")
            : "Endereço não disponível no histórico.";
    }

    function criarCard(compra) {
        const card = criarElemento("article", "pedido-card pedido-clicavel");

        card.dataset.status = normalizarStatus(compra.status);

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

        compra.itens.forEach(item => {
            const quantidade = Number(item.quantidade) || 0;
            const preco = Number(item.preco) || 0;

            const linha = criarElemento(
                "li",
                "",
                `${quantidade}x ${item.nome} - ${formatarMoeda(quantidade * preco)}`
            );

            itensLista.appendChild(linha);
        });

        const subtotal = calcularSubtotal(compra);
        const total = calcularTotal(compra);
        const taxaEntrega = total - subtotal;

        card.append(topo, data, itensLista);

        if (taxaEntrega > 0) {
            const taxa = criarElemento(
                "p",
                "pedido-taxa",
                `Taxa de entrega: ${formatarMoeda(taxaEntrega)}`
            );

            card.appendChild(taxa);
        }

        const totalContainer = criarElemento("div", "pedido-total");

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

        cards.forEach(card => {
            const corresponde =
                filtro === "todos" || card.dataset.status === filtro;

            card.classList.toggle("escondida", !corresponde);

            if (corresponde) visiveis++;
        });

        if (avisoVazio) {
            avisoVazio.classList.toggle("escondida", visiveis > 0);
        }
    }

    function carregarCards() {
        const filtroAtivo = document.querySelector(".filtro-btn.ativa");
        const filtro = filtroAtivo?.dataset.filtro || "todos";

        listaPedidos.innerHTML = "";

        pedidosCarregados.forEach(compra => {
            const card = criarCard(compra);

            card.dataset.codigo = compra.codigoCompra;

            listaPedidos.appendChild(card);
        });

        aplicarFiltro(filtro);
    }

    function atualizarTimeline(compra) {
        if (!compra) return;

        const etapaAtual = obterEtapa(compra.status);

        timeline.forEach((passo, indice) => {
            passo.classList.remove("concluido", "ativo");

            const bolinha = passo.querySelector(".bolinha");
            const texto = passo.querySelector("small");

            if (indice < etapaAtual) {
                passo.classList.add("concluido");

                if (bolinha) {
                    bolinha.textContent = "✔";
                }

                if (texto) {
                    texto.textContent = "Concluído";
                }
            } else if (indice === etapaAtual) {
                passo.classList.add("ativo");

                if (bolinha) {
                    bolinha.textContent = etapas[indice].icone;
                }

                if (texto) {
                    texto.textContent = "Etapa atual";
                }
            } else {
                if (bolinha) {
                    bolinha.textContent = etapas[indice].icone;
                }

                if (texto) {
                    texto.textContent = "";
                }
            }
        });

        if (statusBadge) {
            if (etapaAtual === 3) {
                statusBadge.textContent = "🏠 Pedido entregue";
            } else if (etapaAtual === 2) {
                statusBadge.textContent = "🛵 A caminho";
            } else if (etapaAtual === 1) {
                statusBadge.textContent = "🔥 Preparando";
            } else {
                statusBadge.textContent = "✔ Pedido confirmado";
            }
        }
    }

    function abrirAcompanhamento(card) {
        if (!card || !telaLista || !telaAcompanhar) return;

        const codigo = card.dataset.codigo;

        const compra = pedidosCarregados.find(
            item => item.codigoCompra === codigo
        );

        if (!compra) return;

        codigoCompraAtual = codigo;

        atualizarDetalhesAcompanhamento(compra);

        telaLista.classList.add("escondida");
        telaAcompanhar.classList.remove("escondida");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    function atualizarDetalhesAcompanhamento(compra) {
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
    const endereco = compra.itens[0];

    if (endereco && endereco.enderecoRua) {
        const partes = [
            `${endereco.enderecoRua}, ${endereco.enderecoNumero || "S/N"}`,
            endereco.enderecoBairro,
            `${endereco.enderecoCidade || ""} - ${endereco.enderecoEstado || ""}`,
            `CEP: ${endereco.enderecoCep || ""}`,
            endereco.enderecoComplemento
        ].filter(Boolean);

        acompEndereco.textContent = partes.join(", ");
    } else {
        acompEndereco.textContent =
            "Endereço não disponível no histórico.";
    }
}

        if (acompItens) {
            acompItens.innerHTML = "";

            compra.itens.forEach(item => {
                const linha = document.createElement("li");

                const quantidade = Number(item.quantidade) || 0;
                const preco = Number(item.preco) || 0;

                linha.textContent =
                    `${quantidade}x ${item.nome} - ${formatarMoeda(quantidade * preco)}`;

                acompItens.appendChild(linha);
            });
        }

        if (acompTotal) {
            acompTotal.textContent = formatarMoeda(calcularTotal(compra));
        }

        atualizarTimeline(compra);
    }

    function voltarParaLista() {
        codigoCompraAtual = null;

        telaAcompanhar.classList.add("escondida");
        telaLista.classList.remove("escondida");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    botoesFiltro.forEach(botao => {
        botao.addEventListener("click", () => {
            botoesFiltro.forEach(item => item.classList.remove("ativa"));

            botao.classList.add("ativa");

            aplicarFiltro(botao.dataset.filtro);
        });
    });

    listaPedidos.addEventListener("click", event => {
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
        if (buscandoPedidos) return;

        buscandoPedidos = true;

        try {
            const resposta = await fetch("PedidosUsuarioServlet", {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                },
                cache: "no-store"
            });

            if (resposta.status === 401) {
                if (primeiraBusca) {
                    mostrarToast("Faça login para visualizar seus pedidos.");
                }

                return;
            }

            if (!resposta.ok) {
                throw new Error("Erro ao consultar pedidos.");
            }

            const resultado = await resposta.json();

            pedidosCarregados = agruparPedidos(resultado);

            carregarCards();

            if (codigoCompraAtual) {
                const compraAtualizada = pedidosCarregados.find(
                    item => item.codigoCompra === codigoCompraAtual
                );

                if (compraAtualizada) {
                    atualizarDetalhesAcompanhamento(compraAtualizada);
                }
            }

        } catch (erro) {
            console.error("Erro ao buscar pedidos:", erro);

            if (primeiraBusca) {
                mostrarToast("Não foi possível carregar seus pedidos.");
            }
        } finally {
            buscandoPedidos = false;
            primeiraBusca = false;
        }
    }

    buscarPedidos();

    setInterval(buscarPedidos, 5000);
});
