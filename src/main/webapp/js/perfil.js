
document.addEventListener("DOMContentLoaded", async () => {
    const nomeMenu = document.getElementById("nome-menu");
    const resumoNome = document.getElementById("nome-usuario");
    const resumoEmail = document.getElementById("email-usuario");
    const inputNome = document.getElementById("perfil-nome");
    const inputEmail = document.getElementById("perfil-email");
    const inputTelefone = document.getElementById("perfil-telefone");
    const inputCpf = document.getElementById("perfil-cpf");
    const foto = document.getElementById("foto-perfil");
    const avatarPadrao = document.getElementById("avatar-padrao");
    const inputFoto = document.getElementById("input-foto");
    const btnRemoverFoto = document.getElementById("btn-remover-foto");
    const mensagemPerfil = document.getElementById("mensagem-perfil");
    const toast = document.getElementById("toast-aviso");

    const listaEnderecos = document.getElementById("lista-enderecos");
    const formEndereco = document.getElementById("form-endereco");
    const enderecoOp = document.getElementById("endereco-op");
    const enderecoId = document.getElementById("endereco-id");
    const tituloFormEndereco = document.getElementById("titulo-form-endereco");
    const btnCancelarEndereco = document.getElementById("btn-cancelar-endereco");

    function mostrarMensagem(msg) {
        if (mensagemPerfil) {
            mensagemPerfil.textContent = msg;
            mensagemPerfil.style.display = "block";
        }

        if (toast) {
            toast.textContent = msg;
            toast.classList.add("visivel");

            setTimeout(() => {
                toast.classList.remove("visivel");
            }, 3000);
        }
    }

    function mostrarAvatarPadrao() {
        if (foto) {
            foto.src = "";
            foto.style.display = "none";
        }

        if (avatarPadrao) {
            avatarPadrao.style.display = "block";
        }

        if (inputFoto) {
            inputFoto.value = "";
        }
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

    async function carregarEnderecos() {
        if (!listaEnderecos) return;

        try {
            const resposta = await fetch("EnderecoServlet?op=Listar", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!resposta.ok) {
                throw new Error("Não foi possível carregar os endereços.");
            }

            const resultado = await resposta.json();
            const enderecos = Array.isArray(resultado)
                ? resultado
                : resultado.enderecos || [];

            listaEnderecos.innerHTML = "";

            if (enderecos.length === 0) {
                listaEnderecos.innerHTML = "<p>Nenhum endereço cadastrado.</p>";
                return;
            }

            enderecos.forEach(endereco => {
                const principal = endereco.principal === true
                    || endereco.principal === 1
                    || endereco.principal === "true";

                const card = document.createElement("div");
                card.className = "endereco-item";

                card.innerHTML = `
                    <h3>${escaparHTML(endereco.rua)}, ${escaparHTML(endereco.numero)}</h3>
                    <p>${escaparHTML(endereco.bairro)} - ${escaparHTML(endereco.cidade)}/${escaparHTML(endereco.estado)}</p>
                    <p>CEP: ${escaparHTML(endereco.cep)}</p>
                    <p>${escaparHTML(endereco.complemento || "")}</p>
                    ${principal ? "<strong>Endereço principal</strong>" : ""}
                    <div class="acoes-endereco">
                        <button type="button" class="btn-editar-endereco">Editar</button>
                        <button type="button" class="btn-excluir-endereco">Excluir</button>
                        ${principal ? "" : '<button type="button" class="btn-principal-endereco">Definir como principal</button>'}
                    </div>
                `;

                card.querySelector(".btn-editar-endereco").addEventListener("click", () => {
                    editarEndereco(endereco);
                });

                card.querySelector(".btn-excluir-endereco").addEventListener("click", () => {
                    excluirEndereco(endereco.id);
                });

                const btnPrincipal = card.querySelector(".btn-principal-endereco");

                if (btnPrincipal) {
                    btnPrincipal.addEventListener("click", () => {
                        definirPrincipal(endereco.id);
                    });
                }

                listaEnderecos.appendChild(card);
            });

        } catch (erro) {
            console.error("Erro ao carregar endereços:", erro);
            listaEnderecos.innerHTML = "<p>Não foi possível carregar seus endereços.</p>";
        }
    }

    function editarEndereco(endereco) {
        document.getElementById("endereco-cep").value = endereco.cep || "";
        document.getElementById("endereco-rua").value = endereco.rua || "";
        document.getElementById("endereco-numero").value = endereco.numero || "";
        document.getElementById("endereco-bairro").value = endereco.bairro || "";
        document.getElementById("endereco-cidade").value = endereco.cidade || "";
        document.getElementById("endereco-estado").value = endereco.estado || "";
        document.getElementById("endereco-complemento").value = endereco.complemento || "";

        enderecoOp.value = "Atualizar";
        enderecoId.value = endereco.id;
        tituloFormEndereco.textContent = "Editar endereço";
        btnCancelarEndereco.style.display = "inline-block";

        formEndereco.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    function limparFormularioEndereco() {
        formEndereco.reset();
        enderecoOp.value = "Adicionar";
        enderecoId.value = "";
        tituloFormEndereco.textContent = "Adicionar novo endereço";
        btnCancelarEndereco.style.display = "none";
    }

    async function excluirEndereco(id) {
        if (!confirm("Deseja realmente excluir este endereço?")) return;

        try {
            const dados = new URLSearchParams();
            dados.append("op", "Excluir");
            dados.append("id", id);

            const resposta = await fetch("EnderecoServlet", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: dados
            });

            const resultado = await resposta.json();

            if (!resposta.ok || resultado.sucesso !== true) {
                throw new Error(resultado.mensagem || "Não foi possível excluir o endereço.");
            }

            mostrarMensagem("Endereço excluído com sucesso!");
            await carregarEnderecos();

        } catch (erro) {
            console.error("Erro ao excluir endereço:", erro);
            mostrarMensagem(erro.message);
        }
    }

    async function definirPrincipal(id) {
        try {
            const dados = new URLSearchParams();
            dados.append("op", "Principal");
            dados.append("id", id);

            const resposta = await fetch("EnderecoServlet", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: dados
            });

            const resultado = await resposta.json();

            if (!resposta.ok || resultado.sucesso !== true) {
                throw new Error(resultado.mensagem || "Não foi possível definir o endereço principal.");
            }

            mostrarMensagem("Endereço principal atualizado!");
            await carregarEnderecos();

        } catch (erro) {
            console.error("Erro ao definir endereço principal:", erro);
            mostrarMensagem(erro.message);
        }
    }

    try {
        const resposta = await fetch("SessaoServlet", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar a sessão.");
        }

        const usuario = await resposta.json();

        if (!usuario.logado) {
            window.location.href = "cadastro.html";
            return;
        }

        const nome = usuario.nome || "";
        const email = usuario.email || "";

        if (resumoNome) resumoNome.textContent = nome;
        if (resumoEmail) resumoEmail.textContent = email;
        if (inputNome) inputNome.value = nome;
        if (inputEmail) inputEmail.value = email;
        if (inputTelefone) inputTelefone.value = usuario.telefone || "";
        if (inputCpf) inputCpf.value = usuario.cpf || "";

        if (nomeMenu) {
            const primeiroNome = nome.trim().split(/\s+/)[0] || "Meu Perfil";
            nomeMenu.textContent = "👤 " + primeiroNome;
            nomeMenu.href = "perfil.html";
        }

        if (usuario.fotoPerfil && foto && avatarPadrao) {
            foto.src = "FotoPerfilServlet?v=" + Date.now();

            foto.onload = () => {
                foto.style.display = "block";
                avatarPadrao.style.display = "none";
            };

            foto.onerror = mostrarAvatarPadrao;
        } else {
            mostrarAvatarPadrao();
        }

        if (inputFoto) {
            inputFoto.addEventListener("change", () => {
                const arquivo = inputFoto.files[0];

                if (!arquivo) return;

                const formatosPermitidos = [
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                ];

                if (!formatosPermitidos.includes(arquivo.type)) {
                    alert("Escolha uma imagem JPG, PNG ou WEBP.");
                    inputFoto.value = "";
                    return;
                }

                if (arquivo.size > 5 * 1024 * 1024) {
                    alert("A imagem deve ter no máximo 5 MB.");
                    inputFoto.value = "";
                    return;
                }

                const leitor = new FileReader();

                leitor.onload = evento => {
                    foto.src = evento.target.result;
                    foto.style.display = "block";
                    avatarPadrao.style.display = "none";
                };

                leitor.readAsDataURL(arquivo);
            });
        }

        btnRemoverFoto?.addEventListener("click", async () => {
            const confirmar = confirm("Deseja realmente remover sua foto de perfil?");

            if (!confirmar) return;

            btnRemoverFoto.disabled = true;
            btnRemoverFoto.textContent = "Removendo...";

            try {
                const resposta = await fetch("FotoPerfilServlet?acao=remover", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Accept": "application/json"
                    }
                });

                const resultado = await resposta.json();

                if (!resposta.ok || resultado.sucesso !== true) {
                    throw new Error(resultado.mensagem || "Não foi possível remover a foto.");
                }

                mostrarAvatarPadrao();
                mostrarMensagem("Foto de perfil removida com sucesso!");

            } catch (erro) {
                console.error("Erro ao remover foto:", erro);
                mostrarMensagem(erro.message || "Erro ao remover a foto de perfil.");

            } finally {
                btnRemoverFoto.disabled = false;
                btnRemoverFoto.textContent = "Remover foto";
            }
        });

        if (usuario.mensagem) {
            mostrarMensagem(usuario.mensagem);
        }

        await carregarEnderecos();

    } catch (erro) {
        console.error("Erro ao carregar perfil:", erro);
        mostrarMensagem("Não foi possível carregar os dados do perfil.");
    }

    btnCancelarEndereco?.addEventListener("click", limparFormularioEndereco);

  
