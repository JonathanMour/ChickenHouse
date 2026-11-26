
document.addEventListener("DOMContentLoaded", () => {
    const botoesCategoria = document.querySelectorAll(".cat-btn");
    const campoBusca = document.getElementById("busca-item");
    const gridItens = document.getElementById("itens-grid");
    const avisoVazio = document.getElementById("cardapio-vazio");
    const resumoLista = document.getElementById("resumo-lista");
    const resumoTotalValor = document.getElementById("resumo-total-valor");
    const btnFinalizar = document.getElementById("btn-finalizar-pedido");
    const toast = document.getElementById("toast-aviso");

    let produtos = [];
    let categoriaAtiva = "todos";
    let carrinho = [];
    let toastTimer = null;

    const CONTROLLER = "ProdutoController";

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
        }, 2600);
    }

    function obterIdProduto(produto) {
        const id = produto.id ?? produto.idProduto ?? produto.produtoId;

        const numero = Number(id);

        return Number.isInteger(numero) && numero > 0
            ? numero
            : null;
    }

    function salvarCarrinho() {
        localStorage.setItem(
            "chickenhouse_pedido",
            JSON.stringify(carrinho)
        );
    }

    function normalizarCategoria(categoria) {
        const valor = String(categoria || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        if (valor.includes("balde") || valor.includes("box")) {
            return "baldes";
        }

        if (
            valor.includes("sanduiche") ||
            valor.includes("hamburguer") ||
            valor.includes("burger")
        ) {
            return "sanduiches";
        }

        if (valor.includes("porcao") || valor.includes("molho")) {
            return "porcoes";
        }

        if (
            valor.includes("bebida") ||
            valor.includes("suco") ||
            valor.includes("refrigerante")
        ) {
            return "bebidas";
        }

        return valor;
    }

    function produtoDisponivel(produto) {
        return produto.disponivel === true ||
            produto.disponivel === 1 ||
            produto.disponivel === "1" ||
            produto.disponivel === "true";
    }

    async function carregarProdutos() {
        try {
            const resposta = await fetch(
                `${CONTROLLER}?op=listarDisponiveis`,
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            if (!resposta.ok) {
                throw new Error("Não foi possível carregar os produtos.");
            }

            const dados = await resposta.json();

            produtos = Array.isArray(dados) ? dados : [];

            console.log("Produtos recebidos do servidor:", produtos);

            produtos = produtos.filter(produto =>
                produtoDisponivel(produto) &&
                Number(produto.quantidade) > 0
            );

            renderizarProdutos();

        } catch (erro) {
            console.error("Erro ao carregar cardápio:", erro);

            if (gridItens) {
                gridItens.innerHTML = `
                    <p>Não foi possível carregar o cardápio.
                    Tente novamente mais tarde.</p>
                `;
            }

            mostrarToast("Erro ao carregar os produtos.");
        }
    }

    function renderizarProdutos() {
        if (!gridItens) return;

        gridItens.innerHTML = "";

        produtos.forEach(produto => {
            const id = obterIdProduto(produto);

            const card = document.createElement("article");

            const categoria = normalizarCategoria(produto.categoria);
            const nome = String(produto.nome || "");
            const descricao = String(produto.descricao || "");
            const preco = Number(produto.preco || 0);
            const quantidade = Number(produto.quantidade || 0);
            const foto = String(produto.foto || "").trim();

            card.className = "item-card";

            card.dataset.id = id ?? "";
            card.dataset.categoria = categoria;
            card.dataset.nome = nome.toLowerCase();
            card.dataset.preco = preco;

            const topo = document.createElement("div");
            topo.className = "item-topo";

            const etiqueta = document.createElement("span");
            etiqueta.className = "item-tag";
            etiqueta.textContent = categoria;

            const valor = document.createElement("span");
            valor.className = "item-preco";
            valor.textContent = formatarMoeda(preco);

            topo.append(etiqueta, valor);
            card.appendChild(topo);

            if (foto) {
                const imagem = document.createElement("img");

                imagem.src = foto;
                imagem.alt = nome;
                imagem.className = "produto-foto";

                imagem.onerror = () => imagem.remove();

                card.appendChild(imagem);
            }

            const titulo = document.createElement("h2");
            titulo.textContent = nome;

            const texto = document.createElement("p");
            texto.textContent = descricao;

            const estoque = document.createElement("small");
            estoque.className = "produto-estoque";
            estoque.textContent = `Disponíveis: ${quantidade}`;

            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "btn-adicionar";
            botao.textContent = "Adicionar ao pedido";
            botao.disabled = quantidade <= 0 || id === null;

            card.append(titulo, texto, estoque, botao);
            gridItens.appendChild(card);
        });

        filtrarCardapio();
    }

    function filtrarCardapio() {
        const termo = (campoBusca?.value || "")
            .trim()
            .toLowerCase();

        let visiveis = 0;

        document.querySelectorAll(".item-card").forEach(card => {
            const categoria = card.dataset.categoria;
            const nome = card.dataset.nome || "";

            const titulo = (
                card.querySelector("h2")?.textContent || ""
            ).toLowerCase();

            const descricao = (
                card.querySelector("p")?.textContent || ""
            ).toLowerCase();

            const bateCategoria =
                categoriaAtiva === "todos" ||
                categoria === categoriaAtiva;

            const bateBusca =
                !termo ||
                nome.includes(termo) ||
                titulo.includes(termo) ||
                descricao.includes(termo);

            const mostrar = bateCategoria && bateBusca;

            card.style.display = mostrar ? "flex" : "none";

            if (mostrar) visiveis++;
        });

        if (avisoVazio) {
            avisoVazio.hidden = visiveis > 0;
        }
    }

    function renderizarCarrinho() {
        if (!resumoLista) return;

        resumoLista.innerHTML = "";

        if (carrinho.length === 0) {
            const vazio = document.createElement("li");

            vazio.className = "resumo-vazio";
            vazio.textContent = "Nenhum item adicionado ainda.";

            resumoLista.appendChild(vazio);

            if (resumoTotalValor) {
                resumoTotalValor.textContent = formatarMoeda(0);
            }

            if (btnFinalizar) {
                btnFinalizar.disabled = true;
            }

            return;
        }

        let total = 0;

        carrinho.forEach((item, index) => {
            total += item.preco * item.qtd;

            const li = document.createElement("li");
            li.className = "resumo-item";

            const info = document.createElement("div");

            const nome = document.createElement("span");
            nome.className = "resumo-item-nome";
            nome.textContent = item.nome;

            const subtotal = document.createElement("span");
            subtotal.className = "resumo-item-sub";
            subtotal.textContent = formatarMoeda(
                item.preco * item.qtd
            );

            info.append(nome, subtotal);

            const controles = document.createElement("div");
            controles.className = "resumo-controles";

            const diminuir = document.createElement("button");
            diminuir.type = "button";
            diminuir.className = "qtd-btn";
            diminuir.dataset.acao = "diminuir";
            diminuir.dataset.index = index;
            diminuir.textContent = "-";

            const quantidade = document.createElement("span");
            quantidade.textContent = item.qtd;

            const aumentar = document.createElement("button");
            aumentar.type = "button";
            aumentar.className = "qtd-btn";
            aumentar.dataset.acao = "aumentar";
            aumentar.dataset.index = index;
            aumentar.textContent = "+";

            controles.append(diminuir, quantidade, aumentar);
            li.append(info, controles);

            resumoLista.appendChild(li);
        });

        if (resumoTotalValor) {
            resumoTotalValor.textContent = formatarMoeda(total);
        }

        if (btnFinalizar) {
            btnFinalizar.disabled = false;
        }
    }

    function adicionarProduto(id) {
        const idNumero = Number(id);

        if (!Number.isInteger(idNumero) || idNumero <= 0) {
            mostrarToast("ID do produto inválido.");
            console.error("ID inválido recebido no card:", id);
            return;
        }

        const produto = produtos.find(
            p => obterIdProduto(p) === idNumero
        );

        if (!produto) {
            mostrarToast("Produto não encontrado.");
            return;
        }

        const quantidadeDisponivel = Number(produto.quantidade);

        const existente = carrinho.find(
            item => Number(item.id) === idNumero
        );

        const quantidadeCarrinho = existente ? existente.qtd : 0;

        if (quantidadeCarrinho >= quantidadeDisponivel) {
            mostrarToast("Quantidade máxima disponível atingida.");
            return;
        }

        if (existente) {
            existente.qtd++;
        } else {
            carrinho.push({
                id: idNumero,
                nome: produto.nome,
                preco: Number(produto.preco),
                qtd: 1
            });
        }

        salvarCarrinho();
        renderizarCarrinho();
        mostrarToast(`${produto.nome} adicionado ao pedido!`);

        console.log("Carrinho atualizado:", carrinho);
    }

    botoesCategoria.forEach(botao => {
        botao.addEventListener("click", () => {
            categoriaAtiva = botao.dataset.categoria;

            botoesCategoria.forEach(b =>
                b.classList.remove("ativa")
            );

            botao.classList.add("ativa");

            filtrarCardapio();
        });
    });

    campoBusca?.addEventListener("input", filtrarCardapio);

    gridItens?.addEventListener("click", event => {
        const botao = event.target.closest(".btn-adicionar");

        if (!botao) return;

        const card = botao.closest(".item-card");

        if (!card) return;

        adicionarProduto(card.dataset.id);
    });

    resumoLista?.addEventListener("click", event => {
        const botao = event.target.closest(".qtd-btn");

        if (!botao) return;

        const index = Number(botao.dataset.index);
        const acao = botao.dataset.acao;
        const item = carrinho[index];

        if (!item) return;

        if (acao === "aumentar") {
            const produto = produtos.find(
                p => obterIdProduto(p) === Number(item.id)
            );

            if (!produto || item.qtd >= Number(produto.quantidade)) {
                mostrarToast("Estoque insuficiente.");
                return;
            }

            item.qtd++;
        }

        if (acao === "diminuir") {
            item.qtd--;

            if (item.qtd <= 0) {
                carrinho.splice(index, 1);
            }
        }

        salvarCarrinho();
        renderizarCarrinho();
    });

    btnFinalizar?.addEventListener("click", () => {
        if (carrinho.length === 0) return;

        for (const item of carrinho) {
            if (!Number.isInteger(Number(item.id)) || Number(item.id) <= 0) {
                mostrarToast("Existe um produto sem ID válido no carrinho.");
                console.error("Produto inválido no carrinho:", item);
                return;
            }
        }

        salvarCarrinho();

        console.log("Carrinho enviado para pagamento:", carrinho);

        mostrarToast("Pedido salvo! Redirecionando para pagamento...");

        setTimeout(() => {
            window.location.href = "pagamento.html";
        }, 800);
    });

    carregarProdutos();
    renderizarCarrinho();
});
