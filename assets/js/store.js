'use strict';

(() => {
    const BOOTSTRAP = window.STORE_BOOTSTRAP || {};
    const STORE_CONFIG = BOOTSTRAP.storeConfig || {};
    const PRODUCTS = Array.isArray(BOOTSTRAP.products) ? BOOTSTRAP.products : [];

    let cart = {};
    let activeCategory = 'all';
    let searchQuery = '';
    let currentPage = 1;
    let toastTimer = null;
    let isCheckoutSubmitting = false;

    function getPageSize() {
        return window.innerWidth < 768 ? 4 : 8;
    }

    function makeOfflinePlaceholder(label, bg = 'F43F7A') {
        const safeBg = /^[0-9a-fA-F]{3,6}$/.test(bg) ? bg : 'F43F7A';
        const txt = String(label || 'Gabin').slice(0, 18).replace(/[<>&"]/g, '');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#${safeBg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="bold" font-size="24">${txt}</text></svg>`;
        return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }

    function attachImageFallbacks(root = document) {
        root.querySelectorAll('img.js-fallback-img').forEach(img => {
            if (img.dataset.bound) return;
            img.dataset.bound = '1';
            const applyFallback = () => {
                if (img.dataset.fallbackApplied) return;
                img.dataset.fallbackApplied = '1';
                img.src = makeOfflinePlaceholder(img.dataset.label || img.alt, img.dataset.bg || 'F43F7A');
            };
            img.addEventListener('error', applyFallback, { once: true });
            if (img.complete && img.naturalWidth === 0) {
                applyFallback();
            }
        });
    }

    function sanitizeText(str) {
        return typeof str === 'string' ? str.replace(/[<>]/g, '').trim() : '';
    }

    function formatRupiah(n) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
    }

    function generateOrderCode() {
        const now = new Date();
        const yy = String(now.getFullYear()).slice(-2);
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        let rand = '';
        if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
            const arr = new Uint8Array(2);
            window.crypto.getRandomValues(arr);
            rand = Array.from(arr, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
        } else {
            rand = Math.random().toString(36).substring(2, 6).toUpperCase();
        }
        return `RGB-${yy}${mm}${dd}-${rand}`;
    }

    function renderProductGrid() {
        const grid = document.getElementById('product-grid');
        const allBtn = document.getElementById('filter-all-btn');
        if (allBtn) {
            allBtn.textContent = `Semua Rasa (${PRODUCTS.length})`;
        }
        if (!grid) return;

        const existingCards = Array.from(grid.querySelectorAll('.product-card'));
        const isPreRenderedMatch = existingCards.length === PRODUCTS.length &&
            existingCards.every((el, idx) => el.dataset.productId === PRODUCTS[idx].id);
        if (isPreRenderedMatch) {
            attachImageFallbacks(grid);
            return;
        }

        grid.textContent = '';
        PRODUCTS.forEach(p => {
            const card = document.createElement('article');
            card.className = 'product-card';
            card.dataset.productId = p.id;

            const top = document.createElement('div');
            const imgWrap = document.createElement('div');
            imgWrap.className = 'prod-img-wrap';

            const img = document.createElement('img');
            img.alt = p.name;
            img.width = 400;
            img.height = 400;
            img.decoding = 'async';
            img.className = 'js-fallback-img';
            img.dataset.label = p.name;
            img.dataset.bg = p.fallbackBg || 'F43F7A';
            img.dataset.bound = '1';
            img.addEventListener('error', () => {
                if (img.dataset.fallbackApplied) return;
                img.dataset.fallbackApplied = '1';
                img.src = makeOfflinePlaceholder(p.name, p.fallbackBg || 'F43F7A');
            }, { once: true });
            img.src = p.image || 'assets/logo.png';
            imgWrap.appendChild(img);

            if (p.badge && String(p.badge).trim() !== '') {
                const badge = document.createElement('span');
                badge.className = `prod-badge ${p.badgeColor || 'badge-pink'}`;
                badge.textContent = p.badge;
                imgWrap.appendChild(badge);
            }

            const title = document.createElement('h3');
            title.className = 'prod-name';
            title.textContent = p.name;

            top.append(imgWrap, title);

            if (p.desc && String(p.desc).trim() !== '') {
                const desc = document.createElement('p');
                desc.className = 'prod-desc';
                desc.textContent = p.desc;
                top.appendChild(desc);
            }

            const foot = document.createElement('div');
            foot.className = 'prod-foot';

            const priceBox = document.createElement('div');
            const pLabel = document.createElement('span');
            pLabel.className = 'price-label';
            pLabel.textContent = 'Harga / pcs';
            const pVal = document.createElement('span');
            pVal.className = 'price-val';
            pVal.textContent = formatRupiah(p.price || 0);
            priceBox.append(pLabel, pVal);

            const slot = document.createElement('div');
            slot.className = 'prod-action-slot';
            slot.dataset.slotId = p.id;

            foot.append(priceBox, slot);
            card.append(top, foot);
            grid.appendChild(card);
        });

        attachImageFallbacks(grid);
    }

    function loadCart() {
        try {
            const raw = JSON.parse(localStorage.getItem('rens_gabin_cart_v1') || '{}');
            const ids = new Set(PRODUCTS.map(p => p.id));
            const valid = {};
            for (const [id, qty] of Object.entries(raw)) {
                const n = parseInt(qty, 10);
                if (ids.has(id) && n > 0 && n <= (STORE_CONFIG.maxQtyPerItem || 50)) valid[id] = n;
            }
            return valid;
        } catch {
            return {};
        }
    }

    function saveCart() {
        try { localStorage.setItem('rens_gabin_cart_v1', JSON.stringify(cart)); } catch {}
    }

    function applyProductFilters() {
        const q = searchQuery.toLowerCase();
        const cards = Array.from(document.querySelectorAll('#product-grid .product-card'));
        const matchedCards = cards.filter(card => {
            const p = PRODUCTS.find(x => x.id === card.dataset.productId);
            if (!p) return false;
            const matchCat = activeCategory === 'all' || (p.category || []).includes(activeCategory);
            const matchQ = !q || p.name.toLowerCase().includes(q) || (p.desc || '').toLowerCase().includes(q);
            return matchCat && matchQ;
        });

        const pageSize = getPageSize();
        const totalPages = Math.max(1, Math.ceil(matchedCards.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;
        const startIdx = (currentPage - 1) * pageSize;
        const endIdx = startIdx + pageSize;
        const visibleSet = new Set(matchedCards.slice(startIdx, endIdx));

        cards.forEach(card => card.classList.toggle('hidden', !visibleSet.has(card)));
        document.getElementById('empty-state').classList.toggle('hidden', matchedCards.length > 0);
        renderMenuPagination(totalPages, matchedCards.length);
    }

    function renderMenuPagination(totalPages, totalItems) {
        const bar = document.getElementById('menu-pagination');
        bar.textContent = '';
        if (totalPages <= 1 || totalItems === 0) {
            bar.classList.add('hidden');
            return;
        }
        bar.classList.remove('hidden');

        const prev = document.createElement('button');
        prev.type = 'button'; prev.className = 'page-btn'; prev.textContent = '‹';
        prev.setAttribute('aria-label', 'Halaman sebelumnya');
        prev.disabled = currentPage === 1;
        prev.addEventListener('click', () => { currentPage--; applyProductFilters(); document.getElementById('menu').scrollIntoView({ behavior: 'smooth' }); });
        bar.appendChild(prev);

        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.type = 'button'; btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
            btn.textContent = String(i);
            btn.setAttribute('aria-label', `Halaman ${i}`);
            btn.addEventListener('click', () => { currentPage = i; applyProductFilters(); document.getElementById('menu').scrollIntoView({ behavior: 'smooth' }); });
            bar.appendChild(btn);
        }

        const next = document.createElement('button');
        next.type = 'button'; next.className = 'page-btn'; next.textContent = '›';
        next.setAttribute('aria-label', 'Halaman berikutnya');
        next.disabled = currentPage === totalPages;
        next.addEventListener('click', () => { currentPage++; applyProductFilters(); document.getElementById('menu').scrollIntoView({ behavior: 'smooth' }); });
        bar.appendChild(next);
    }

    function initWilayahSelects() {
        const data = window.WILAYAH_ID || {};
        const sProv = document.getElementById('addr-provinsi');
        const sKota = document.getElementById('addr-kota');
        const sKec = document.getElementById('addr-kecamatan');
        const sKel = document.getElementById('addr-kelurahan');

        function fillSelect(sel, list, placeholder) {
            sel.textContent = '';
            const opt0 = document.createElement('option');
            opt0.value = ''; opt0.textContent = placeholder;
            sel.appendChild(opt0);
            list.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item; opt.textContent = item;
                sel.appendChild(opt);
            });
            sel.disabled = list.length === 0;
        }

        fillSelect(sProv, Object.keys(data), '-- Pilih Provinsi --');
        sProv.disabled = false;

        sProv.addEventListener('change', () => {
            const cities = sProv.value ? Object.keys(data[sProv.value] || {}) : [];
            fillSelect(sKota, cities, '-- Pilih Kota / Kabupaten --');
            fillSelect(sKec, [], '-- Pilih Kecamatan --');
            fillSelect(sKel, [], '-- Pilih Kelurahan / Desa --');
        });

        sKota.addEventListener('change', () => {
            const districts = (sProv.value && sKota.value) ? Object.keys(data[sProv.value][sKota.value] || {}) : [];
            fillSelect(sKec, districts, '-- Pilih Kecamatan --');
            fillSelect(sKel, [], '-- Pilih Kelurahan / Desa --');
        });

        sKec.addEventListener('change', () => {
            const villages = (sProv.value && sKota.value && sKec.value) ? (data[sProv.value][sKota.value][sKec.value] || []) : [];
            fillSelect(sKel, villages, '-- Pilih Kelurahan / Desa --');
        });
    }

    function syncProductButtons() {
        document.querySelectorAll('.prod-action-slot').forEach(slot => {
            const id = slot.dataset.slotId;
            const p = PRODUCTS.find(x => x.id === id);
            const pName = p ? p.name : 'produk';
            const qty = cart[id] || 0;
            slot.textContent = '';
            if (qty === 0) {
                const btn = document.createElement('button');
                btn.type = 'button'; btn.className = 'btn-add'; btn.dataset.action = 'cart-inc'; btn.dataset.id = id;
                btn.textContent = '+ Tambah';
                btn.setAttribute('aria-label', `Tambah ${pName} ke keranjang`);
                slot.appendChild(btn);
            } else {
                const wrap = document.createElement('div'); wrap.className = 'qty-stepper';
                const bMin = document.createElement('button');
                bMin.type = 'button'; bMin.className = 'qty-btn qty-minus'; bMin.dataset.action = 'cart-dec'; bMin.dataset.id = id; bMin.textContent = '−';
                bMin.setAttribute('aria-label', `Kurangi jumlah ${pName}`);
                const sp = document.createElement('span'); sp.className = 'qty-num'; sp.textContent = String(qty);
                const bPlus = document.createElement('button');
                bPlus.type = 'button'; bPlus.className = 'qty-btn qty-plus'; bPlus.dataset.action = 'cart-inc'; bPlus.dataset.id = id; bPlus.textContent = '+';
                bPlus.setAttribute('aria-label', `Tambah jumlah ${pName}`);
                wrap.append(bMin, sp, bPlus);
                slot.appendChild(wrap);
            }
        });
    }

    function calculateTotals() {
        let totalItems = 0, totalPrice = 0;
        for (const [id, qty] of Object.entries(cart)) {
            const p = PRODUCTS.find(x => x.id === id);
            if (p) { totalItems += qty; totalPrice += p.price * qty; }
        }
        return { totalItems, totalPrice };
    }

    function renderCartUI() {
        const { totalItems, totalPrice } = calculateTotals();
        document.getElementById('nav-cart-count').textContent = totalItems;
        document.getElementById('mobile-cart-count').textContent = totalItems;
        document.getElementById('mobile-cart-total').textContent = formatRupiah(totalPrice);
        document.getElementById('cart-subtotal').textContent = formatRupiah(totalPrice);
        document.getElementById('mobile-cart-bar').classList.toggle('hidden', totalItems === 0);

        const list = document.getElementById('cart-items-list');
        const form = document.getElementById('checkout-form');
        const footer = document.getElementById('cart-footer');
        list.textContent = '';

        if (totalItems === 0) {
            const empty = document.createElement('div');
            empty.style.cssText = 'text-align:center;padding:40px 16px;';
            const t1 = document.createElement('p');
            t1.className = 'font-display';
            t1.style.cssText = 'font-size:17px;font-weight:700;';
            t1.textContent = 'Keranjang masih kosong';
            const t2 = document.createElement('p');
            t2.style.cssText = 'font-size:12.5px;color:var(--text-muted);margin:6px 0 16px;';
            t2.textContent = 'Yuk pilih varian gabin favoritmu dulu!';
            const btn = document.createElement('button');
            btn.type = 'button'; btn.className = 'btn-primary'; btn.style.padding = '10px 20px'; btn.style.fontSize = '13px';
            btn.dataset.action = 'go-menu'; btn.textContent = 'Lihat Menu';
            empty.append(t1, t2, btn);
            list.appendChild(empty);
            form.classList.add('hidden'); footer.classList.add('hidden');
            return;
        }

        form.classList.remove('hidden'); footer.classList.remove('hidden');
        for (const [id, qty] of Object.entries(cart)) {
            const p = PRODUCTS.find(x => x.id === id);
            if (!p) continue;
            const row = document.createElement('div'); row.className = 'cart-row';
            const img = document.createElement('img');
            img.src = p.image; img.alt = p.name; img.className = 'js-fallback-img';
            img.dataset.label = p.name; img.dataset.bg = p.fallbackBg || 'F43F7A';
            const info = document.createElement('div'); info.style.cssText = 'flex:1;min-width:0;';
            const title = document.createElement('div'); title.className = 'font-display'; title.style.cssText = 'font-weight:700;font-size:14px;'; title.textContent = p.name;
            const price = document.createElement('div'); price.style.cssText = 'font-size:12px;font-weight:700;color:var(--brand-600);'; price.textContent = formatRupiah(p.price * qty);
            info.append(title, price);

            const ctrls = document.createElement('div'); ctrls.style.cssText = 'display:flex;align-items:center;gap:6px;';
            const bMin = document.createElement('button'); bMin.type = 'button'; bMin.className = 'qty-btn qty-minus'; bMin.style.border = '1px solid var(--brand-200)'; bMin.dataset.action = 'cart-dec'; bMin.dataset.id = id; bMin.textContent = '−'; bMin.setAttribute('aria-label', `Kurangi ${p.name}`);
            const sp = document.createElement('span'); sp.className = 'qty-num'; sp.textContent = String(qty);
            const bPlus = document.createElement('button'); bPlus.type = 'button'; bPlus.className = 'qty-btn qty-plus'; bPlus.dataset.action = 'cart-inc'; bPlus.dataset.id = id; bPlus.textContent = '+'; bPlus.setAttribute('aria-label', `Tambah ${p.name}`);
            const bDel = document.createElement('button'); bDel.type = 'button'; bDel.style.cssText = 'color:#DC2626;font-size:13px;padding:4px 6px;font-weight:700;'; bDel.dataset.action = 'cart-del'; bDel.dataset.id = id; bDel.textContent = '×'; bDel.setAttribute('aria-label', `Hapus ${p.name}`);
            ctrls.append(bMin, sp, bPlus, bDel);

            row.append(img, info, ctrls);
            list.appendChild(row);
        }
        attachImageFallbacks(list);
    }

    function updateCart(id, delta) {
        const p = PRODUCTS.find(x => x.id === id); if (!p) return;
        const cur = cart[id] || 0; const next = cur + delta;
        const maxQty = STORE_CONFIG.maxQtyPerItem || 50;
        if (next <= 0) delete cart[id];
        else if (next > maxQty) { showToast(`Maksimal ${maxQty} pcs per varian`); return; }
        else { cart[id] = next; if (delta > 0 && cur === 0) showToast(`${p.name} masuk keranjang!`); }
        saveCart(); syncProductButtons(); renderCartUI();
    }

    function toggleAddressField() {
        const isPickup = document.getElementById('delivery-method').value.includes('Ambil Sendiri');
        document.getElementById('address-wrapper').classList.toggle('hidden', isPickup);
        ['addr-provinsi', 'addr-kota', 'addr-kecamatan', 'addr-kelurahan', 'cust-address'].forEach(id => {
            document.getElementById(id).required = !isPickup;
        });
        document.getElementById('cart-total-label').textContent = isPickup ? 'Total Harga' : 'Total Harga (Belum Ongkir)';
    }

    function handleCheckout(e) {
        e.preventDefault();
        if (isCheckoutSubmitting) return;
        const { totalItems, totalPrice } = calculateTotals();
        if (totalItems === 0) return;

        const name = sanitizeText(document.getElementById('cust-name').value);
        const method = sanitizeText(document.getElementById('delivery-method').value);
        const notes = sanitizeText(document.getElementById('cust-notes').value);
        const isPickup = method.includes('Ambil Sendiri');
        if (!name) { showToast('Mohon isi Nama Lengkap terlebih dahulu.', 'error'); return; }

        let fullAddress = '';
        if (!isPickup) {
            const prov = document.getElementById('addr-provinsi').value;
            const kota = document.getElementById('addr-kota').value;
            const kec = document.getElementById('addr-kecamatan').value;
            const kel = document.getElementById('addr-kelurahan').value;
            const detail = sanitizeText(document.getElementById('cust-address').value);
            if (!prov || !kota || !kec || !kel || !detail) {
                showToast('Mohon lengkapi Provinsi, Kota, Kecamatan, Kelurahan, dan Detail Alamat.', 'error');
                return;
            }
            fullAddress = `${detail}, Kel. ${kel}, Kec. ${kec}, ${kota}, ${prov}`;
        }

        isCheckoutSubmitting = true;
        const submitBtn = document.getElementById('btn-wa-submit');
        const submitLabel = document.getElementById('btn-wa-label');
        submitBtn.disabled = true;
        submitLabel.textContent = 'Membuka WhatsApp...';

        const orderCode = generateOrderCode();
        let lines = '', idx = 1;
        for (const [id, qty] of Object.entries(cart)) {
            const p = PRODUCTS.find(x => x.id === id);
            if (p) lines += `${idx++}. ${p.name} (${qty} pcs) = ${formatRupiah(p.price * qty)}\n`;
        }

        const tpl = STORE_CONFIG.waTemplate || "Halo *{storeName}*! 🩷\n{orderCodeLine}Saya ingin memesan Gabin Bar dengan rincian berikut:\n\n*PESANAN:*\n{items}\n*Total Item:* {totalItems} pcs\n*Estimasi Total:* {totalPrice}{ongkirNote}\n\n*DATA PEMESAN:*\n• Nama: {name}\n• Metode: {method}\n{addressLine}{notesLine}\nMohon info ketersediaan stok & total pembayarannya ya kak. Terima kasih! 🙏";
        const msg = tpl
            .replaceAll('{storeName}', STORE_CONFIG.storeName || "Ren's Gabin Bar")
            .replaceAll('{orderCodeLine}', `Kode Pesanan: *${orderCode}*\n`)
            .replaceAll('{items}', lines)
            .replaceAll('{totalItems}', String(totalItems))
            .replaceAll('{totalPrice}', formatRupiah(totalPrice))
            .replaceAll('{ongkirNote}', isPickup ? '' : ' _(belum termasuk ongkir)_')
            .replaceAll('{name}', name)
            .replaceAll('{method}', method)
            .replaceAll('{addressLine}', !isPickup ? `• Alamat: ${fullAddress}\n` : '')
            .replaceAll('{notesLine}', notes ? `• Catatan: ${notes}\n` : '');

        const waUrl = `https://api.whatsapp.com/send?phone=${encodeURIComponent(STORE_CONFIG.waNumber || '')}&text=${encodeURIComponent(msg)}`;

        cart = {};
        saveCart();
        syncProductButtons();
        renderCartUI();
        toggleCart(false);
        showToast(`Pesanan ${orderCode} siap dikirim! Membuka WhatsApp...`, 'success');

        const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
            window.location.href = waUrl;
        }

        submitBtn.disabled = false;
        submitLabel.textContent = 'Pesan Sekarang via WhatsApp';
        isCheckoutSubmitting = false;
    }

    function toggleMobileMenu(force) {
        const nav = document.getElementById('mobile-nav');
        const btn = document.getElementById('mobile-menu-btn');
        const open = typeof force === 'boolean' ? force : nav.classList.contains('hidden');
        nav.classList.toggle('hidden', !open);
        btn.setAttribute('aria-expanded', String(open));
    }

    function toggleCart(open) {
        if (open) toggleMobileMenu(false);
        document.getElementById('cart-overlay').classList.toggle('hidden', !open);
        document.body.style.overflow = open ? 'hidden' : '';
        if (open) {
            document.getElementById('close-cart-btn')?.focus();
        }
    }

    function showToast(msg, type = '') {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.className = `toast show ${type}`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    document.addEventListener('click', e => {
        const target = e.target.closest('[data-action]');
        if (!target) return;
        const act = target.dataset.action;
        const id = target.dataset.id;
        if (act === 'open-cart') toggleCart(true);
        else if (act === 'close-cart') toggleCart(false);
        else if (act === 'toggle-menu') toggleMobileMenu();
        else if (act === 'close-menu') toggleMobileMenu(false);
        else if (act === 'go-menu') { toggleCart(false); document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }); }
        else if (act === 'cart-inc') updateCart(id, 1);
        else if (act === 'cart-dec') updateCart(id, -1);
        else if (act === 'cart-del') { delete cart[id]; saveCart(); syncProductButtons(); renderCartUI(); }
    });

    document.addEventListener('DOMContentLoaded', () => {
        renderProductGrid();
        attachImageFallbacks();
        initWilayahSelects();
        cart = loadCart();
        syncProductButtons();
        renderCartUI();
        toggleAddressField();
        applyProductFilters();

        let lastPageSize = getPageSize();
        window.addEventListener('resize', () => {
            const nextSize = getPageSize();
            if (nextSize !== lastPageSize) {
                lastPageSize = nextSize;
                currentPage = 1;
                applyProductFilters();
            }
        });

        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeCategory = btn.dataset.filter;
                currentPage = 1;
                applyProductFilters();
            });
        });

        document.getElementById('search-input').addEventListener('input', e => {
            searchQuery = sanitizeText(e.target.value);
            currentPage = 1;
            applyProductFilters();
        });

        document.getElementById('delivery-method').addEventListener('change', toggleAddressField);
        document.getElementById('checkout-form').addEventListener('submit', handleCheckout);
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') { toggleCart(false); toggleMobileMenu(false); }
        });
    });
})();
