/* =========================================================
   ZAJEDNIČKI JAVASCRIPT ZA SVE STRANICE
   ========================================================= */

// Ako korisnik u sistemu ima uključeno "smanji animacije", poštujemo to
const mirno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (mirno) document.documentElement.classList.add("mirno");

/* ----- 1. Ulazak na stranicu (lagani fade) ----- */
window.addEventListener("pageshow", () => {
    document.body.classList.remove("odlazak");
    requestAnimationFrame(() => document.body.classList.add("ucitano"));
});

/* ----- 2. Izlazak sa stranice: prvo fade, pa onda nova stranica ----- */
document.querySelectorAll('a[href$=".html"]').forEach((link) => {
    link.addEventListener("click", (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || link.target === "_blank") return;
        e.preventDefault();
        document.body.classList.add("odlazak");
        setTimeout(() => (window.location.href = link.href), 450);
    });
});

/* ----- 3. Meni na telefonu ----- */
const zaglavlje = document.querySelector(".zaglavlje");
const dugmeMeni = document.querySelector(".dugme-meni");
const meni = document.querySelector(".meni");

dugmeMeni.addEventListener("click", () => {
    const otvoren = meni.classList.toggle("otvoren");
    zaglavlje.classList.toggle("meni-otvoren", otvoren);
    document.body.style.overflow = otvoren ? "hidden" : "";
});

