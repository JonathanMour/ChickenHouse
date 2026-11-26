
document.addEventListener("DOMContentLoaded", () => {

    const navBtns = document.querySelectorAll(".nav-dash-btn");
    const views = document.querySelectorAll(".dash-view");
    const formProduto = document.getElementById("form-produto");
    const containerProdutos = document.getElementById("container-produtos");
    const inputFoto = document.getElementById("produto-foto");
    const previewFoto = document.getElementById("preview-produto");
    const toast = document.getElementById("toast-aviso");

    const API = "ProdutoController";
    const API_RELATORIO = "RelatorioVendasServlet";

    let produtos = [];
    let vendasRelatorio = [];
    let filtroAtual = "todos";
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

    function mostrarPreview(caminho) {
        if (!previewFoto) return;

        if (!caminho) {
            previewFoto.removeAttribute("src");
            previewFoto.hidden = true;
            return;
        }

        previewFoto.src = caminho;
        previewFoto.hidden = false;
    }

    inputFoto?.addEventListener("change", () => {
        const arquivo = inputFoto.files[0];

        if (!arquivo) return;

        const tiposPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!tiposPermitidos.includes(arquivo.type)) {
            mostrarToast("Selecione uma imagem JPG, PNG ou WEBP.");
            inputFoto.value = "";
            mostrarPreview("");
            return;
        }

        if (arquivo.size > 5 * 1024 * 1024) {
            mostrarToast("A imagem deve ter no máximo 5 MB.");
            inputFoto.value = "";
            mostrarPreview("");
            return;
        }

        const leitor = new FileReader();

        leitor.onload = evento => {
            mostrarPreview(evento.target.result);
        };

        leitor.readAsDataURL(arquivo);
    });

    function trocarView(alvoId) {
        navBtns.forEach(botao => {
            botao.classList.toggle(
                "ativa",
                botao.dataset.alvo === alvoId
            );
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

    document.getElementById("btn-ir-novo-pedido")
        ?.addEventListener("click", () => {
            trocarView("view-pedidos");
            limparFormulario();
            document.getElementById("produto-nome")?.focus();
        });

    document.getElementById("btn-ver-relatorio-completo")
        ?.addEventListener("click", () => {
            trocarView("view-relatorio");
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
                : dados?.mensagem || dados?.erro
                    || "Não foi possível realizar a operação.";

            throw new Error(mensagem);
        }

        if (dados && typeof dados === "object" && !Array.isArray(dados)) {
            if (dados.sucesso === false || dados.erro) {
                throw new Error(
                    dados.mensagem || dados.erro || "Operação não realizada."
                );
            }
        }

        return dados;
    }

    // ==========================================
    // PRODUTOS
    // ==========================================

    async function carregarProdutos() {
        if (containerProdutos) {
            containerProdutos.innerHTML = "<p>Carregando produtos...</p>";
        }

        try {
            const dados = await requisicao(`${API}?op=listarTodos`);

            produtos = Array.isArray(dados) ? dados : [];

            renderizarProdutos();
            atualizarContadorProdutos();

        } catch (erro) {
            console.error("Erro ao carregar produtos:", erro);

            if (containerProdutos) {
                containerProdutos.innerHTML = `
                    <p>Não foi possível carregar os produtos.</p>
                    <button type="button" id="btn-tentar-carregar" class="btn-borda">
                        Tentar novamente
                    </button>
                `;

                document.getElementById("btn-tentar-carregar")
                    ?.addEventListener("click", carregarProdutos);
            }

            mostrarToast("Erro ao carregar produtos.");
        }
    }

    function renderizarProdutos() {
        if (!containerProdutos) return;

        containerProdutos.innerHTML = "";

        let lista = produtos;

        if (filtroAtual === "disponiveis") {
            lista = produtos.filter(produto =>
                produto.disponivel === true &&
                Number(produto.quantidade) > 0
            );
        }

        if (filtroAtual === "indisponiveis") {
            lista = produtos.filter(produto =>
                produto.disponivel !== true ||
                Number(produto.quantidade) <= 0
            );
        }

        if (lista.length === 0) {
            containerProdutos.innerHTML = "<p>Nenhum produto encontrado.</p>";
            return;
        }

        lista.forEach(produto => {
            const disponivel =
                produto.disponivel === true &&
                Number(produto.quantidade) > 0;

            const foto = String(produto.foto || "").trim();
            const card = document.createElement("article");

            card.className = "pedido-dash-card";
            card.dataset.id = produto.id;

            const imagemHTML = foto
                ? `
                    <img
                        src="${escaparHTML(foto)}"
                        alt="${escaparHTML(produto.nome)}"
                        class="foto-pedido-thumb"
                        onerror="this.remove()"
                    >
                `
                : "";

            card.innerHTML = `
                <div class="pedido-dash-topo">
                    <div class="pedido-foto-e-titulo">
                        ${imagemHTML}
                        <div>
                            <h3>${escaparHTML(produto.nome)}</h3>
                            <span>${escaparHTML(produto.categoria)}</span>
                        </div>
                    </div>
                    <span class="status-tag ${disponivel ? "pago" : "cancelado"}">
                        ${disponivel ? "Disponível" : "Indisponível"}
                    </span>
                </div>

                <p class="pedido-dash-itens">
                    ${escaparHTML(produto.descricao || "Sem descrição.")}
                </p>

                <div class="linha-2">
                    <div class="campo-compacto">
                        <label>Preço</label>
                        <strong>${formatarMoeda(produto.preco)}</strong>
                    </div>
                    <div class="campo-compacto">
                        <label>Estoque</label>
                        <strong>${Number(produto.quantidade)} unidade(s)</strong>
                    </div>
                </div>

                <div class="pedido-dash-rodape">
                    <strong class="valor-pedido">
                        ${formatarMoeda(produto.preco)}
                    </strong>
                    <div class="grupo-btns">
                        <button type="button" class="btn-salvar-card"
                                data-acao="editar" data-id="${produto.id}">
                            Editar
                        </button>
                        <button type="button" class="btn-remover-card"
                                data-acao="excluir" data-id="${produto.id}">
                            Excluir
                        </button>
                    </div>
                </div>
            `;

            containerProdutos.appendChild(card);
        });
    }

    function atualizarContadorProdutos() {
        const total = produtos.length;
        const contador = document.getElementById("pill-total-produtos");
        const textoTotal = document.getElementById("total-produtos");

        if (contador) contador.textContent = total;

        if (textoTotal) {
            textoTotal.textContent =
                `${total} ${total === 1 ? "produto" : "produtos"}`;
        }
    }

    function limparFormulario() {
        formProduto?.reset();

        const id = document.getElementById("produto-id");
        const titulo = document.getElementById("titulo-form-produto");
        const botaoSalvar = document.getElementById("btn-salvar-produto");
        const botaoCancelar = document.getElementById("btn-cancelar-edicao");

        if (id) id.value = "";

        if (titulo) titulo.textContent = "Cadastrar Produto";
        if (botaoSalvar) botaoSalvar.textContent = "Cadastrar Produto";
        if (botaoCancelar) botaoCancelar.hidden = true;

        mostrarPreview("");
    }

    document.getElementById("btn-cancelar-edicao")
        ?.addEventListener("click", limparFormulario);

    formProduto?.addEventListener("submit", async evento => {
        evento.preventDefault();

        const id = document.getElementById("produto-id")?.value;
        const nome = document.getElementById("produto-nome")?.value.trim();
        const descricao = document.getElementById("produto-descricao")?.value.trim();
        const categoria = document.getElementById("produto-categoria")?.value;
        const preco = document.getElementById("produto-preco")?.value;
        const quantidade = document.getElementById("produto-quantidade")?.value;
        const disponivel = document.getElementById("produto-disponivel")?.value;
        const arquivo = inputFoto?.files[0];

        if (!nome || !categoria || !preco || quantidade === "") {
            mostrarToast("Preencha os campos obrigatórios.");
            return;
        }

        if (
            !Number.isFinite(Number(preco)) ||
            Number(preco) <= 0 ||
            !Number.isInteger(Number(quantidade)) ||
            Number(quantidade) < 0
        ) {
            mostrarToast("Confira o preço e a quantidade.");
            return;
        }

        if (arquivo) {
            const tiposPermitidos = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!tiposPermitidos.includes(arquivo.type)) {
                mostrarToast("Selecione uma imagem JPG, PNG ou WEBP.");
                return;
            }

            if (arquivo.size > 5 * 1024 * 1024) {
                mostrarToast("A imagem deve ter no máximo 5 MB.");
                return;
            }
        }

        const dados = new FormData();

        dados.append("nome", nome);
        dados.append("descricao", descricao);
        dados.append("categoria", categoria);
        dados.append("preco", preco);
        dados.append("quantidade", quantidade);
        dados.append("disponivel", disponivel);

        if (arquivo) dados.append("foto", arquivo);

        let operacao = "cadastrar";

        if (id) {
            operacao = "atualizar";
            dados.append("id", id);
        }

        const botaoSalvar = document.getElementById("btn-salvar-produto");

        try {
            if (botaoSalvar) {
                botaoSalvar.disabled = true;
                botaoSalvar.textContent = "Salvando...";
            }

            await requisicao(`${API}?op=${operacao}`, {
                method: "POST",
                body: dados
            });

            mostrarToast(
                id
                    ? "Produto atualizado com sucesso!"
                    : "Produto cadastrado com sucesso!"
            );

            limparFormulario();
            await carregarProdutos();

        } catch (erro) {
            console.error("Erro ao salvar produto:", erro);
            mostrarToast(erro.message || "Erro ao salvar produto.");

        } finally {
            if (botaoSalvar) {
                botaoSalvar.disabled = false;
                botaoSalvar.textContent = id
                    ? "Atualizar Produto"
                    : "Cadastrar Produto";
            }
        }
    });

    containerProdutos?.addEventListener("click", async evento => {
        const botao = evento.target.closest("[data-acao]");

        if (!botao) return;

        const id = botao.dataset.id;
        const acao = botao.dataset.acao;

        const produto = produtos.find(item =>
            String(item.id) === String(id)
        );

        if (!produto) {
            mostrarToast("Produto não encontrado.");
            return;
        }

        if (acao === "editar") {
            document.getElementById("produto-id").value = produto.id;
            document.getElementById("produto-nome").value = produto.nome || "";
            document.getElementById("produto-descricao").value = produto.descricao || "";
            document.getElementById("produto-categoria").value = produto.categoria || "";
            document.getElementById("produto-preco").value = produto.preco;
            document.getElementById("produto-quantidade").value = produto.quantidade;

            document.getElementById("produto-disponivel").value =
                produto.disponivel ? "true" : "false";

            if (inputFoto) inputFoto.value = "";

            mostrarPreview(produto.foto || "");

            document.getElementById("titulo-form-produto").textContent =
                "Editar Produto";

            document.getElementById("btn-salvar-produto").textContent =
                "Atualizar Produto";

            document.getElementById("btn-cancelar-edicao").hidden = false;
            document.getElementById("produto-nome").focus();

            return;
        }

        if (acao === "excluir") {
            const confirmar = confirm(
                `Deseja realmente excluir o produto "${produto.nome}"?`
            );

            if (!confirmar) return;

            try {
                const dados = new FormData();
                dados.append("id", id);

                await requisicao(`${API}?op=excluir`, {
                    method: "POST",
                    body: dados
                });

                mostrarToast("Produto excluído com sucesso!");
                await carregarProdutos();

            } catch (erro) {
                console.error("Erro ao excluir produto:", erro);
                mostrarToast(erro.message || "Erro ao excluir produto.");
            }
        }
    });

    document.querySelectorAll("[data-filtro-produto]").forEach(botao => {
        botao.addEventListener("click", () => {
            filtroAtual = botao.dataset.filtroProduto;

            document.querySelectorAll("[data-filtro-produto]").forEach(item => {
                item.classList.toggle("ativo", item === botao);
            });

            renderizarProdutos();
        });
    });

    // ==========================================
    // RELATÓRIO DE VENDAS
    // ==========================================

    function vendaCancelada(venda) {
        const statusPedido = String(venda.status || "")
            .trim()
            .toLowerCase();

        const statusPagamento = String(venda.statusPagamento || "")
            .trim()
            .toLowerCase();

        return statusPedido.includes("cancel") ||
               statusPagamento.includes("cancel");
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

        const ticketMedio = validas.length > 0
            ? faturamento / validas.length
            : 0;

        const kpiFaturamento = document.getElementById("kpi-faturamento");
        const kpiQuantidade = document.getElementById("kpi-qtd");
        const kpiTicket = document.getElementById("kpi-ticket");
        const kpiCancelados = document.getElementById("kpi-cancelados");

        if (kpiFaturamento) {
            kpiFaturamento.textContent = formatarMoeda(faturamento);
        }

        if (kpiQuantidade) {
            kpiQuantidade.textContent = vendasRelatorio.length;
        }

        if (kpiTicket) {
            kpiTicket.textContent = formatarMoeda(ticketMedio);
        }

        if (kpiCancelados) {
            kpiCancelados.textContent = canceladas.length;
        }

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
            meta.textContent =
                `${formatarMoeda(faturamentoHoje)} / ${formatarMoeda(1000)}`;
        }

        if (barra) {
            barra.style.width =
                `${Math.min((faturamentoHoje / 1000) * 100, 100)}%`;
        }
    }

    function atualizarGraficoSemanal(validas) {
        const colunas = document.querySelectorAll(
            ".grafico-semanal .col-barra"
        );

        if (!colunas.length) return;

        const hoje = new Date();

        const segunda = new Date(
            hoje.getFullYear(),
            hoje.getMonth(),
            hoje.getDate()
        );

        const diaSemana = segunda.getDay();

        segunda.setDate(
            segunda.getDate() + (diaSemana === 0 ? -6 : 1 - diaSemana)
        );

        const totais = Array(7).fill(0);

        validas.forEach(venda => {
            const dataTexto = String(
                venda.dataPagamento || venda.data || ""
            ).slice(0, 10);

            if (!dataTexto) return;

            const partes = dataTexto.split("-").map(Number);

            if (partes.length !== 3 || partes.some(Number.isNaN)) return;

            const dataVenda = new Date(
                partes[0],
                partes[1] - 1,
                partes[2]
            );

            const diferenca = Math.round(
                (dataVenda - segunda) / 86400000
            );

            if (diferenca >= 0 && diferenca < 7) {
                totais[diferenca] += Number(venda.valor || 0);
            }
        });

        const maiorValor = Math.max(...totais, 1);

        colunas.forEach((coluna, indice) => {
            const texto = coluna.querySelector("span");
            const fill = coluna.querySelector(".fill");
            const valor = totais[indice] || 0;

            if (texto) {
                texto.textContent = formatarMoeda(valor);
            }

            if (fill) {
                fill.style.height =
                    `${valor > 0 ? Math.max((valor / maiorValor) * 100, 4) : 0}%`;
            }
        });
    }

    function renderizarResumoVendas() {
        const tbody = document.getElementById("resumo-vendas-tbody");

        if (!tbody) return;

        tbody.innerHTML = "";

        const recentes = [...vendasRelatorio].slice(0, 5);

        if (recentes.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="4">Nenhuma venda encontrada.</td></tr>';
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
        const tbody = document.getElementById(
            "relatorio-completo-tbody"
        );

        if (!tbody) return;

        tbody.innerHTML = "";

        if (vendasRelatorio.length === 0) {
            tbody.innerHTML =
                '<tr><td colspan="7">Nenhuma venda encontrada.</td></tr>';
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
            colunas.map(valor =>
                `"${String(valor ?? "").replace(/"/g, '""')}"`
            ).join(";")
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

    carregarProdutos();
    carregarRelatorio();

});
