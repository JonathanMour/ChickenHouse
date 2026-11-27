document.addEventListener("DOMContentLoaded", async () => {

    const containerItens = document.getElementById("itens-pedido");
    const subtotalEl = document.getElementById("subtotal-valor");
    const entregaEl = document.getElementById("entrega-valor");
    const totalEl = document.getElementById("total-valor");
    const btnFinalizar = document.getElementById("btn-finalizar");

    const dadosCartao = document.getElementById("dados-cartao");
    const opcaoTroco = document.getElementById("opcao-troco");
    const campoValorTroco = document.getElementById("campo-valor-troco");
    const valorTrocoInput = document.getElementById("valor-troco");

    const containerEnderecos = document.getElementById("lista-enderecos-pagamento");
    const blocoEndereco = document.getElementById("bloco-endereco");
    const erroEndereco = document.getElementById("erro-endereco");

    const TAXA_ENTREGA = 6.00;
    const URL_FINALIZAR = "/ChickenHouse/PedidoController?op=FinalizarCompra";
    const URL_PRODUTOS = "/ChickenHouse/ProdutoController?op=listarDisponiveis";
    const URL_ENDERECOS = "/ChickenHouse/EnderecoServlet?op=Listar";

    let enderecoSelecionadoId = null;

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function atualizarFormaPagamento() {

        const forma = document.querySelector(
            'input[name="pagamento"]:checked'
        )?.value;

        const pagamentoCartao = forma === "credito" || forma === "debito";
        const pagamentoDinheiro = forma === "dinheiro";

        if (dadosCartao) {
            dadosCartao.hidden = !pagamentoCartao;

            dadosCartao.querySelectorAll("input:not([type='checkbox'])").forEach(input => {
                input.required = pagamentoCartao;
            });
        }

        if (opcaoTroco) {
            opcaoTroco.hidden = !pagamentoDinheiro;
        }

        if (!pagamentoDinheiro) {
            document.querySelectorAll('input[name="troco"]').forEach(input => {
                input.checked = input.value === "nao";
            });

            if (campoValorTroco) {
                campoValorTroco.hidden = true;
            }

            if (valorTrocoInput) {
                valorTrocoInput.value = "";
                valorTrocoInput.required = false;
            }
        } else {
            atualizarCampoTroco();
        }
    }

    function atualizarCampoTroco() {

        const precisaTroco = document.querySelector(
            'input[name="troco"]:checked'
        )?.value === "sim";

        if (campoValorTroco) {
            campoValorTroco.hidden = !precisaTroco;
        }

        if (valorTrocoInput) {
            valorTrocoInput.required = precisaTroco;

            if (!precisaTroco) {
                valorTrocoInput.value = "";
            }
        }
    }

    async function carregarEnderecosCliente() {
        if (!containerEnderecos) return;

        try {
            const resp = await fetch(URL_ENDERECOS, {
                method: "GET",
                credentials: "same-origin"
            });

            if (!resp.ok) {
                throw new Error("Erro ao buscar endereços");
            }

            const dados = await resp.json();
            const enderecos = Array.isArray(dados)
                ? dados
                : (Array.isArray(dados.enderecos) ? dados.enderecos : []);

            if (enderecos.length === 0) {
                enderecoSelecionadoId = null;
                containerEnderecos.innerHTML = `
                    <div class="sem-endereco-box">
                        Você ainda não possui endereço cadastrado.
                        <a href="perfil.html">Cadastre um endereço no seu perfil</a> antes de finalizar.
                    </div>
                `;
                return;
            }

            containerEnderecos.innerHTML = "";

            enderecos.forEach((end, index) => {
                const id = Number(end.id || end.idEndereco || end.id_endereco);
                const rua = end.rua || end.logradouro || "";
                const numero = end.numero || "S/N";
                const bairro = end.bairro || "";
                const cidade = end.cidade || "";
                const cep = end.cep || "";
                const complemento = end.complemento ? ` - ${end.complemento}` : "";

                const label = document.createElement("label");
                label.className = "endereco-card";
                label.innerHTML = `
                    <input type="radio" name="enderecoEntrega" value="${id}">
                    <div class="endereco-info">
                        <strong>${rua}, ${numero}${complemento}</strong>
                        <span>${bairro}${cidade ? " - " + cidade : ""}</span>
                        ${cep ? `<span>CEP: ${cep}</span>` : ""}
                    </div>
                `;

                const radio = label.querySelector("input");
                radio.addEventListener("change", () => {
                    enderecoSelecionadoId = id;
                    document.querySelectorAll(".endereco-card").forEach(c => {
                        c.classList.remove("selecionado");
                    });
                    label.classList.add("selecionado");
                    if (erroEndereco) erroEndereco.hidden = true;
                });

                if (index === 0 && Number.isInteger(id) && id > 0) {
                    radio.checked = true;
                    enderecoSelecionadoId = id;
                    label.classList.add("selecionado");
                }

                containerEnderecos.appendChild(label);
            });

        } catch (e) {
            console.error(e);
            enderecoSelecionadoId = null;
            containerEnderecos.innerHTML = `
                <div class="sem-endereco-box">
                    Não foi possível carregar seus endereços. Verifique se está logado ou
                    <a href="perfil.html">cadastre um endereço no perfil</a>.
                </div>
            `;
        }
    }

    function validarEnderecoObrigatorio() {
        const marcado = document.querySelector('input[name="enderecoEntrega"]:checked');
        const idMarcado = marcado ? Number(marcado.value) : Number(enderecoSelecionadoId);

        if (!Number.isInteger(idMarcado) || idMarcado <= 0) {
            if (erroEndereco) {
                erroEndereco.textContent = "É obrigatório selecionar um endereço de entrega antes de confirmar o pedido.";
                erroEndereco.hidden = false;
            }
            blocoEndereco?.scrollIntoView({ behavior: "smooth", block: "center" });
            return false;
        }

        enderecoSelecionadoId = idMarcado;
        if (erroEndereco) erroEndereco.hidden = true;
        return true;
    }

    document.querySelectorAll('input[name="pagamento"]').forEach(input => {
        input.addEventListener("change", atualizarFormaPagamento);
    });

    document.querySelectorAll('input[name="troco"]').forEach(input => {
        input.addEventListener("change", atualizarCampoTroco);
    });

    atualizarFormaPagamento();
    await carregarEnderecosCliente();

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

        // 1) Validação obrigatória do endereço antes de qualquer envio
        if (!validarEnderecoObrigatorio()) {
            alert("Selecione um endereço de entrega antes de confirmar o pedido.");
            return;
        }

        const forma = document.querySelector(
            'input[name="pagamento"]:checked'
        )?.value;

        if (!forma) {
            alert("Selecione uma forma de pagamento.");
            return;
        }

        if (forma === "credito" || forma === "debito") {

            const camposCartao = dadosCartao.querySelectorAll(
                "input:not([type='checkbox'])"
            );

            for (const campo of camposCartao) {
                if (!campo.value.trim()) {
                    campo.reportValidity();
                    return;
                }
            }
        }

        let precisaTroco = false;
        let valorTroco = null;

        if (forma === "dinheiro") {

            precisaTroco = document.querySelector(
                'input[name="troco"]:checked'
            )?.value === "sim";

            if (precisaTroco) {

                valorTroco = Number(valorTrocoInput.value);

                if (!valorTrocoInput.value || !Number.isFinite(valorTroco)) {
                    alert("Informe o valor para o troco.");
                    valorTrocoInput.focus();
                    return;
                }

                if (valorTroco < total) {
                    alert(
                        "O valor informado para o troco precisa ser igual ou maior que o total da compra."
                    );
                    valorTrocoInput.focus();
                    return;
                }
            }
        }

        btnFinalizar.disabled = true;
        btnFinalizar.textContent = "Finalizando...";

        try {

            await recuperarIdsProdutos();

            const dadosCompra = {
                idEndereco: Number(enderecoSelecionadoId),
                formaPagamento: forma,
                precisaTroco: precisaTroco,
                valorTroco: valorTroco,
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

            let mensagem = "Pedido Concluido!\n" +
                "Código: " + resultado.codigoCompra + "\n" +
                "Total: " + formatarMoeda(resultado.total);

            if (forma === "dinheiro" && precisaTroco) {
                mensagem += "\nValor a Pagar: " + formatarMoeda(resultado.valorPago);
                mensagem += "\nTroco a devolver: " + formatarMoeda(resultado.troco);
            }

            alert(mensagem);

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