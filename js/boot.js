/* MechKar — controla a tela de carregamento (#boot), no site e no painel admin.
   Configuração pelos atributos do #boot:
     data-alvo    id do elemento onde a página desenha (ex.: root, app). A tela some quando ele ganha conteúdo.
     data-espera  classe de um aviso provisório (ex.: adm-carregando): enquanto ele estiver lá, a tela continua
                  e mostra o texto do aviso. Se esse aviso aparecer de novo depois (ex.: o admin acabou de
                  fazer login e o painel está carregando os dados), a tela de carregamento volta.
     data-frases  frases que vão se alternando, separadas por |.
     data-limite  segundos até mostrar "não carregou" com um botão para recarregar (opcional). */
(function () {
    var original = document.getElementById('boot');
    if (!original) return;
    var cfg = original.dataset;
    var alvo = document.getElementById(cfg.alvo || 'root');
    var espera = cfg.espera || '';
    var frases = (cfg.frases || '').split('|').filter(Boolean);
    var molde = original.cloneNode(true);       // cópia para mostrar de novo, se precisar
    var boot = null, msg = null, tm = 0, lim = 0, fixa = false;

    function iniciar(el, mensagem) {
        boot = el; msg = el.querySelector('[data-msg]'); fixa = !!mensagem;
        if (mensagem) msg.textContent = mensagem;
        var i = 0;
        tm = frases.length > 1 ? setInterval(function () {
            if (fixa) return;
            i = Math.min(i + 1, frases.length - 1);
            msg.textContent = frases[i];
        }, 1600) : 0;
        lim = +cfg.limite ? setTimeout(function () {
            if (!boot) return;
            clearInterval(tm);
            boot.classList.add('falhou');
            msg.textContent = 'Está demorando mais que o normal. Verifique a internet e tente de novo.';
            var b = document.createElement('button');
            b.type = 'button'; b.textContent = 'Recarregar';
            b.onclick = function () { location.reload(); };
            msg.after(b);
        }, +cfg.limite * 1000) : 0;
    }
    function sair() {
        if (!boot) return;
        var el = boot;
        boot = null; clearInterval(tm); clearTimeout(lim);
        el.classList.add('fora');
        setTimeout(function () { el.remove(); }, 500);
    }
    function mostrarDeNovo(mensagem) {
        var el = molde.cloneNode(true);
        el.classList.remove('fora', 'falhou');
        document.body.prepend(el);
        iniciar(el, mensagem);
    }
    function conferir() {
        var f = alvo.firstElementChild;
        if (!f) return;
        if (espera && f.classList.contains(espera)) {   // aviso provisório: fica (ou volta) a tela de carregamento
            if (boot) { fixa = true; msg.textContent = f.textContent; }
            else mostrarDeNovo(f.textContent);
            return;
        }
        sair();
    }

    iniciar(original);
    if (!alvo) { sair(); return; }
    conferir();
    // Com data-espera, continua observando para poder mostrar a tela de novo; sem ela, para na primeira tela.
    var ob = new MutationObserver(function () { conferir(); if (!espera && !boot) ob.disconnect(); });
    ob.observe(alvo, { childList: true });
})();
