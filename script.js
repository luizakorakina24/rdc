   const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('.nav-list a');
    function showPage(pageId) {
        pages.forEach(p => p.classList.remove('active-page'));
        const active = document.getElementById(`page-${pageId}`);
        if(active) active.classList.add('active-page');
        navLinks.forEach(link => { if(link.getAttribute('data-page') === pageId) link.classList.add('active'); else link.classList.remove('active'); });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        closeMenu();
    }
    navLinks.forEach(link => link.addEventListener('click', (e) => { e.preventDefault(); const pid = link.getAttribute('data-page'); if(pid) showPage(pid); }));
    document.querySelectorAll('.ticker-link, .btn[data-page]').forEach(el => el.addEventListener('click', (e) => { e.preventDefault(); const pid = el.getAttribute('data-page'); if(pid) showPage(pid); }));
    const burger = document.getElementById('burgerBtn'), menu = document.getElementById('navMenu'), overlay = document.getElementById('menuOverlay');
    function openMenu() { menu.classList.add('active'); overlay.classList.add('active'); document.body.style.overflow = 'hidden'; }
    function closeMenu() { menu.classList.remove('active'); overlay.classList.remove('active'); document.body.style.overflow = ''; }
    if(burger) burger.addEventListener('click', openMenu);
    if(overlay) overlay.addEventListener('click', closeMenu);
    const captchaBtn = document.getElementById('captchaBtn'), captchaVerified = document.getElementById('captchaVerified');
    if(captchaBtn) captchaBtn.addEventListener('click', () => { captchaBtn.textContent = 'Подтверждено'; captchaBtn.classList.add('active'); captchaVerified.value = '1'; });
    const form = document.getElementById('techSupportForm');
    if(form) form.addEventListener('submit', (e) => { e.preventDefault(); if(captchaVerified.value !== '1') { alert('Пожалуйста, подтвердите, что вы не робот.'); return; } if(!document.getElementById('consentData').checked) { alert('Необходимо дать согласие на обработку персональных данных.'); return; } const fio = document.getElementById('supportFio').value.trim(), phone = document.getElementById('supportPhone').value.trim(), email = document.getElementById('supportEmail').value.trim(); if(!fio || !phone || !email) { alert('Заполните ФИО, Телефон, Email.'); return; } alert('Заявка успешно отправлена! Специалист свяжется с вами.'); form.reset(); captchaBtn.textContent = 'Нажмите, чтобы продолжить'; captchaBtn.classList.remove('active'); captchaVerified.value = '0'; });
    document.querySelectorAll('.fade-up').forEach(el => new IntersectionObserver(e => e[0].isIntersecting && e[0].target.classList.add('visible'), { threshold: 0.1 }).observe(el));
    function startCountdown() { const target = new Date(2026, 5, 30, 23, 59, 59); setInterval(() => { const diff = target - new Date(); if(diff <= 0) document.getElementById('countdown').innerText = 'Акция завершена'; else { const h = Math.floor(diff / 3600000); const m = Math.floor((diff % 3600000) / 60000); const s = Math.floor((diff % 60000) / 1000); document.getElementById('countdown').innerText = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`; } }, 1000); } if(document.getElementById('countdown')) startCountdown();
 
// ========== SQLite БАЗА ДАННЫХ ДЛЯ ЗАЯВОК ТЕХПОДДЕРЖКИ ==========
let db = null;
let dbReady = false;

async function initDatabase() {
    const statusDiv = document.getElementById('dbStatus');
    if (!statusDiv) return;
    
    statusDiv.innerHTML = '⏳ Загрузка SQLite...';
    
    try {
        const SQL = window.SQL;
        const config = { locateFile: filename => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${filename}` };
        const SQLlib = await SQL.initSqlJs(config);
        db = new SQLlib.Database();
        
        // СОЗДАНИЕ ТАБЛИЦЫ ЗАЯВОК
        db.run(`CREATE TABLE IF NOT EXISTS requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fio TEXT,
            phone TEXT,
            email TEXT,
            equipment TEXT,
            message TEXT,
            created_at TEXT
        )`);
        
        dbReady = true;
        
        // ПОДСЧЁТ КОЛИЧЕСТВА ЗАЯВОК
        let count = 0;
        try {
            const result = db.exec("SELECT COUNT(*) FROM requests");
            if (result && result[0]) count = result[0].values[0][0];
        } catch(e) { count = 0; }
        
        statusDiv.innerHTML = `✅ SQLite готова | Заявок: ${count}`;
        console.log('=== БАЗА ДАННЫХ SQLite ГОТОВА ===');
        console.log('Таблица requests:', db.exec("SELECT * FROM requests"));
        
    } catch (error) {
        console.error('Ошибка загрузки БД:', error);
        statusDiv.innerHTML = '❌ Ошибка загрузки БД';
    }
}

// ФУНКЦИЯ СОХРАНЕНИЯ ЗАЯВКИ В БД
function saveRequestToDB(fio, phone, email, equipment, message) {
    if (!dbReady || !db) {
        console.log('⚠️ БД не готова, сохраняем в localStorage');
        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        requests.push({
            id: Date.now(),
            fio: fio,
            phone: phone,
            email: email,
            equipment: equipment,
            message: message,
            created_at: new Date().toISOString()
        });
        localStorage.setItem('requests', JSON.stringify(requests));
        return false;
    }
    
    try {
        db.run(`INSERT INTO requests (fio, phone, email, equipment, message, created_at) 
                VALUES (?, ?, ?, ?, ?, ?)`, 
                [fio, phone, email, equipment, message, new Date().toISOString()]);
        
        // ОБНОВЛЯЕМ СЧЁТЧИК
        const result = db.exec("SELECT COUNT(*) FROM requests");
        const count = result[0].values[0][0];
        const statusDiv = document.getElementById('dbStatus');
        if (statusDiv) statusDiv.innerHTML = `✅ SQLite готова | Заявок: ${count}`;
        
        console.log('📝 Новая заявка в БД:', {fio, phone, email, equipment, message});
        return true;
    } catch (error) {
        console.error('❌ Ошибка записи в БД:', error);
        return false;
    }
}

// ФУНКЦИЯ ПРОСМОТРА ВСЕХ ЗАЯВОК (ВЫЗВАТЬ В КОНСОЛИ: showRequests())
window.showRequests = function() {
    if (dbReady && db) {
        const result = db.exec("SELECT * FROM requests");
        console.log('=== ВСЕ ЗАЯВКИ ИЗ БД SQLite ===');
        console.table(result[0]?.values || []);
        console.log(`📊 Всего заявок в БД: ${result[0]?.values?.length || 0}`);
        alert(`Всего заявок в БД: ${result[0]?.values?.length || 0}\nСмотрите консоль (F12)`);
    } else {
        const requests = JSON.parse(localStorage.getItem('requests') || '[]');
        console.log('=== ВСЕ ЗАЯВКИ ИЗ localStorage ===');
        console.table(requests);
        alert(`Всего заявок в localStorage: ${requests.length}\nСмотрите консоль (F12)`);
    }
};

// ПЕРЕОПРЕДЕЛЯЕМ ОТПРАВКУ ФОРМЫ (СОХРАНЕНИЕ В БД)
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('techSupportForm');
    if (form) {
        // Убираем старый обработчик, вешаем новый
        const newForm = form.cloneNode(true);
        form.parentNode.replaceChild(newForm, form);
        
        newForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // Проверка капчи
            const captchaVerified = document.getElementById('captchaVerified');
            if (!captchaVerified || captchaVerified.value !== '1') {
                alert("🔒 Пожалуйста, подтвердите, что вы не робот.");
                return;
            }
            
            // Проверка согласия
            const consentData = document.getElementById('consentData');
            if (!consentData || !consentData.checked) {
                alert("📋 Необходимо дать согласие на обработку персональных данных.");
                return;
            }
            
            // Сбор данных из формы
            const fio = document.getElementById('supportFio')?.value.trim() || '';
            const phone = document.getElementById('supportPhone')?.value.trim() || '';
            const email = document.getElementById('supportEmail')?.value.trim() || '';
            const equipment = document.getElementById('supportEquipment')?.value || '';
            const message = document.getElementById('supportMessage')?.value || '';
            
            // Валидация обязательных полей
            if (!fio || !phone || !email) {
                alert("📝 Заполните обязательные поля: ФИО, Телефон, Email.");
                return;
            }
            
            // СОХРАНЯЕМ В БД
            const saved = saveRequestToDB(fio, phone, email, equipment, message);
            
            if (saved) {
                alert(`✅ Заявка сохранена в базу данных SQLite!\n\nФИО: ${fio}\nТелефон: ${phone}\nEmail: ${email}\n\nСпециалист свяжется с вами.`);
            } else if (localStorage.getItem('requests')) {
                alert(`💾 Заявка сохранена в localStorage (резервное хранилище)!\n\nФИО: ${fio}\nТелефон: ${phone}\nEmail: ${email}`);
            } else {
                alert(`📝 Заявка принята! Специалист свяжется с вами.\n\nФИО: ${fio}\nТелефон: ${phone}\nEmail: ${email}`);
            }
            
            // Очистка формы
            newForm.reset();
            
            // Сброс капчи
            const captchaBtn = document.getElementById('captchaBtn');
            const captchaVerifiedInput = document.getElementById('captchaVerified');
            if (captchaBtn) {
                captchaBtn.textContent = 'Нажмите, чтобы продолжить';
                captchaBtn.classList.remove('active');
            }
            if (captchaVerifiedInput) captchaVerifiedInput.value = '0';
        });
    }
});

// ЗАПУСК БД
initDatabase();

console.log('📦 Сайт ООО "РДЦ" | Для просмотра заявок введите в консоли: showRequests()');