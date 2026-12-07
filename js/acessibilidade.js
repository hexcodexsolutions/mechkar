/* MechKar — painel de acessibilidade (site e painel admin).
   Botão fixo no canto inferior esquerdo (atalho Alt+A). As escolhas ficam salvas neste aparelho
   (localStorage "mk_a11y") e viram atributos data-a11y-* no <html>; o visual está em css/acessibilidade.css.
   Um script curto no <head> de cada página aplica as escolhas antes de a página aparecer. */
(function () {
    var CHAVE = 'mk_a11y';
    var raiz = document.documentElement;
    var PERSISTE = ['texto', 'contraste', 'fonte', 'espaco', 'links', 'foco', 'movimento', 'cursor', 'guia', 'libras'];
    var est = ler();

    function ler() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
    function salvar() {
        var o = {};
        PERSISTE.forEach(function (k) { if (est[k]) o[k] = est[k]; });
        try { localStorage.setItem(CHAVE, JSON.stringify(o)); } catch (e) { /* modo privado: vale só nesta visita */ }
    }
    function aplicar() {
        PERSISTE.concat('leitor').forEach(function (k) {
            var v = est[k];
            if (v && !(k === 'texto' && v === '100')) raiz.setAttribute('data-a11y-' + k, v);
            else raiz.removeAttribute('data-a11y-' + k);
        });
        if (est.fonte === 'legivel') carregarFonte();
        guia.ativar(est.guia === '1');
        libras.ativar(est.libras === '1');
        if (est.leitor !== '1') voz.parar();
    }

    /* ---------- Libras: VLibras, tradutor do Governo Federal (vlibras.gov.br) ----------
       O script só é baixado quando a opção é ligada. Ele cria o botão azul do VLibras no lado direito
       da tela; desligar fecha o tradutor e esconde o botão (css/acessibilidade.css). */
    var libras = (function () {
        var URL_APP = 'https://vlibras.gov.br/app';
        var estado = 'nada', abrirQuandoPronto = false;   // nada | carregando | pronto
        function abrir() {
            var w = window.VLibrasWidget;
            if (w && typeof w.open === 'function') w.open();
        }
        function carregar() {
            estado = 'carregando';
            var s = document.createElement('script');
            s.src = URL_APP + '/vlibras-plugin.js';
            s.async = true;
            s.onload = function () {
                if (window.VLibras && window.VLibras.Widget) new window.VLibras.Widget(URL_APP);
                estado = 'pronto';
                if (abrirQuandoPronto) { abrirQuandoPronto = false; setTimeout(abrir, 150); }
            };
            s.onerror = function () {
                estado = 'nada'; s.remove();
                avisar('Não foi possível carregar o VLibras. Verifique a internet e tente de novo.');
            };
            document.body.append(s);
        }
        return {
            ativar: function (on, abrirJa) {
                if (on) {
                    if (abrirJa) abrirQuandoPronto = true;
                    if (estado === 'nada') carregar();
                    else if (estado === 'pronto' && abrirQuandoPronto) { abrirQuandoPronto = false; abrir(); }
                } else {
                    abrirQuandoPronto = false;
                    var r = document.getElementById('vlibras-app-root');
                    if (r) r.dataset.active = 'false';
                }
            }
        };
    })();
    var fonteCarregada = false;
    function carregarFonte() {
        if (fonteCarregada) return;
        fonteCarregada = true;
        var l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap';
        document.head.append(l);
    }

    /* ---------- guia de leitura ---------- */
    var guia = (function () {
        var el = null;
        function mover(y) { if (el) el.style.top = y + 'px'; }
        function mouse(e) { mover(e.clientY); }
        function toque(e) { if (e.touches[0]) mover(e.touches[0].clientY); }
        return {
            ativar: function (on) {
                if (on && !el) {
                    el = document.createElement('div');
                    el.className = 'a11y-guia'; el.setAttribute('aria-hidden', 'true');
                    el.style.top = (innerHeight / 2) + 'px';
                    document.body.append(el);
                    addEventListener('mousemove', mouse, { passive: true });
                    addEventListener('touchmove', toque, { passive: true });
                } else if (!on && el) {
                    el.remove(); el = null;
                    removeEventListener('mousemove', mouse);
                    removeEventListener('touchmove', toque);
                }
            }
        };
    })();

    /* ---------- leitura em voz alta ---------- */
    var voz = (function () {
        var ok = 'speechSynthesis' in window, marcado = null;
        function voz_pt() {
            var vs = ok ? speechSynthesis.getVoices() : [];
            return vs.find(function (v) { return /^pt-BR/i.test(v.lang); }) || vs.find(function (v) { return /^pt/i.test(v.lang); }) || null;
        }
        function desmarcar() { if (marcado) { marcado.classList.remove('a11y-lendo'); marcado = null; } }
        return {
            ok: ok,
            falar: function (texto, el) {
                if (!ok) { avisar('Este navegador não tem leitura em voz alta.'); return; }
                texto = String(texto || '').replace(/\s+/g, ' ').trim();
                if (!texto) return;
                speechSynthesis.cancel(); desmarcar();
                var u = new SpeechSynthesisUtterance(texto.slice(0, 4000));
                u.lang = 'pt-BR'; u.rate = 1;
                var v = voz_pt(); if (v) u.voice = v;
                if (el) { marcado = el; el.classList.add('a11y-lendo'); }
                u.onend = u.onerror = desmarcar;
                speechSynthesis.speak(u);
            },
            parar: function () { if (ok) speechSynthesis.cancel(); desmarcar(); }
        };
    })();
    // Com "Ler ao clicar" ligado, clicar num texto lê esse trecho (o clique continua funcionando normalmente).
    document.addEventListener('click', function (e) {
        if (est.leitor !== '1' || e.target.closest('.a11y-painel,.a11y-bt')) return;
        var el = e.target.closest('p,li,h1,h2,h3,h4,td,th,label,blockquote,button,a,small,b,span,div');
        if (!el) return;
        var txt = el.getAttribute('aria-label') || el.innerText;
        voz.falar(txt, el);
    }, true);

    /* ---------- pular para o conteúdo ---------- */
    function irParaConteudo(e) {
        var m = document.querySelector('#main, #conteudo, main');
        if (!m) return;
        e.preventDefault();
        if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1');
        m.focus(); m.scrollIntoView({ block: 'start' });
    }

    /* ---------- painel ---------- */
    var ico = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var IC = {
        pessoa: ico('<circle cx="12" cy="4.5" r="2"/><path d="M4 8.5l8 1.5 8-1.5M12 10v5M12 15l-3.5 6.5M12 15l3.5 6.5"/>'),
        contraste: ico('<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 010 18z" fill="currentColor"/>'),
        fonte: ico('<path d="M4 20l6-16 6 16M6.5 14h7M17 20h4M19 11v9"/>'),
        espaco: ico('<path d="M4 6h16M4 12h16M4 18h16M2 9l2 3-2 3M22 9l-2 3 2 3"/>'),
        link: ico('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/><path d="M4 22h16"/>'),
        foco: ico('<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M2 4h4M18 4h4M2 20h4M18 20h4M2 4v3M22 4v3M2 17v3M22 17v3"/>'),
        pausa: ico('<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>'),
        cursor: ico('<path d="M5 3l14 10-6 1-3 6z"/>'),
        guia: ico('<path d="M3 9h18M3 15h18"/><rect x="3" y="9" width="18" height="6" fill="currentColor" opacity=".25" stroke="none"/>'),
        voz: ico('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12"/>'),
        maos: ico('<path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10V4.5a1.5 1.5 0 013 0V11M14 10.5V6a1.5 1.5 0 013 0v7.5a6.5 6.5 0 01-6.5 6.5h-.3a6 6 0 01-4.6-2.2L3.4 15a1.5 1.5 0 012.3-1.9L8 15"/>')
    };
    var OPCOES = [
        ['contraste', 'alto', 'Alto contraste', 'Preto, branco e amarelo', IC.contraste],
        ['fonte', 'legivel', 'Fonte legível', 'Letras mais fáceis de distinguir', IC.fonte],
        ['espaco', '1', 'Espaçar texto', 'Mais espaço entre letras e linhas', IC.espaco],
        ['links', '1', 'Destacar links', 'Sublinha links e marca botões', IC.link],
        ['foco', '1', 'Foco reforçado', 'Contorno forte ao usar o teclado', IC.foco],
        ['movimento', 'reduzido', 'Parar animações', 'Sem movimento nem transições', IC.pausa],
        ['cursor', '1', 'Cursor grande', 'Seta maior e com contorno', IC.cursor],
        ['guia', '1', 'Guia de leitura', 'Faixa que segue o mouse', IC.guia],
        ['leitor', '1', 'Ler ao clicar', 'Clique num texto para ouvir', IC.voz],
        ['libras', '1', 'Libras (VLibras)', 'Tradutor do Governo Federal', IC.maos]
    ];
    var NOMES = { '100': 'normal', '115': '115%', '130': '130%', '150': '150%' };
    var bt, painel, aviso;

    function avisar(t) { if (aviso) { aviso.textContent = ''; setTimeout(function () { aviso.textContent = t; }, 30); } }
    function marcar() {
        painel.querySelectorAll('[data-texto]').forEach(function (b) { b.setAttribute('aria-pressed', String((est.texto || '100') === b.dataset.texto)); });
        painel.querySelectorAll('[data-op]').forEach(function (b) { b.setAttribute('aria-pressed', String(est[b.dataset.op] === b.dataset.v)); });
    }
    function montar() {
        var pular = document.createElement('a');
        pular.className = 'a11y-pular'; pular.href = '#'; pular.textContent = 'Pular para o conteúdo';
        pular.addEventListener('click', irParaConteudo);
        document.body.prepend(pular);

        bt = document.createElement('button');
        bt.type = 'button'; bt.className = 'a11y-bt';
        bt.setAttribute('aria-label', 'Acessibilidade (Alt+A)'); bt.title = 'Acessibilidade (Alt+A)';
        bt.setAttribute('aria-expanded', 'false'); bt.setAttribute('aria-controls', 'a11y-painel');
        bt.innerHTML = IC.pessoa;

        painel = document.createElement('section');
        painel.id = 'a11y-painel'; painel.className = 'a11y-painel'; painel.hidden = true;
        painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-labelledby', 'a11y-titulo');
        painel.innerHTML =
            '<div class="a11y-cab"><h2 id="a11y-titulo">' + IC.pessoa + 'Acessibilidade</h2><button type="button" class="a11y-fechar" data-fechar aria-label="Fechar acessibilidade">✕</button></div>' +
            '<p class="a11y-dica">Abra e feche com <kbd>Alt</kbd> + <kbd>A</kbd>. As escolhas ficam salvas neste aparelho.</p>' +
            '<span class="a11y-rot" id="a11y-rot-texto">Tamanho do texto</span>' +
            '<div class="a11y-seg" role="group" aria-labelledby="a11y-rot-texto">' +
            ['100', '115', '130', '150'].map(function (v) { return '<button type="button" data-texto="' + v + '" aria-pressed="false">' + (v === '100' ? 'A' : v + '%') + '</button>'; }).join('') + '</div>' +
            '<span class="a11y-rot">Visual e leitura</span><div class="a11y-grade">' +
            OPCOES.map(function (o) { return '<button type="button" class="a11y-op" data-op="' + o[0] + '" data-v="' + o[1] + '" aria-pressed="false">' + o[4] + '<b>' + o[2] + '</b><small>' + o[3] + '</small></button>'; }).join('') + '</div>' +
            (voz.ok ? '<div class="a11y-voz"><button type="button" data-ler>Ler esta página</button><button type="button" data-parar>Parar leitura</button></div>' : '') +
            '<div class="a11y-rodape"><small>MechKar · acessibilidade</small><button type="button" class="a11y-restaurar" data-restaurar>Restaurar padrão</button></div>' +
            '<p class="a11y-so-leitor" aria-live="polite" data-aviso></p>';
        aviso = painel.querySelector('[data-aviso]');
        document.body.append(painel, bt);
        marcar();

        // Os cliques são ouvidos na janela, na fase de captura: assim o painel continua funcionando
        // mesmo quando o VLibras está aberto (ele intercepta os cliques da página para traduzir textos).
        window.addEventListener('click', function (e) {
            if (!e.target.closest) return;
            if (e.target.closest('.a11y-bt')) { alternar(); return; }
            if (painel.contains(e.target)) cliquePainel(e);
        }, true);
        function cliquePainel(e) {
            var b = e.target.closest('button');
            if (!b) return;
            if (b.hasAttribute('data-fechar')) return alternar(false);
            if (b.dataset.texto) { est.texto = b.dataset.texto; mudou('Tamanho do texto: ' + NOMES[b.dataset.texto] + '.'); return; }
            if (b.dataset.op) {
                var k = b.dataset.op, liga = est[k] !== b.dataset.v;
                est[k] = liga ? b.dataset.v : '';
                mudou(b.querySelector('b').textContent + (liga ? ' ligado.' : ' desligado.'));
                if (k === 'leitor' && liga) voz.falar('Leitura ao clicar ligada. Clique em um texto para ouvir.');
                if (k === 'libras' && liga) { libras.ativar(true, true); alternar(false, true); }
                return;
            }
            if (b.hasAttribute('data-ler')) {
                var m = document.querySelector('#main, #conteudo, main') || document.body;
                voz.falar(m.innerText, null); return;
            }
            if (b.hasAttribute('data-parar')) { voz.parar(); return; }
            if (b.hasAttribute('data-restaurar')) { est = {}; mudou('Configurações de acessibilidade restauradas.'); }
        }
    }
    function mudou(msg) { aplicar(); salvar(); marcar(); avisar(msg); }
    function alternar(abrir, semFoco) {
        if (!painel) return;
        abrir = abrir === undefined ? painel.hidden : abrir;
        painel.hidden = !abrir;
        bt.setAttribute('aria-expanded', String(abrir));
        if (semFoco) return;
        if (abrir) (painel.querySelector('[data-texto][aria-pressed=true]') || painel.querySelector('button')).focus();
        else bt.focus();
    }
    document.addEventListener('keydown', function (e) {
        if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); alternar(); }
        else if (e.key === 'Escape' && painel && !painel.hidden) { alternar(false); }
    });
    document.addEventListener('pointerdown', function (e) {
        if (painel && !painel.hidden && !e.target.closest('.a11y-painel,.a11y-bt')) alternar(false, true);
    });

    /* O botão sobe quando o rodapé do site aparece na tela, para não ficar por cima dele. */
    var pedido = 0;
    function desviarRodape() {
        pedido = 0;
        var f = document.querySelector('.ftr');
        var z = parseFloat(getComputedStyle(raiz).zoom) || 1;
        var visivel = f ? Math.max(0, innerHeight - f.getBoundingClientRect().top) : 0;
        raiz.style.setProperty('--a11y-sobe', Math.round(visivel / z) + 'px');
    }
    function agendar() { if (!pedido) pedido = requestAnimationFrame(desviarRodape); }
    addEventListener('scroll', agendar, { passive: true });
    addEventListener('resize', agendar);
    function iniciar() {
        montar(); aplicar();
        new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true });
        agendar();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
