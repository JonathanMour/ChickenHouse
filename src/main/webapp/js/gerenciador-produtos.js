
document.addEventListener("DOMContentLoaded", () => {
    const formProduto = document.getElementById("form-produto");
    const containerProdutos = document.getElementById("container-produtos");
    const inputFoto = document.getElementById("produto-foto");
    const previewFoto = document.getElementById("preview-produto");
    const toast = document.getElementById("toast-aviso");
    const API = "ProdutoController";

    let produtos = [];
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

    function verificarDisponibilidade(valor) {
        return valor === true ||
            valor === 1 ||
            valor === "1" ||
            String(valor).toLowerCase() === "true";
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

    inputFoto?.addEventListener("change", () => {
        const arquivo = inputFoto.files[0];

        if (!arquivo) return;

        const tiposPermitidos = ["image/jpeg", "image/png", "image/webp"];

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

    async function carregarProdutos() {
        if (!containerProdutos) return;

        containerProdutos.innerHTML = "<p>Carregando produtos...</p>";

        try {
            const dados = await requisicao(`${API}?op=listarTodos`);

            produtos = Array.isArray(dados) ? dados : [];

            renderizarProdutos();
            atualizarContadorProdutos();
        } catch (erro) {
            console.error("Erro ao carregar produtos:", erro);

            containerProdutos.innerHTML = `
                <p>Não foi possível carregar os produtos.</p>
                <button type="button" id="btn-tentar-carregar" class="btn-borda">
                    Tentar novamente
                </button>
            `;

            document.getElementById("btn-tentar-carregar")
                ?.addEventListener("click", carregarProdutos);

            mostrarToast("Erro ao carregar produtos.");
        }
    }

    function renderizarProdutos() {
        if (!containerProdutos) return;

        containerProdutos.innerHTML = "";

        let lista = [...produtos];

        if (filtroAtual === "disponiveis") {
            lista = produtos.filter(produto =>
                verificarDisponibilidade(produto.disponivel) &&
                Number(produto.quantidade) > 0
            );
        }

        if (filtroAtual === "indisponiveis") {
            lista = produtos.filter(produto =>
                !verificarDisponibilidade(produto.disponivel) ||
                Number(produto.quantidade) <= 0
            );
        }

        if (lista.length === 0) {
            containerProdutos.innerHTML = "<p>Nenhum produto encontrado.</p>";
            return;
        }

        lista.forEach(produto => {
            const disponivel =
                verificarDisponibilidade(produto.disponivel) &&
                Number(produto.quantidade) > 0;

            const foto = String(produto.foto || "").trim();

            const card = document.createElement("article");
            card.className = "produto-card";
            card.dataset.id = produto.id;

            const imagemHTML = foto
                ? `<img src="${escaparHTML(foto)}" alt="${escaparHTML(produto.nome)}" onerror="this.style.display='none'">`
                : `<div class="produto-card-sem-foto">Sem foto</div>`;

            card.innerHTML = `
                ${imagemHTML}

                <div class="produto-card-conteudo">
                    <div class="produto-card-topo">
                        <h3>${escaparHTML(produto.nome)}</h3>
                        <span class="produto-card-status ${disponivel ? "" : "indisponivel"}">
                            ${disponivel ? "Disponível" : "Indisponível"}
                        </span>
                    </div>

                    <p class="produto-card-descricao">
                        ${escaparHTML(produto.descricao || "Sem descrição.")}
                    </p>

                    <div class="produto-card-dados">
                        <div class="produto-card-dado">
                            <span>Categoria</span>
                            <strong>${escaparHTML(produto.categoria || "Não informada")}</strong>
                        </div>

                        <div class="produto-card-dado">
                            <span>Preço</span>
                            <strong>${formatarMoeda(produto.preco)}</strong>
                        </div>

                        <div class="produto-card-dado">
                            <span>Estoque</span>
                            <strong>${Number(produto.quantidade)} unidade(s)</strong>
                        </div>
                    </div>

                    <div class="produto-card-acoes">
                        <button type="button" class="btn-editar-produto" data-acao="editar" data-id="${escaparHTML(produto.id)}">
                            Editar
                        </button>

                        <button type="button" class="btn-excluir-produto" data-acao="excluir" data-id="${escaparHTML(produto.id)}">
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
        const textoTotal = document.getElementById("total-produtos");

        if (textoTotal) {
            textoTotal.textContent = `${total} ${total === 1 ? "produto" : "produtos"}`;
        }
    }

    function limparFormulario() {
        formProduto?.reset();

        const id = document.getElementById("produto-id");
        const titulo = document.getElementById("titulo-form-produto");
        const botaoSalvar = document.getElementById("btn-salvar-produto");
        const botaoCancelar = document.getElementById("btn-cancelar-edicao");

        if (id) id.value = "";

        if (titulo) {
            titulo.textContent = "Cadastrar Produto";
        }

        if (botaoSalvar) {
            botaoSalvar.textContent = "Cadastrar Produto";
            botaoSalvar.disabled = false;
        }

        if (botaoCancelar) {
            botaoCancelar.hidden = true;
        }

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
            const tiposPermitidos = ["image/jpeg", "image/png", "image/webp"];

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

        if (arquivo) {
            dados.append("foto", arquivo);
        }

        const operacao = id ? "atualizar" : "cadastrar";

        if (id) {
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

                botaoSalvar.textContent =
                    document.getElementById("produto-id")?.value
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
                verificarDisponibilidade(produto.disponivel) ? "true" : "false";

            if (inputFoto) {
                inputFoto.value = "";
            }

            mostrarPreview(produto.foto || "");

            const titulo = document.getElementById("titulo-form-produto");
            const botaoSalvar = document.getElementById("btn-salvar-produto");
            const botaoCancelar = document.getElementById("btn-cancelar-edicao");

            if (titulo) titulo.textContent = "Editar Produto";
            if (botaoSalvar) botaoSalvar.textContent = "Atualizar Produto";
            if (botaoCancelar) botaoCancelar.hidden = false;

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

    carregarProdutos();
});
