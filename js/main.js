// Ubah username ini untuk menampilkan repositori dari akun GitHub lain.
const KONFIGURASI = Object.freeze({
    githubUsername: "fairuzbaru43-blip"
});

// Tema disimpan sebagai JSON, dengan dukungan nilai string dari versi sebelumnya.
const bodyHalaman = document.body;
const btnTema = document.querySelector("#btnToggleTema");
let temaTersimpan = null;

try {
    const temaRaw = localStorage.getItem("portfolio-theme");
    if (temaRaw === "light" || temaRaw === "dark") {
        temaTersimpan = temaRaw;
    } else if (temaRaw) {
        const preferensiTema = JSON.parse(temaRaw);
        if (preferensiTema && (preferensiTema.mode === "light" ||
            preferensiTema.mode === "dark")) {
            temaTersimpan = preferensiTema.mode;
        }
    }
} catch (error) {
    console.warn("Preferensi tema tidak dapat dibaca.", error);
}

if (temaTersimpan === "light") {
    bodyHalaman.classList.add("light-mode");
} else if (temaTersimpan === "dark") {
    bodyHalaman.classList.remove("light-mode");
}

if (btnTema) {
    const ubahTeksTema = () => {
        if (bodyHalaman.classList.contains("light-mode")) {
            btnTema.textContent = "\uD83C\uDF19 Mode Gelap";
        } else {
            btnTema.textContent = "\u2600\uFE0F Mode Terang";
        }
    };

    ubahTeksTema();
    btnTema.addEventListener("click", () => {
        bodyHalaman.classList.toggle("light-mode");

        try {
            const mode = bodyHalaman.classList.contains("light-mode")
                ? "light"
                : "dark";
            localStorage.setItem(
                "portfolio-theme",
                JSON.stringify({ mode })
            );
        } catch (error) {
            console.warn("Preferensi tema tidak dapat disimpan.", error);
        }

        ubahTeksTema();
    });
}

const ambilJson = async (url, sumber, github = false) => {
    const response = await fetch(url);
    if (!response.ok) {
        if (response.status === 404) {
            throw new Error(
                github
                    ? "Akun GitHub tidak ditemukan. Periksa username pada js/main.js."
                    : `File data ${sumber} tidak ditemukan (HTTP 404).`
            );
        }
        if (github && response.status === 403) {
            throw new Error(
                "GitHub membatasi sementara permintaan API. Coba lagi beberapa saat."
            );
        }
        throw new Error(
            `Data ${sumber} gagal dimuat (HTTP ${response.status}).`
        );
    }

    return await response.json();
};

const pesanKesalahanData = (error, sumber) => {
    if (error instanceof TypeError) {
        return `Tidak dapat terhubung untuk memuat ${sumber}. Periksa koneksi internet atau jalankan website melalui Live Server.`;
    }
    if (error instanceof SyntaxError) {
        return `Format data ${sumber} tidak valid.`;
    }
    return error.message || `Terjadi kesalahan saat memuat ${sumber}.`;
};

const tampilkanStatus = (wadah, pesan, jenis = "") => {
    wadah.replaceChildren();
    const status = document.createElement("p");
    status.classList.add("data-status");
    if (jenis) {
        status.classList.add(jenis);
    }
    status.setAttribute("role", jenis === "error" ? "alert" : "status");
    status.textContent = pesan;
    wadah.appendChild(status);
};

// Data keahlian dimuat dari JSON dan dirender tanpa memasukkan markup mentah.
const skillMatrix = document.querySelector(".skill-matrix");

const muatKeahlian = async () => {
    if (!skillMatrix) {
        return;
    }

    try {
        const daftarKeahlian = await ambilJson("data/keahlian.json", "keahlian");
        if (!Array.isArray(daftarKeahlian)) {
            throw new Error("Struktur data keahlian tidak valid.");
        }

        skillMatrix.replaceChildren();
        daftarKeahlian.forEach((keahlian) => {
            const skillBadge = document.createElement("div");
            skillBadge.classList.add("skill-badge");
            skillBadge.textContent = `${keahlian.nama} - ${keahlian.level}`;
            skillMatrix.appendChild(skillBadge);
        });
    } catch (error) {
        tampilkanStatus(
            skillMatrix,
            pesanKesalahanData(error, "keahlian"),
            "error"
        );
    }
};

void muatKeahlian();

