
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

        if (inputTelefone) {
            inputTelefone.value = usuario.telefone || "";
        }

        if (inputCpf) {
            inputCpf.value = usuario.cpf || "";
        }

        if (nomeMenu) {
            const primeiroNome = nome.trim().split(/\s+/)[0] || "Meu Perfil";
            nomeMenu.textContent = "👤 " + primeiroNome;
            nomeMenu.href = "perfil.html";
        }

        // Foto salva
        if (usuario.fotoPerfil && foto && avatarPadrao) {

            foto.src = "FotoPerfilServlet?v=" + Date.now();

            foto.onload = () => {
                foto.style.display = "block";
                avatarPadrao.style.display = "none";
            };

            foto.onerror = () => {
                mostrarAvatarPadrao();
            };

        } else {
            mostrarAvatarPadrao();
        }

        // Pré-visualização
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

        // Remover foto
        btnRemoverFoto?.addEventListener("click", async () => {

            const confirmar = confirm(
                "Deseja realmente remover sua foto de perfil?"
            );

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
                    throw new Error(
                        resultado.mensagem || "Não foi possível remover a foto."
                    );
                }

                mostrarAvatarPadrao();

                mostrarMensagem("Foto de perfil removida com sucesso!");

            } catch (erro) {

                console.error("Erro ao remover foto:", erro);

                mostrarMensagem(
                    erro.message || "Erro ao remover a foto de perfil."
                );

            } finally {

                btnRemoverFoto.disabled = false;
                btnRemoverFoto.textContent = "Remover foto";
            }
        });

        if (usuario.mensagem) {
            mostrarMensagem(usuario.mensagem);
        }

    } catch (erro) {

        console.error("Erro ao carregar perfil:", erro);

        mostrarMensagem("Não foi possível carregar os dados do perfil.");
    }

});
