/**
 * app.js — Logique dynamique du portfolio (index.html)
 * Charge les données depuis Firebase Firestore (si configuré), localStorage (aperçu local),
 * ou ./data.json en fallback.
 */

let currentLang = "fr";
let profileData = null;
let typewriterPhrases = [];
let phraseIdx = 0;
let charIdx = 0;
let isDeleting = false;
let typewriterTimer = null;

// 1. Scroll Progress Bar
window.addEventListener("scroll", () => {
    const winScroll = document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const bar = document.getElementById("scrollProgress");
    if (bar && height > 0) {
        bar.style.width = ((winScroll / height) * 100) + "%";
    }
});

// 2. Interactive Particle Network Canvas
function initParticles() {
    const canvas = document.getElementById("bgCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let particles = [];
    const mouse = { x: null, y: null };

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    const count = Math.min(55, Math.floor(window.innerWidth / 25));
    for (let i = 0; i < count; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.45,
            vy: (Math.random() - 0.5) * 0.45,
            r: Math.random() * 1.8 + 0.8
        });
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
            if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
            ctx.fill();

            for (let j = i + 1; j < particles.length; j++) {
                const p2 = particles[j];
                const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
                if (dist < 130) {
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.strokeStyle = `rgba(56, 189, 248, ${0.12 * (1 - dist / 130)})`;
                    ctx.lineWidth = 0.7;
                    ctx.stroke();
                }
            }

            if (mouse.x !== null) {
                const mDist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
                if (mDist < 140) {
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.strokeStyle = `rgba(16, 185, 129, ${0.18 * (1 - mDist / 140)})`;
                    ctx.lineWidth = 0.8;
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(animate);
    }
    animate();
}

// 3. Scroll Reveal & 3D Tilt
function initAnimations() {
    const revealEls = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
            }
        });
    }, { threshold: 0.1 });
    revealEls.forEach((el) => observer.observe(el));

    const tiltCard = document.getElementById("tiltCard");
    if (tiltCard) {
        tiltCard.addEventListener("mousemove", (e) => {
            const rect = tiltCard.getBoundingClientRect();
            const rotateX = ((e.clientY - rect.top) / rect.height - 0.5) * -8;
            const rotateY = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
            tiltCard.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });
        tiltCard.addEventListener("mouseleave", () => {
            tiltCard.style.transform = "";
        });
    }
}

// 4. Typewriter Effect
function runTypewriter() {
    const target = document.getElementById("typewriterText");
    if (!target || !typewriterPhrases.length) return;

    const current = typewriterPhrases[phraseIdx % typewriterPhrases.length];
    if (isDeleting) {
        charIdx = Math.max(0, charIdx - 1);
    } else {
        charIdx = Math.min(current.length, charIdx + 1);
    }
    target.textContent = current.slice(0, charIdx);

    let delay = isDeleting ? 28 : 55;
    if (!isDeleting && charIdx === current.length) {
        delay = 1900;
        isDeleting = true;
    } else if (isDeleting && charIdx === 0) {
        isDeleting = false;
        phraseIdx = (phraseIdx + 1) % typewriterPhrases.length;
        delay = 350;
    }
    typewriterTimer = setTimeout(runTypewriter, delay);
}

// 5. Load Profile Data (Firestore -> localStorage preview -> data.json)
async function loadProfileData() {
    const cfg = window.APP_CONFIG;

    // Try local preview override first if user saved locally from admin.html
    try {
        const localOverride = localStorage.getItem(cfg.localStorageKey);
        if (localOverride) {
            return JSON.parse(localOverride);
        }
    } catch (_) { /* ignore */ }

    // Try Firestore if configured
    if (cfg && cfg.isFirebaseConfigured()) {
        try {
            const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
            const { getFirestore, doc, getDoc } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
            const app = initializeApp(cfg.firebase);
            const db = getFirestore(app);
            const snap = await getDoc(doc(db, cfg.firestoreCollection, cfg.firestoreDocId));
            if (snap.exists()) {
                return snap.data();
            }
        } catch (err) {
            console.warn("Firestore read skipped, falling back to data.json:", err.message);
        }
    }

    // Fallback to static data.json
    const res = await fetch(cfg ? cfg.dataJsonPath : "./data.json");
    return await res.json();
}