// Data proyek lokal tetap memakai kategori agar filter lama tetap berfungsi.
let daftarProyek = [];
let kategoriDipilih = "Semua";
let proyekSelesaiDimuat = false;
const projectGrid = document.querySelector(".project-grid");
const projectCount = document.querySelector(".project-count");
const filterButtons = document.querySelectorAll(".filter-button");

const buatKartuProyek = (proyek) => {
    const kartu = document.createElement("article");
    kartu.classList.add("project-card");
    kartu.dataset.category = proyek.kategori;

    const tautanGambar = document.createElement("a");
    tautanGambar.classList.add("project-image-link");
    tautanGambar.href = proyek.link;
    tautanGambar.setAttribute("aria-label", `Buka ${proyek.nama}`);

    const gambar = document.createElement("img");
    gambar.classList.add("project-image");
    gambar.src = proyek.gambar;
    gambar.alt = `Tangkapan layar ${proyek.nama}`;
    tautanGambar.appendChild(gambar);

    const tag = document.createElement("span");
    tag.classList.add("project-tag");
    tag.textContent = proyek.kategori;

    const judul = document.createElement("h2");
    judul.textContent = proyek.nama;

    const deskripsi = document.createElement("p");
    deskripsi.textContent = proyek.deskripsi;

    const tautan = document.createElement("a");
    tautan.classList.add("project-link");
    tautan.href = proyek.link;
    tautan.textContent = "Lihat latihan";

    kartu.append(tautanGambar, tag, judul, deskripsi, tautan);
    return kartu;
};

const tampilkanProyek = () => {
    if (!projectGrid || !proyekSelesaiDimuat) {
        return;
    }

    const daftarTampil = daftarProyek.filter((proyek) => {
        return kategoriDipilih === "Semua" ||
            proyek.kategori === kategoriDipilih;
    });

    projectGrid.replaceChildren();
    if (daftarTampil.length === 0) {
        tampilkanStatus(projectGrid, "Tidak ada proyek pada kategori ini.");
    } else {
        daftarTampil.forEach((proyek) => {
            projectGrid.appendChild(buatKartuProyek(proyek));
        });
    }

    if (projectCount) {
        projectCount.textContent =
            `Menampilkan ${daftarTampil.length} dari ${daftarProyek.length} proyek`;
    }
};

const muatProyek = async () => {
    if (!projectGrid) {
        return;
    }

    try {
        const dataProyek = await ambilJson("data/proyek.json", "proyek");
        if (!Array.isArray(dataProyek)) {
            throw new Error("Struktur data proyek tidak valid.");
        }
        daftarProyek = dataProyek;
        proyekSelesaiDimuat = true;
        tampilkanProyek();
    } catch (error) {
        tampilkanStatus(
            projectGrid,
            pesanKesalahanData(error, "proyek"),
            "error"
        );
        if (projectCount) {
            projectCount.textContent = "Data proyek tidak tersedia.";
        }
    }
};

if (projectGrid) {
    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            kategoriDipilih = button.dataset.filter;
            filterButtons.forEach((filterButton) => {
                const sedangAktif = filterButton === button;
                filterButton.classList.toggle("active", sedangAktif);
                filterButton.setAttribute("aria-pressed", String(sedangAktif));
            });
            tampilkanProyek();
        });
    });
}

void muatProyek();

// Repositori publik terbaru diambil langsung dari GitHub REST API.
const githubGrid = document.querySelector(".github-grid");

const buatKartuRepositori = (repositori) => {
    const kartu = document.createElement("article");
    kartu.classList.add("project-card");

    const tag = document.createElement("span");
    tag.classList.add("project-tag");
    tag.textContent = repositori.language || "Bahasa tidak dicantumkan";

    const judul = document.createElement("h2");
    judul.textContent = repositori.name;

    const deskripsi = document.createElement("p");
    deskripsi.textContent = repositori.description || "Tidak ada deskripsi.";

    const info = document.createElement("p");
    info.classList.add("github-meta");
    const tanggal = new Date(repositori.updated_at);
    const tanggalTampil = Number.isNaN(tanggal.getTime())
        ? "Tanggal pembaruan tidak tersedia"
        : `Diperbarui ${tanggal.toLocaleDateString("id-ID")}`;
    info.textContent =
        `★ ${repositori.stargazers_count} · ${tanggalTampil}`;

    const tautan = document.createElement("a");
    tautan.classList.add("project-link");
    tautan.href = repositori.html_url;
    tautan.target = "_blank";
    tautan.rel = "noopener noreferrer";
    tautan.textContent = "Lihat repositori";

    kartu.append(tag, judul, deskripsi, info, tautan);
    return kartu;
};

