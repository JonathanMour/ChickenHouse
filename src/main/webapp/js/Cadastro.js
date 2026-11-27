
document.addEventListener("DOMContentLoaded", () => {
    const botoesAba = document.querySelectorAll(".aba-btn");
    const formularios = document.querySelectorAll(".auth-form");
    const linkEntrarNavbar = document.querySelector(".navbar-container .entrar");
    const formCadastro = document.getElementById("form-cadastro");

    const senhaInput = document.getElementById("senha");
    const confirmarSenhaInput = document.getElementById("confirmar-senha");
    const cpfInput = document.getElementById("cpf");
    const telefoneInput = document.getElementById("telefone");
    const cepInput = document.getElementById("cep");

    function ativarAba(alvoId) {
        if (!alvoId) return;

        botoesAba.forEach((botao) => {
            botao.classList.toggle("ativa", botao.dataset.alvo === alvoId);
        });

        formularios.forEach((form) => {
            form.classList.toggle("ativo", form.id === alvoId);
        });
    }

    botoesAba.forEach((botao) => {
        botao.addEventListener("click", () => {
            ativarAba(botao.dataset.alvo);
        });
    });

    if (linkEntrarNavbar) {
        linkEntrarNavbar.addEventListener("click", (event) => {
            event.preventDefault();
            ativarAba("form-entrar");

            document.getElementById("entrar-card")?.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });
        });
    }

    if (cpfInput) {
        cpfInput.addEventListener("input", () => {
            let digitos = cpfInput.value.replace(/\D/g, "").slice(0, 11);
            digitos = digitos.replace(/(\d{3})(\d)/, "$1.$2");
            digitos = digitos.replace(/(\d{3})(\d)/, "$1.$2");
            digitos = digitos.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
            cpfInput.value = digitos;
        });
    }

    if (telefoneInput) {
        telefoneInput.addEventListener("input", () => {
            let digitos = telefoneInput.value.replace(/\D/g, "").slice(0, 11);

            if (digitos.length <= 10) {
                digitos = digitos.replace(/(\d{2})(\d)/, "($1) $2");
                digitos = digitos.replace(/(\d{4})(\d{1,4})$/, "$1-$2");
            } else {
                digitos = digitos.replace(/(\d{2})(\d)/, "($1) $2");
                digitos = digitos.replace(/(\d{5})(\d{1,4})$/, "$1-$2");
            }

            telefoneInput.value = digitos;
        });
    }

    if (cepInput) {
        cepInput.addEventListener("input", () => {
            let digitos = cepInput.value.replace(/\D/g, "").slice(0, 8);

            if (digitos.length > 5) {
                digitos = digitos.replace(/^(\d{5})(\d)/, "$1-$2");
            }

            cepInput.value = digitos;
        });

        cepInput.addEventListener("blur", async () => {
            const cep = cepInput.value.replace(/\D/g, "");

            if (cep.length !== 8) return;

            try {
                const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const dados = await resposta.json();

                if (dados.erro) {
                    alert("CEP não encontrado.");
                    return;
                }

                document.getElementById("rua").value = dados.logradouro || "";
                document.getElementById("bairro").value = dados.bairro || "";
                document.getElementById("cidade").value = dados.localidade || "";
                document.getElementById("estado").value = dados.uf || "";

                document.getElementById("numero").focus();
            } catch (erro) {
                alert("Não foi possível consultar o CEP. Preencha o endereço manualmente.");
            }
        });
    }

    if (formCadastro && senhaInput && confirmarSenhaInput) {
        function validarSenhas() {
            if (confirmarSenhaInput.value && senhaInput.value !== confirmarSenhaInput.value) {
                confirmarSenhaInput.setCustomValidity("As senhas não coincidem.");
            } else {
                confirmarSenhaInput.setCustomValidity("");
            }
        }

        senhaInput.addEventListener("input", validarSenhas);
        confirmarSenhaInput.addEventListener("input", validarSenhas);

        formCadastro.addEventListener("submit", (event) => {
            validarSenhas();

            if (!formCadastro.checkValidity()) {
                event.preventDefault();
                formCadastro.reportValidity();
            }
        });
    }

    const parametros = new URLSearchParams(window.location.search);

    const erros = {
        "cadastro-duplicado": "CPF ou e-mail já cadastrado.",
        "duplicado": "CPF ou e-mail já cadastrado.",
        "cpf": "O CPF deve possuir 11 números.",
        "telefone": "Telefone inválido.",
        "senha": "A senha deve ter pelo menos 6 caracteres.",
        "confirmacao": "As senhas não coincidem.",
        "campos": "Preencha todos os campos corretamente.",
        "recuperacao": "Cadastro realizado, mas não foi possível recuperar o usuário.",
        "servidor": "Ocorreu um erro ao realizar o cadastro."
    };

    const erro = parametros.get("erro");

    if (erros[erro] && formCadastro) {
        ativarAba("form-cadastro");

        const mensagem = document.createElement("p");
        mensagem.textContent = erros[erro];
        mensagem.style.color = "#dc3545";
        mensagem.style.textAlign = "center";
        mensagem.style.fontWeight = "bold";
        mensagem.style.marginBottom = "15px";

        formCadastro.prepend(mensagem);

        window.history.replaceState({}, document.title, window.location.pathname);
    }
});
