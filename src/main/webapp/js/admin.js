
document.addEventListener("DOMContentLoaded", () => {
    const navBtns = document.querySelectorAll(".nav-dash-btn[data-alvo]");
    const views = document.querySelectorAll(".dash-view");
    const toast = document.getElementById("toast-aviso");
    const API_RELATORIO = "RelatorioVendasServlet";

    let vendasRelatorio = [];
    let toastTimer = null;

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function escaparHTML(valor) {
        return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[caractere]);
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

    function trocarView(alvoId) {
        navBtns.forEach(botao => {
            botao.classList.toggle("ativa", botao.dataset.alvo === alvoId);
        });

        views.forEach(view => {
            view.classList.toggle("escondida", view.id !== alvoId);
        });

        if (alvoId === "view-relatorio") {
            carregarRelatorio();
        }
    }

    navBtns.forEach(botao => {
        botao.addEventListener("click", () => {
            trocarView(botao.dataset.alvo);
        });
    });

    document.getElementById("btn-ver-relatorio-completo")
        ?.addEventListener("click", () => {
            trocarView("view-relatorio");
            history.replaceState(null, "", "#relatorio");
        });

    navBtns.forEach(botao => {
        botao.addEventListener("click", () => {
            if (botao.dataset.alvo === "view-relatorio") {
                history.replaceState(null, "", "#relatorio");
            } else {
                history.replaceState(null, "", location.pathname);
            }
        });
    });

    async function requisicao(url, configuracao = {}) {
        const resposta = await fetch(url, configuracao);
        const texto = await resposta.text();
        let dados = texto;

        try {
            dados = texto ? JSON.parse(texto) : null;
        } catch (erro) {
            dados = texto;
        }

        if (!resposta.ok) {
            const mensagem = typeof dados === "string"
                ? dados
                : dados?.mensagem || dados?.erro || "Não foi possível realizar a operação.";
            throw new Error(mensagem);
        }

        if (dados && typeof dados === "object" && !Array.isArray(dados)) {
            if (dados.sucesso === false || dados.erro) {
                throw new Error(dados.mensagem || dados.erro || "Operação não realizada.");
            }
        }

        return dados;
    }

    function vendaCancelada(venda) {
        const statusPedido = String(venda.status || "").trim().toLowerCase();
        const statusPagamento = String(venda.statusPagamento || "").trim().toLowerCase();

        return statusPedido.includes("cancel") || statusPagamento.includes("cancel");
    }

    function vendaValida(venda) {
        return !vendaCancelada(venda);
    }

    async function carregarRelatorio() {
        try {
            const dados = await requisicao(API_RELATORIO);
            vendasRelatorio = Array.isArray(dados) ? dados : [];
            atualizarDashboard();
            renderizarRelatorio();
        } catch (erro) {
            console.error("Erro ao carregar relatório:", erro);
            mostrarToast("Não foi possível carregar as vendas.");
        }
    }

    function atualizarDashboard() {
        const validas = vendasRelatorio.filter(vendaValida);
        const canceladas = vendasRelatorio.filter(vendaCancelada);

        const faturamento = validas.reduce(
            (total, venda) => total + Number(venda.valor || 0),
            0
        );

        const ticketMedio = validas.length > 0 ? faturamento / validas.length : 0;

        const kpiFaturamento = document.getElementById("kpi-faturamento");
        const kpiQuantidade = document.getElementById("kpi-qtd");
        const kpiTicket = document.getElementById("kpi-ticket");
        const kpiCancelados = document.getElementById("kpi-cancelados");

        if (kpiFaturamento) kpiFaturamento.textContent = formatarMoeda(faturamento);
        if (kpiQuantidade) kpiQuantidade.textContent = vendasRelatorio.length;
        if (kpiTicket) kpiTicket.textContent = formatarMoeda(ticketMedio);
        if (kpiCancelados) kpiCancelados.textContent = canceladas.length;

        atualizarGraficoSemanal(validas);
        renderizarResumoVendas();
        atualizarMetaDiaria(validas);
    }

    function atualizarMetaDiaria(validas) {
        const meta = document.getElementById("meta-diaria-texto");
        const barra = document.getElementById("barra-meta-fill");

        const hoje = new Date();
        const hojeTexto = [
            hoje.getFullYear(),
            String(hoje.getMonth() + 1).padStart(2, "0"),
            String(hoje.getDate()).padStart(2, "0")
        ].join("-");

        const faturamentoHoje = validas
            .filter(venda => {
                const data = venda.dataPagamento || venda.data;
                return String(data || "").slice(0, 10) === hojeTexto;
            })
            .reduce((total, venda) => total + Number(venda.valor || 0), 0);

        if (meta) {
            meta.textContent = `${formatarMoeda(faturamentoHoje)} / ${formatarMoeda(1000)}`;
        }

        if (barra) {
            barra.style.width = `${Math.min((faturamentoHoje / 1000) * 100, 100)}%`;
        }
    }

    function atualizarGraficoSemanal(validas) {
        const colunas = document.querySelectorAll(".grafico-semanal .col-barra");
        if (!colunas.length) return;

        const hoje = new Date();
        const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
        const diaSemana = segunda.getDay();

        segunda.setDate(segunda.getDate() + (diaSemana === 0 ? -6 : 1 - diaSemana));

        const totais = Array(7).fill(0);

        validas.forEach(venda => {
            const dataTexto = String(venda.dataPagamento || venda.data || "").slice(0, 10);
            if (!dataTexto) return;

            const partes = dataTexto.split("-").map(Number);
            if (partes.length !== 3 || partes.some(Number.isNaN)) return;

            const dataVenda = new Date(partes[0], partes[1] - 1, partes[2]);
            const diferenca = Math.round((dataVenda - segunda) / 86400000);

            if (diferenca >= 0 && diferenca < 7) {
                totais[diferenca] += Number(venda.valor || 0);
            }
        });

        const maiorValor = Math.max(...totais, 1);

        colunas.forEach((coluna, indice) => {
            const texto = coluna.querySelector("span");
            const fill = coluna.querySelector(".fill");
            const valor = totais[indice] || 0;

            if (texto) texto.textContent = formatarMoeda(valor);

            if (fill) {
                fill.style.height = `${valor > 0 ? Math.max((valor / maiorValor) * 100, 4) : 0}%`;
            }
        });
    }

    function renderizarResumoVendas() {
        const tbody = document.getElementById("resumo-vendas-tbody");
        if (!tbody) return;

        tbody.innerHTML = "";
        const recentes = [...vendasRelatorio].slice(0, 5);

        if (recentes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4">Nenhuma venda encontrada.</td></tr>';
            return;
        }

        recentes.forEach(venda => {
            const linha = document.createElement("tr");

            linha.innerHTML = `
                <td>${escaparHTML(venda.codigoCompra || venda.pedidoId)}</td>
                <td>${escaparHTML(venda.cliente || "Cliente")}</td>
                <td>${escaparHTML(venda.status || "Pendente")}</td>
                <td>${formatarMoeda(venda.valor)}</td>
            `;

            tbody.appendChild(linha);
        });
    }

    function renderizarRelatorio() {
        const tbody = document.getElementById("relatorio-completo-tbody");
        if (!tbody) return;

        tbody.innerHTML = "";

        if (vendasRelatorio.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7">Nenhuma venda encontrada.</td></tr>';
            return;
        }

        vendasRelatorio.forEach(venda => {
            const linha = document.createElement("tr");

            linha.innerHTML = `
                <td>${escaparHTML(venda.codigoCompra || venda.pedidoId)}</td>
                <td>${escaparHTML(venda.cliente || "Cliente")}</td>
                <td>${escaparHTML(venda.itens || "-")}</td>
                <td>${escaparHTML(venda.pagamento || "-")}</td>
                <td>${escaparHTML(venda.status || "Pendente")}</td>
                <td>${escaparHTML(venda.retorno || "-")}</td>
                <td>${formatarMoeda(venda.valor)}</td>
            `;

            tbody.appendChild(linha);
        });
    }

    function exportarRelatorioCSV() {
        if (vendasRelatorio.length === 0) {
            mostrarToast("Não existem vendas para exportar.");
            return;
        }

        const linhas = [[
            "Código da Compra",
            "Cliente",
            "Itens",
            "Forma de Pagamento",
            "Momento do Pagamento",
            "Status",
            "Retorno ao Cliente",
            "Valor",
            "Data"
        ]];

        vendasRelatorio.forEach(venda => {
            linhas.push([
                venda.codigoCompra,
                venda.cliente,
                venda.itens,
                venda.pagamento,
                venda.momentoPagamento,
                venda.status,
                venda.retorno,
                venda.valor,
                venda.data
            ]);
        });

        const csv = linhas.map(colunas =>
            colunas.map(valor => `"${String(valor ?? "").replace(/"/g, '""')}"`).join(";")
        ).join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "relatorio-vendas-chickenhouse.csv";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);

        mostrarToast("Relatório exportado!");
    }

    document.getElementById("btn-exportar-csv")
        ?.addEventListener("click", exportarRelatorioCSV);

    document.getElementById("btn-exportar-csv-2")
        ?.addEventListener("click", exportarRelatorioCSV);

    if (location.hash === "#relatorio") {
        trocarView("view-relatorio");
    } else {
        trocarView("view-dashboard");
    }

    carregarRelatorio();
});
