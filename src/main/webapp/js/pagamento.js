
document.addEventListener("DOMContentLoaded", async () => {

    const containerItens = document.getElementById("itens-pedido");
    const subtotalEl = document.getElementById("subtotal-valor");
    const entregaEl = document.getElementById("entrega-valor");
    const totalEl = document.getElementById("total-valor");
    const btnFinalizar = document.getElementById("btn-finalizar");

    const TAXA_ENTREGA = 6.00;
    const URL_FINALIZAR = "/ChickenHouse/PedidoController?op=FinalizarCompra";
    const URL_PRODUTOS = "/ChickenHouse/ProdutoController?op=listarDisponiveis";

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    let itens = [];

    try {
        itens = JSON.parse(
            localStorage.getItem("chickenhouse_pedido") || "[]"
        );

        if (!Array.isArray(itens)) {
            itens = [];
        }

    } catch (erro) {
        itens = [];
    }

    if (!containerItens || !btnFinalizar) return;

    containerItens.innerHTML = "";

    if (itens.length === 0) {

        containerItens.innerHTML =
            "<div class='item'><span>Nenhum item no pedido</span><span>R$ 0,00</span></div>";

        if (subtotalEl) subtotalEl.textContent = formatarMoeda(0);
        if (entregaEl) entregaEl.textContent = formatarMoeda(0);
        if (totalEl) totalEl.textContent = formatarMoeda(0);

        btnFinalizar.disabled = true;
        return;
    }

    let subtotal = 0;

    itens.forEach(item => {

        const qtd = Number(item.qtd) || 1;
        const preco = Number(item.preco) || 0;
        const valorItem = qtd * preco;

        subtotal += valorItem;

        const div = document.createElement("div");
        div.className = "item";

        const nome = document.createElement("span");
        nome.textContent = `${qtd}x ${item.nome}`;

        const valor = document.createElement("span");
        valor.textContent = formatarMoeda(valorItem);

        div.append(nome, valor);
        containerItens.appendChild(div);
    });

    const total = subtotal + TAXA_ENTREGA;

    if (subtotalEl) subtotalEl.textContent = formatarMoeda(subtotal);
    if (entregaEl) entregaEl.textContent = formatarMoeda(TAXA_ENTREGA);
    if (totalEl) totalEl.textContent = formatarMoeda(total);

    async function recuperarIdsProdutos() {

        const resposta = await fetch(URL_PRODUTOS, {
            method: "GET",
            credentials: "same-origin"
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar os produtos.");
        }

        const produtos = await resposta.json();

        if (!Array.isArray(produtos)) {
            throw new Error("A lista de produtos retornada é inválida.");
        }

        itens = itens.map(item => {

            let id = Number(
                item.id || item.produtoId || item.idProduto ||
                (item.produto && item.produto.id)
            );

            if (!Number.isInteger(id) || id <= 0) {

                const encontrados = produtos.filter(produto =>
                    String(produto.nome).trim().toLowerCase() ===
                    String(item.nome).trim().toLowerCase()
                );

                if (encontrados.length !== 1) {
                    throw new Error(
                        "Não foi possível identificar o produto: " +
                        item.nome
                    );
                }

                id = Number(encontrados[0].id);
            }

            if (!Number.isInteger(id) || id <= 0) {
                throw new Error(
                    "ID inválido para o produto: " + item.nome
                );
            }

            return {
                ...item,
                id: id,
                qtd: Number(item.qtd)
            };
        });

        localStorage.setItem(
            "chickenhouse_pedido",
            JSON.stringify(itens)
        );
    }

    btnFinalizar.addEventListener("click", async () => {

        if (btnFinalizar.disabled) return;

        const forma = document.querySelector(
            'input[name="pagamento"]:checked'
        )?.value;

        if (!forma) {
            alert("Selecione uma forma de pagamento.");
            return;
        }

        btnFinalizar.disabled = true;
        btnFinalizar.textContent = "Finalizando...";

        try {

            await recuperarIdsProdutos();

            const dadosCompra = {
                formaPagamento: forma,
                itens: itens.map(item => ({
                    id: Number(item.id),
                    nome: item.nome,
                    qtd: Number(item.qtd),
                    preco: Number(item.preco)
                }))
            };

            if (dadosCompra.itens.some(item =>
                !Number.isInteger(item.id) ||
                item.id <= 0 ||
                !Number.isInteger(item.qtd) ||
                item.qtd <= 0
            )) {
                throw new Error("Um dos produtos ou quantidades é inválido.");
            }

            const resposta = await fetch(URL_FINALIZAR, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dadosCompra)
            });

            const texto = await resposta.text();

            let resultado;

            try {
                resultado = JSON.parse(texto);
            } catch {
                throw new Error(
                    "O servidor não retornou uma resposta JSON válida."
                );
            }

            if (!resposta.ok || resultado.sucesso !== true) {
                throw new Error(
                    resultado.erro ||
                    "O servidor não confirmou a gravação do pedido."
                );
            }

            localStorage.removeItem("chickenhouse_pedido");

            alert(
                "Pedido gravado com sucesso!\n" +
                "Código: " + resultado.codigoCompra + "\n" +
                "Total: " + formatarMoeda(resultado.total)
            );

            window.location.href = "/ChickenHouse/meus-pedidos.html";

        } catch (erro) {

            alert(
                "Não foi possível confirmar o pedido:\n" +
                erro.message
            );

            btnFinalizar.disabled = false;
            btnFinalizar.textContent = "Finalizar Pedido";
        }

    });

});