// 6. Render Profile & Projects
function renderProfile(data) {
    if (!data) return;
    profileData = data;

    const isEn = currentLang === "en";
    const parts = (data.shortName || "Mohamed Imad").split(" ");
    const lastName = (data.name || "").replace(data.shortName || "", "").trim() || "Bousserouel";

    document.getElementById("heroFirstName").textContent = data.shortName || parts.join(" ");
    document.getElementById("heroLastName").textContent = lastName;
    document.getElementById("heroStatus").textContent = isEn ? (data.statusEn || data.statusFr) : data.statusFr;
    document.getElementById("heroBio").textContent = isEn ? (data.bioEn || data.bioFr) : data.bioFr;
    document.getElementById("heroLocation").textContent = `📍 ${data.location || "Algérie"}`;
    document.getElementById("heroLanguages").textContent = `🌐 ${data.languages || "FR · EN · AR"}`;

    document.getElementById("cardFullName").textContent = data.name || "Mohamed Imad Bousserouel";
    document.getElementById("cardRoleBadge").textContent = isEn ? (data.roleEn || data.roleFr) : data.roleFr;
    document.getElementById("cardCompany").textContent = `${isEn ? "Purchasing Manager" : "Manager des Achats"} · ${data.company || "SARL Darpharm"}`;

    if (data.avatar) {
        document.getElementById("profileAvatar").src = data.avatar;
    }

    // Contacts & Socials (filter enabled)
    const email = data.email || "imadbousserouel@gmail.com";
    const phone = data.phone || "+213 656 43 83 60";
    const cleanPhone = phone.replace(/[^+\d]/g, "");
    const waNumber = data.whatsapp || cleanPhone.replace("+", "");
    const floatWa = document.getElementById("floatWhatsapp");
    if (floatWa) floatWa.href = `https://wa.me/${waNumber}`;

    renderSocials(data.socials || [
        { label: `✉️ ${email}`, url: `mailto:${email}`, enabled: true },
        { label: `📞 ${phone}`, url: `tel:${cleanPhone}`, enabled: true },
        { label: "💼 LinkedIn", url: data.linkedin || "https://www.linkedin.com/in/mohamed-imad-eddine-bousserouel/", enabled: true }
    ]);

    // Typewriter phrases
    typewriterPhrases = isEn
        ? (data.typewriterEn && data.typewriterEn.length ? data.typewriterEn : [data.roleEn || data.roleFr])
        : (data.typewriterFr && data.typewriterFr.length ? data.typewriterFr : [data.roleFr]);
    clearTimeout(typewriterTimer);
    charIdx = 0;
    isDeleting = false;
    runTypewriter();

    // Render projects
    renderProjects(data.projects || []);
}

function renderSocials(socials) {
    const enabled = socials.filter((s) => s && s.enabled !== false && s.url);
    const heroBox = document.getElementById("heroContacts");
    const ctaBox = document.getElementById("ctaPlatformLinks");

    if (heroBox) {
        heroBox.innerHTML = "";
        enabled.slice(0, 6).forEach((s) => {
            const a = document.createElement("a");
            a.href = s.url;
            a.textContent = s.label;
            if (s.url.startsWith("http")) {
                a.target = "_blank";
                a.rel = "noopener";
            }
            heroBox.appendChild(a);
        });
    }

    if (ctaBox) {
        ctaBox.innerHTML = "";
        enabled.forEach((s) => {
            const a = document.createElement("a");
            a.href = s.url;
            a.className = "platform-btn";
            a.textContent = s.label;
            if (s.url.startsWith("http")) {
                a.target = "_blank";
                a.rel = "noopener";
            }
            ctaBox.appendChild(a);
        });
    }
}

