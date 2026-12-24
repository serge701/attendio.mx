/* Attendio · attendio.mx — interacciones de la página */
(function () {
    'use strict';

    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var money = function (n) { return '$' + Math.round(n).toLocaleString('es-MX'); };
    var pad = function (n) { return String(n).padStart(2, '0'); };

    /* ---------- Navegación ---------- */
    var nav = $('#nav'), links = $('#navLinks'), toggle = $('#navToggle');
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toggle.addEventListener('click', function () {
        var open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open);
        toggle.innerHTML = open ? '<i class="ti ti-x"></i>' : '<i class="ti ti-menu-2"></i>';
    });
    $$('#navLinks a').forEach(function (a) {
        a.addEventListener('click', function () { links.classList.remove('open'); toggle.innerHTML = '<i class="ti ti-menu-2"></i>'; });
    });

    // Enlace activo según la sección visible
    var sections = $$('main section[id]');
    if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                $$('#navLinks a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach(function (s) { spy.observe(s); });
    }

    /* ---------- Aparición al hacer scroll ---------- */
    if ('IntersectionObserver' in window && !reduced) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
            });
        }, { threshold: 0.12 });
        $$('.reveal').forEach(function (el, i) {
            el.style.transitionDelay = ((i % 4) * 70) + 'ms';
            io.observe(el);
        });
        var steps = $('[data-steps]');
        new IntersectionObserver(function (entries, obs) {
            if (entries[0].isIntersecting) { steps.classList.add('in'); obs.disconnect(); }
        }, { threshold: 0.4 }).observe(steps);
    } else {
        $$('.reveal').forEach(function (el) { el.classList.add('in'); });
        $('[data-steps]').classList.add('in');
    }

    /* ---------- Demo en vivo del hero ---------- */
    var people = [
        ['María Rodríguez', 'Entrada matriz', 'face', 7 * 60 + 51],
        ['José López', 'Entrada matriz', 'finger', 7 * 60 + 53],
        ['Ana Gómez', 'Sucursal Centro', 'face', 7 * 60 + 55],
        ['Luis Hernández', 'Entrada matriz', 'face', 7 * 60 + 56],
        ['Carmen Martínez', 'Sucursal Centro', 'finger', 7 * 60 + 58],
        ['Pedro Jiménez', 'Bodega', 'face', 7 * 60 + 59],
        ['Sofía Flores', 'Entrada matriz', 'card', 8 * 60 + 1],
        ['Fernando Aguilar', 'Sucursal Centro', 'face', 8 * 60 + 3],
        ['Valeria Navarro', 'Entrada matriz', 'face', 8 * 60 + 6],
        ['Ricardo Morales', 'Bodega', 'finger', 8 * 60 + 8],
        ['Daniela Castillo', 'Entrada matriz', 'face', 8 * 60 + 9],
        ['Jorge Ramírez', 'Sucursal Centro', 'face', 8 * 60 + 17],
        ['Paola Ruiz', 'Entrada matriz', 'finger', 8 * 60 + 24]
    ];
    var TOTAL = 14, START = 8 * 60, TOL = 10;
    var colors = [['#e8f0ff', '#1f5fd6'], ['#e3f8f5', '#0a9e90'], ['#fff1e0', '#c66a00'], ['#f0eaff', '#6d4ad6'], ['#ffe8ef', '#c2366b']];
    var verbIcon = { face: 'ti-face-id', finger: 'ti-fingerprint', card: 'ti-id' };
    var demo = {
        feed: $('[data-demo-feed]'), clock: $('[data-demo-clock]'), ring: $('[data-demo-ring]'),
        pct: $('[data-demo-pct]'), ontime: $('[data-demo-ontime]'), late: $('[data-demo-late]'),
        pending: $('[data-demo-pending]'), device: $('.demo-device'), msg: $('[data-device-msg]'),
        dtime: $('[data-device-time]'), sync: $('.demo-sync'), syncText: $('[data-demo-sync]')
    };
    var dateEl = $('[data-demo-date]');
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

    var simMin, idx, stats, timer;
    function hm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
    function initials(n) { return n.split(' ').map(function (w) { return w[0]; }).slice(0, 2).join(''); }

    function resetDemo() {
        simMin = 7 * 60 + 50; idx = 0; stats = { ontime: 0, late: 0 };
        demo.feed.innerHTML = '';
        renderStats();
    }
    function renderStats() {
        var arrived = stats.ontime + stats.late, p = Math.round(arrived / TOTAL * 100);
        demo.ring.style.setProperty('--p', p);
        demo.pct.textContent = p + '%';
        demo.ontime.textContent = stats.ontime;
        demo.late.textContent = stats.late;
        demo.pending.textContent = TOTAL - arrived;
    }
    function punch(person) {
        var name = person[0], first = name.split(' ')[0], late = person[3] > START + TOL;
        var c = colors[idx % colors.length];
        demo.device.classList.add('ok');
        demo.msg.textContent = '¡Bienvenid' + (/a$/.test(first) ? 'a' : 'o') + ', ' + first + '!';
        demo.sync.classList.add('busy');
        demo.syncText.textContent = 'Enviando checada…';
        setTimeout(function () {
            var li = document.createElement('li');
            li.innerHTML = '<span class="av" style="background:' + c[0] + ';color:' + c[1] + '">' + initials(name) + '</span>' +
                '<span class="who"><b>' + name + '</b><small><i class="ti ' + verbIcon[person[2]] + '"></i> ' + person[1] + '</small></span>' +
                '<span class="tag ' + (late ? 'tag-late' : 'tag-ok') + '">' + (late ? 'Retardo' : 'A tiempo') + '</span>' +
                '<span class="t">' + hm(person[3]) + '</span>';
            demo.feed.insertBefore(li, demo.feed.firstChild);
            while (demo.feed.children.length > 6) demo.feed.removeChild(demo.feed.lastChild);
            stats[late ? 'late' : 'ontime']++;
            renderStats();
            demo.sync.classList.remove('busy');
            demo.syncText.textContent = 'Sincronizado';
        }, 650);
        setTimeout(function () { demo.device.classList.remove('ok'); demo.msg.textContent = 'Acerca tu rostro'; }, 1500);
    }
    function tick() {
        simMin++;
        demo.clock.textContent = hm(simMin) + ':00';
        demo.dtime.textContent = hm(simMin);
        while (idx < people.length && people[idx][3] <= simMin) { punch(people[idx]); idx++; }
        if (idx >= people.length && simMin > people[people.length - 1][3] + 6) { resetDemo(); }
    }
    if (demo.feed) {
        resetDemo();
        if (reduced) {
            people.slice(0, 6).forEach(function (p) { idx++; punch(p); });
        } else {
            timer = setInterval(tick, 900);
            document.addEventListener('visibilitychange', function () {
                clearInterval(timer);
                if (!document.hidden) timer = setInterval(tick, 900);
            });
        }
    }

    /* ---------- Antes / después ---------- */
    var sw = $('.compare-switch');
    $$('[data-compare]').forEach(function (b) {
        b.addEventListener('click', function () {
            var k = b.dataset.compare;
            $$('[data-compare]').forEach(function (x) { x.classList.toggle('active', x === b); });
            sw.classList.toggle('on', k === 'despues');
            $$('[data-compare-panel]').forEach(function (p) { p.hidden = p.dataset.comparePanel !== k; });
        });
    });

    /* ---------- Recorrido con pestañas (rota solo hasta que el usuario elige) ---------- */
    var tabs = $$('[data-tour]'), bar = $('[data-tour-progress]'), tour = $('.tour');
    var cur = 0, auto = !reduced, paused = false, t0 = Date.now(), DUR = 7000;
    function show(i) {
        cur = i;
        tabs.forEach(function (t, j) { t.classList.toggle('active', j === i); t.setAttribute('aria-selected', j === i); });
        $$('[data-tour-panel]').forEach(function (p) { p.classList.toggle('active', p.dataset.tourPanel === tabs[i].dataset.tour); });
        t0 = Date.now();
    }
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { auto = false; bar.style.width = '0'; show(i); }); });
    tour.addEventListener('mouseenter', function () { paused = true; });
    tour.addEventListener('mouseleave', function () { paused = false; t0 = Date.now() - (parseFloat(bar.style.width) || 0) / 100 * DUR; });
    (function loop() {
        if (auto && !paused) {
            var r = (Date.now() - t0) / DUR;
            if (r >= 1) { show((cur + 1) % tabs.length); r = 0; }
            bar.style.width = (r * 100) + '%';
        }
        requestAnimationFrame(loop);
    })();

    /* ---------- Sliders ---------- */
    function fill(r) { r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
    function plan(emp) {
        if (emp <= 25) return { name: 'Básico', price: 599, key: '25' };
        if (emp <= 75) return { name: 'Profesional', price: 899, key: '75' };
        if (emp <= 300) return { name: 'Empresarial', price: 1999, key: '300' };
        return { name: 'A la medida', price: 0, key: '' };
    }

    // Calculadora
    var cEmp = $('#cEmp'), cSal = $('#cSal'), cMin = $('#cMin');
    function calc() {
        [cEmp, cSal, cMin].forEach(fill);
        var emp = +cEmp.value, sal = +cSal.value, min = +cMin.value, days = 24;
        $('[data-out="cEmp"]').textContent = emp;
        $('[data-out="cSal"]').textContent = money(sal);
        $('[data-out="cMin"]').textContent = min + ' min';
        var hours = emp * min * days / 60, loss = hours * (sal / 8);
        var p = plan(emp);
        $('[data-calc-loss]').textContent = money(loss);
        $('[data-calc-hours]').textContent = Math.round(hours).toLocaleString('es-MX') + ' horas pagadas sin trabajar';
        $('[data-calc-plan]').textContent = p.name;
        $('[data-calc-price]').textContent = p.price ? money(p.price) + ' + IVA' : 'Cotización';
        var ratio = p.price ? loss / p.price : 0;
        $('[data-calc-roi]').textContent = ratio >= 1.5
            ? 'Esos minutos equivalen a ' + ratio.toFixed(1).replace('.0', '') + ' veces el costo del plan.'
            : 'Además te ahorras las horas de captura de cada quincena.';
    }
    [cEmp, cSal, cMin].forEach(function (r) { r.addEventListener('input', calc); });
    calc();

    // Selector de plan
    var pEmp = $('#pEmp');
    function pickPlan() {
        fill(pEmp);
        var emp = +pEmp.value, p = plan(emp);
        $('[data-out="pEmp"]').textContent = emp === 300 ? '300 o más' : emp;
        $$('[data-plan]').forEach(function (el) {
            el.classList.toggle('match', el.dataset.plan === p.key);
            el.classList.toggle('dim', !!p.key && el.dataset.plan !== p.key);
        });
    }
    pEmp.addEventListener('input', pickPlan);
    pickPlan();

    $$('[data-plan-cta]').forEach(function (a) {
        a.addEventListener('click', function () { $('#planSelect').value = a.dataset.planCta; });
    });

    /* ---------- Cuenta regresiva: jornada de 46 horas ---------- */
    var target = new Date('2027-01-01T00:00:00-06:00').getTime();
    var cd = $('[data-countdown]');
    function countdown() {
        var diff = target - Date.now();
        if (diff <= 0) {
            cd.classList.add('done');
            $('[data-countdown-label]').innerHTML = '<i class="ti ti-circle-check"></i> Vigente desde el 1 de enero de 2027: jornada ordinaria máxima de 46 horas a la semana.';
            $('[data-countdown-text]').innerHTML = 'Desde el 1 de enero de 2027 la jornada máxima es de <b>46 horas semanales</b>. Attendio te avisa cuando alguien la rebasa.';
            return false;
        }
        var s = Math.floor(diff / 1000);
        $('[data-cd="d"]').textContent = pad(Math.floor(s / 86400));
        $('[data-cd="h"]').textContent = pad(Math.floor(s % 86400 / 3600));
        $('[data-cd="m"]').textContent = pad(Math.floor(s % 3600 / 60));
        $('[data-cd="s"]').textContent = pad(s % 60);
        return true;
    }
    if (countdown()) { var cdTimer = setInterval(function () { if (!countdown()) clearInterval(cdTimer); }, 1000); }

    /* ---------- Botón flotante ---------- */
    var fcta = $('#floatCta'), hero = $('#inicio'), contact = $('#contacto');
    function floatCta() {
        var past = window.scrollY > hero.offsetHeight - 100;
        var r = contact.getBoundingClientRect(), atContact = r.top < window.innerHeight && r.bottom > 0;
        fcta.classList.toggle('show', past && !atContact);
    }
    window.addEventListener('scroll', floatCta, { passive: true });
    floatCta();

    /* ---------- Formulario de contacto ---------- */
    var form = $('#contactForm'), msg = $('#formMsg');
    form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        msg.className = 'form-msg'; msg.textContent = '';
        var ok = true;
        $$('[required]', form).forEach(function (f) {
            var bad = f.type === 'checkbox' ? !f.checked : !f.value.trim();
            if (f.name === 'telefono' && f.value.replace(/\D/g, '').length < 10) bad = true;
            f.classList.toggle('invalid', bad);
            if (bad) ok = false;
        });
        var mail = form.correo.value.trim();
        if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { form.correo.classList.add('invalid'); ok = false; }
        if (!ok) { msg.classList.add('err'); msg.textContent = 'Revisa los campos marcados en rojo.'; return; }

        var btn = form.querySelector('button[type=submit]');
        btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader-2"></i> Enviando…';
        fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
            .then(function (d) {
                if (d.ok) {
                    form.reset();
                    msg.classList.add('ok');
                    msg.textContent = '¡Gracias! Te contactamos en menos de un día hábil.';
                } else {
                    msg.classList.add('err');
                    msg.textContent = d.error || 'No pudimos enviar tu solicitud. Escríbenos a hola@attendio.mx.';
                }
            })
            .catch(function () {
                msg.classList.add('err');
                msg.textContent = 'No pudimos enviar tu solicitud. Escríbenos a hola@attendio.mx.';
            })
            .then(function () { btn.disabled = false; btn.innerHTML = '<i class="ti ti-send"></i> Solicitar demo'; });
    });
    $$('input, select, textarea', form).forEach(function (f) {
        f.addEventListener('input', function () { f.classList.remove('invalid'); });
    });

    var y = $('[data-year]');
    if (y) y.textContent = new Date().getFullYear();
})();

/* WhatsApp: se activa solo si <body data-whatsapp="5512345678"> tiene número */
(function () {
    var num = (document.body.dataset.whatsapp || '').replace(/\D/g, '');
    if (num.length < 10) return;
    if (num.length === 10) num = '52' + num;
    var url = 'https://wa.me/' + num + '?text=' + encodeURIComponent('Hola, me interesa Attendio para controlar la asistencia de mi negocio.');
    document.querySelectorAll('#floatWa, [data-wa-link]').forEach(function (a) { a.href = url; a.hidden = false; });
})();