formEndereco?.addEventListener("submit", async evento => {
    evento.preventDefault();

    const cep = document.getElementById("endereco-cep").value.replace(/\D/g, "");

    if (cep.length !== 8) {
        mostrarMensagem("Informe um CEP válido.");
        return;
    }

    const botaoSalvar = formEndereco.querySelector('button[type="submit"]');

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
        const dados = new URLSearchParams(new FormData(formEndereco));

        const resposta = await fetch("EnderecoServlet", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json"
            },
            body: dados
        });

        const resultado = await resposta.json();

        if (!resposta.ok || resultado.sucesso !== true) {
            throw new Error(resultado.mensagem || "Não foi possível salvar o endereço.");
        }

        mostrarMensagem(resultado.mensagem);

        limparFormularioEndereco();

        await carregarEnderecos();

    } catch (erro) {
        console.error("Erro ao salvar endereço:", erro);
        mostrarMensagem(erro.message || "Erro ao salvar endereço.");

    } finally {
        botaoSalvar.disabled = false;
        botaoSalvar.textContent = "Salvar endereço";
    }
});


    const campoCep = document.getElementById("endereco-cep");

    campoCep?.addEventListener("blur", async () => {
        const cep = campoCep.value.replace(/\D/g, "");

        if (cep.length !== 8) return;

        try {
            const resposta = await fetch("https://viacep.com.br/ws/" + cep + "/json/");

            if (!resposta.ok) return;

            const dados = await resposta.json();

            if (dados.erro) {
                mostrarMensagem("CEP não encontrado.");
                return;
            }

            document.getElementById("endereco-rua").value = dados.logradouro || "";
            document.getElementById("endereco-bairro").value = dados.bairro || "";
            document.getElementById("endereco-cidade").value = dados.localidade || "";
            document.getElementById("endereco-estado").value = dados.uf || "";

        } catch (erro) {
            console.error("Erro ao consultar CEP:", erro);
        }
    });
});