function renderProjects(projects) {
    const grid = document.getElementById("projectsGrid");
    if (!grid) return;
    const isEn = currentLang === "en";
    const activeFilter = document.querySelector(".filter-btn.active")?.dataset.filter || "all";

    grid.innerHTML = "";
    projects.filter((p) => p && p.enabled !== false).forEach((proj) => {
        const card = document.createElement("article");
        card.className = "glass project-card";
        card.dataset.category = proj.category || "supply";
        if (activeFilter !== "all" && card.dataset.category !== activeFilter) {
            card.classList.add("hidden");
        }

        const badge = isEn ? (proj.badgeEn || proj.badgeFr) : proj.badgeFr;
        const title = isEn ? (proj.titleEn || proj.titleFr) : proj.titleFr;
        const desc = isEn ? (proj.descEn || proj.descFr) : proj.descFr;
        const tagsHtml = (proj.tags || []).map((t) => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("");

        card.innerHTML = `
            <div>
                <span class="project-badge">${escapeHtml(badge || "")}</span>
                <h3>${escapeHtml(title || "")}</h3>
                <p>${escapeHtml(desc || "")}</p>
            </div>
            <div class="tech-tags">${tagsHtml}</div>
        `;
        grid.appendChild(card);
    });
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// 7. vCard (.vcf) Download
function downloadVCard() {
    if (!profileData) return;
    const vcard = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${profileData.name || "Mohamed Imad Bousserouel"}`,
        `ORG:${profileData.company || "SARL Darpharm"}`,
        `TITLE:${profileData.roleFr || "Manager des Achats"}`,
        `TEL;TYPE=CELL:${(profileData.phone || "+213656438360").replace(/\s+/g, "")}`,
        `EMAIL:${profileData.email || "imadbousserouel@gmail.com"}`,
        `URL:${profileData.website || window.APP_CONFIG.siteUrl}`,
        "END:VCARD"
    ].join("\r\n");

    const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Mohamed_Imad_Darpharm.vcf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// 8. Bilingual Toggle & Filters
function initControls() {
    const langToggle = document.getElementById("langToggle");
    if (langToggle) {
        langToggle.addEventListener("click", () => {
            currentLang = currentLang === "fr" ? "en" : "fr";
            document.documentElement.setAttribute("lang", currentLang);
            document.querySelectorAll("[data-fr][data-en]").forEach((el) => {
                el.textContent = el.getAttribute(`data-${currentLang}`);
            });
            langToggle.textContent = currentLang === "fr" ? "EN / FR" : "FR / EN";
            if (profileData) renderProfile(profileData);
        });
    }

    const filterBtns = document.querySelectorAll(".filter-btn");
    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const filter = btn.dataset.filter;
            document.querySelectorAll(".project-card").forEach((card) => {
                if (filter === "all" || card.dataset.category === filter) {
                    card.classList.remove("hidden");
                } else {
                    card.classList.add("hidden");
                }
            });
        });
    });

    const vcardBtn = document.getElementById("downloadVcardBtn");
    if (vcardBtn) {
        vcardBtn.addEventListener("click", downloadVCard);
    }

    const yearEl = document.getElementById("footerYear");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
}

// Bootstrap
document.addEventListener("DOMContentLoaded", async () => {
    // Forward Netlify Identity auth/invite/recovery tokens to admin.html
    if (
        window.location.hash &&
        /(invite_token|recovery_token|confirmation_token|access_token)=/.test(window.location.hash)
    ) {
        window.location.replace(`./admin.html${window.location.hash}`);
        return;
    }

    initParticles();
    initAnimations();
    initControls();
    try {
        const data = await loadProfileData();
        renderProfile(data);
    } catch (err) {
        console.error("Failed to load profile data:", err);
    }
});