const muatRepositoriGitHub = async () => {
    if (!githubGrid) {
        return;
    }

    const username = KONFIGURASI.githubUsername.trim();
    if (!username || username === "USERNAME_GITHUB") {
        tampilkanStatus(
            githubGrid,
            "Username GitHub belum dikonfigurasi pada js/main.js.",
            "error"
        );
        return;
    }

    const endpoint =
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=6`;

    try {
        const repositori = await ambilJson(endpoint, "repositori GitHub", true);
        if (!Array.isArray(repositori)) {
            throw new Error("Format data repositori GitHub tidak valid.");
        }

        githubGrid.replaceChildren();
        if (repositori.length === 0) {
            tampilkanStatus(
                githubGrid,
                "Akun ini belum memiliki repositori publik."
            );
            return;
        }

        repositori.slice(0, 6).forEach((item) => {
            githubGrid.appendChild(buatKartuRepositori(item));
        });
    } catch (error) {
        tampilkanStatus(
            githubGrid,
            pesanKesalahanData(error, "repositori GitHub"),
            "error"
        );
    }
};

void muatRepositoriGitHub();

// Popup pada tombol Kirim Pesan di halaman profil.
const btnKontak = document.querySelector("#btnKontak");
const modalKontak = document.querySelector("#modalKontak");
const btnLanjutkan = document.querySelector("#btnLanjutkan");
const btnTutupModal = document.querySelector("#btnTutupModal");

if (btnKontak && modalKontak) {
    btnKontak.addEventListener("click", (event) => {
        event.preventDefault();
        modalKontak.classList.add("show");
    });
}

if (btnLanjutkan && btnKontak) {
    btnLanjutkan.addEventListener("click", () => {
        window.location.href = btnKontak.href;
    });
}

if (btnTutupModal && modalKontak) {
    btnTutupModal.addEventListener("click", () => {
        modalKontak.classList.remove("show");
    });
}

if (modalKontak) {
    modalKontak.addEventListener("click", (event) => {
        if (event.target === modalKontak) {
            modalKontak.classList.remove("show");
        }
    });
}

// Penghitung karakter pada formulir kontak.
const contactForm = document.querySelector("#contactForm");
const contactMessage = document.querySelector("#contactMessage");
const characterCount = document.querySelector("#characterCount");

const updateCharacterCount = () => {
    if (contactMessage && characterCount) {
        characterCount.textContent =
            `${contactMessage.value.length}/300 karakter`;
    }
};

if (contactMessage) {
    contactMessage.addEventListener("input", updateCharacterCount);
}

if (contactForm) {
    contactForm.addEventListener("reset", () => {
        window.setTimeout(updateCharacterCount, 0);
    });

    contactForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const nama = document.querySelector("#contactName").value.trim();
        const email = document.querySelector("#contactEmail").value.trim();
        const pesan = contactMessage.value.trim();
        const subjek = encodeURIComponent(`Pesan dari ${nama}`);
        const isiEmail = encodeURIComponent(
            `${pesan}\n\nDari: ${nama}\nEmail: ${email}`
        );

        window.location.href =
            `mailto:fairuzbaru43@gmail.com?subject=${subjek}&body=${isiEmail}`;
    });
}

// Kalkulator rata-rata nilai rapor.
const gradeForm = document.querySelector("#gradeForm");
const gradeResult = document.querySelector("#gradeResult");

if (gradeForm && gradeResult) {
    gradeForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const daftarIdNilai =
            ["nilaiTugas", "nilaiHarian", "nilaiPts", "nilaiPas"];
        const nilai = daftarIdNilai.map((id) => {
            return Number(document.querySelector(`#${id}`).value);
        });

        const adaNilaiTidakValid = nilai.some((angka) => {
            return !Number.isFinite(angka) || angka < 0 || angka > 100;
        });

        if (adaNilaiTidakValid) {
            return;
        }

        const total = nilai.reduce((hasil, angka) => hasil + angka, 0);
        const rataRata = total / nilai.length;
        let predikat = "D";

        if (rataRata >= 90) {
            predikat = "A";
        } else if (rataRata >= 80) {
            predikat = "B";
        } else if (rataRata >= 70) {
            predikat = "C";
        }

        gradeResult.textContent =
            `Rata-rata nilai: ${rataRata.toFixed(2)}. Predikat ${predikat}`;
        gradeResult.hidden = false;
    });

    gradeForm.addEventListener("reset", () => {
        gradeResult.hidden = true;
        gradeResult.textContent = "";
    });
}