/* ----- 4. Pojavljivanje elemenata kad do njih doskroluješ ----- */
const posmatrac = new IntersectionObserver(
    (unosi) => {
        unosi.forEach((unos) => {
            if (!unos.isIntersecting) return;
            unos.target.classList.add("vidljivo");
            if (unos.target.dataset.broj) brojanje(unos.target);
            posmatrac.unobserve(unos.target);
        });
    },
    { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
);
document.querySelectorAll(".otkrij, [data-broj]").forEach((el) => posmatrac.observe(el));

/* ----- 5. Brojke koje se "izbroje" od nule ----- */
function brojanje(el) {
    if (mirno) return;
    const cilj = parseFloat(el.dataset.broj);
    const decimale = (el.dataset.broj.split(".")[1] || "").length;
    const trajanje = 2200;
    const pocetak = performance.now();

    function korak(sada) {
        const t = Math.min((sada - pocetak) / trajanje, 1);
        const glatko = 1 - Math.pow(1 - t, 4); // ease-out
        el.textContent = (cilj * glatko).toFixed(decimale).replace(".", ",");
        if (t < 1) requestAnimationFrame(korak);
    }
    requestAnimationFrame(korak);
}

/* ----- 6. "Tunel": tekst dolazi iz daljine ka tebi pa nestaje ----- */
const tunel = document.querySelector(".tunel");
let stavke = [];
let cestice = [];

if (tunel && !mirno) {
    stavke = [...tunel.querySelectorAll(".tunel-stavka")];
    const scena = tunel.querySelector(".tunel-scena");

    // Pravimo zlatne tačkice na nasumičnim mestima
    for (let i = 0; i < 70; i++) {
        const el = document.createElement("span");
        el.className = "cestica";
        scena.appendChild(el);
        cestice.push({
            el,
            x: (Math.random() - 0.5) * 1.8, // deo širine ekrana
            y: (Math.random() - 0.5) * 1.8, // deo visine ekrana
            z: Math.random() * 3000,
        });
    }
}

/*
   INERCIJA: skrol samo kaže DOKLE animacija treba da stigne (cilj),
   a animacija svaki frejm pređe deo puta do tamo. Zato, kad prestaneš
   da skroluješ, tekst još malo klizi i polako uspori pre nego što stane.
*/
const MEKOCA = 0.06;   // manji broj = duže klizi i mekše staje (probaj 0.03 – 0.12)

let tunelCilj = 0;
let tunelTrenutno = 0;
let tunelPrviPut = true;
let tunelSeKrece = false;
let poslednjiFrejm = 0;

// Poziva se na skrol: samo izračuna novi cilj i pokrene animaciju
function osveziTunel() {
    const vrh = tunel.offsetTop;
    const duzina = tunel.offsetHeight - window.innerHeight;

    // p = koliko si prošao kroz tunel (0 = početak, 1 = kraj)
    tunelCilj = Math.min(Math.max((window.scrollY - vrh) / duzina, 0), 1);

    // Kad se stranica tek otvori, odmah skočimo na pravo mesto (bez klizanja)
    if (tunelPrviPut) {
        tunelPrviPut = false;
        tunelTrenutno = tunelCilj;
        nacrtajTunel(tunelTrenutno);
        return;
    }

    if (!tunelSeKrece) {
        tunelSeKrece = true;
        poslednjiFrejm = performance.now();
        requestAnimationFrame(animirajTunel);
    }
}

// Petlja koja vrti animaciju dok tekst ne stigne do cilja
function animirajTunel(sada) {
    // Računamo po vremenu, da bi brzina bila ista i na sporijim i na bržim ekranima
    const proteklo = Math.min(sada - poslednjiFrejm, 50);
    poslednjiFrejm = sada;
    const udeo = 1 - Math.pow(1 - MEKOCA, proteklo / 16.67);

    tunelTrenutno += (tunelCilj - tunelTrenutno) * udeo;

    // Kad je dovoljno blizu, zaustavljamo petlju
    if (Math.abs(tunelCilj - tunelTrenutno) < 0.00005) {
        tunelTrenutno = tunelCilj;
        tunelSeKrece = false;
    } else {
        requestAnimationFrame(animirajTunel);
    }

    nacrtajTunel(tunelTrenutno);
}

// Crta sve u tunelu za dato p (od 0 do 1)
function nacrtajTunel(p) {
    const n = stavke.length;

    stavke.forEach((stavka, i) => {
        // -1 = daleko, 0 = tačno ispred tebe, +1 = prošlo pored tebe
        const polozaj = p * (n + 1) - 1 - i;
        // Ova kriva pravi kratku "pauzu" dok je tekst ispred tebe, da stigneš da pročitaš
        const k = Math.sign(polozaj) * Math.pow(Math.abs(polozaj), 1.5);

        let z, providnost, zamucenje;
        if (k < 0) {
            z = k * 2200;               // dolazi iz daljine
            providnost = 1 + k * 1.1;
            zamucenje = -k * 8;
        } else {
            z = k * 1800;               // prolazi pored tebe
            providnost = 1 - k * 3;
            zamucenje = k * 10;
        }
        providnost = Math.min(Math.max(providnost, 0), 1);

        stavka.style.opacity = providnost;
        stavka.style.visibility = providnost < 0.01 ? "hidden" : "visible";
        stavka.style.transform = `translate(-50%, -50%) translate3d(0, 0, ${z}px)`;
        stavka.style.filter = `blur(${zamucenje}px)`;
    });

    // Tačkice lete ka tebi u krug
    const sirina = window.innerWidth;
    const visina = window.innerHeight;
    cestice.forEach((c) => {
        const z = ((c.z + p * 9000) % 3000) - 2400;
        const providnost = z < 0 ? 1 + z / 2400 : 1 - z / 600;
        c.el.style.opacity = Math.max(providnost, 0) * 0.8;
        c.el.style.transform = `translate3d(${c.x * sirina}px, ${c.y * visina}px, ${z}px)`;
    });

    // Brojač i linija napretka
    const aktivna = Math.min(Math.max(Math.round(p * (n + 1) - 1), 0), n - 1);
    tunel.querySelector(".tunel-brojac").textContent = `0${aktivna + 1} / 0${n}`;
    tunel.querySelector(".tunel-napredak span").style.transform = `scaleX(${p})`;
}

/* ----- 7. Paralaksa: neki elementi se pomeraju sporije od skrola ----- */
const paralaksa = document.querySelectorAll("[data-paralaksa]");

function osveziParalaksu() {
    paralaksa.forEach((el) => {
        const okvir = el.parentElement.getBoundingClientRect();
        const odCentra = okvir.top + okvir.height / 2 - window.innerHeight / 2;
        el.style.setProperty("--pomak", `${odCentra * parseFloat(el.dataset.paralaksa)}px`);
    });
}

/* ----- 8. Početni deo prati miš (Luka i broj 77 se blago pomeraju) ----- */
const hero = document.querySelector(".hero");

if (hero && !mirno && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("mousemove", (e) => {
        // od -1 (levo/gore) do 1 (desno/dole)
        hero.style.setProperty("--mis-x", (e.clientX / window.innerWidth - 0.5) * 2);
        hero.style.setProperty("--mis-y", (e.clientY / window.innerHeight - 0.5) * 2);
    });
    hero.addEventListener("mouseleave", () => {
        hero.style.setProperty("--mis-x", 0);
        hero.style.setProperty("--mis-y", 0);
    });
}

/* ----- Sve što zavisi od skrola, jednom po frejmu ----- */
let zakazano = false;

function osvezi() {
    zaglavlje.classList.toggle("skrolovano", window.scrollY > 40);
    if (mirno) return;
    if (tunel) osveziTunel();
    osveziParalaksu();
}

window.addEventListener(
    "scroll",
    () => {
        if (zakazano) return;
        zakazano = true;
        requestAnimationFrame(() => {
            osvezi();
            zakazano = false;
        });
    },
    { passive: true }
);
window.addEventListener("resize", osvezi);
osvezi();
