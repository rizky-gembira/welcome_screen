frappe.pages['landing-page'].on_page_load = function(wrapper) {

    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Welcome',
        single_column: true
    });

    // Layout HTML
    $(wrapper).find('.layout-main-section').html(`
        <div class="landing-container">

            <div class="landing-card greeting-card">
                <div id="greeting_text" class="greeting">Selamat datang</div>

                <div class="profile">
                    <div class="avatar" id="avatar">U</div>
                    <div class="user-info">
                        <div id="employee_name" class="name">Loading...</div>
                        <div id="designation" class="designation"></div>
                        <div id="department" class="department"></div>
                        <div id="email" class="email"></div>
                    </div>
                </div>
            </div>

			<div class="landing-card">
                <div id="quote_of_the_day">Loading...</div>
            </div>

            <div class="landing-card">
                <h4>Pengumuman Perusahaan</h4>
                <div id="announcement_list">Loading...</div>
            </div>

            <div class="landing-row">
                <div class="landing-card">
                    <h4>Ulang Tahun Hari Ini</h4>
                    <div id="birthday_list">Loading...</div>
                </div>

                <div class="landing-card">
                    <h4>Work Anniversary</h4>
                    <div id="anniversary_list">Loading...</div>
                </div>
            </div>

            <div class="landing-card">
                <h4>Aktivitas & Status</h4>
                <div id="status_feed_list">Loading...</div>
            </div>

            <div class="landing-card portal-card">
                <button id="btn_portal" class="portal-btn">
                	ERP Gembira
                </button>
            </div>

        </div>
    `);

    setGreeting();
    loadUserInfo();
	loadQuoteOfTheDay();
    loadAnnouncements();
    loadBirthdays();
    loadAnniversary();
    loadStatusFeed();
    bindPortalButton();
};



/* =========================
   GREETING
========================= */
function setGreeting() {
    const hour = new Date().getHours();
    let greeting = "Selamat datang";

    if (hour >= 4 && hour < 11) greeting = "Selamat pagi";
    else if (hour < 15) greeting = "Selamat siang";
    else if (hour < 18) greeting = "Selamat sore";
    else greeting = "Selamat malam";

    document.getElementById("greeting_text").innerText = greeting;
}


/* =========================
   USER INFO
========================= */
function loadUserInfo() {
    frappe.call({
        method: "frappe.client.get",
        args: {
            doctype: "User",
            name: frappe.session.user
        },
        callback: function(r) {
            if (!r.message) return;

            document.getElementById("email").innerText = r.message.email;

            frappe.call({
                method: "frappe.client.get_list",
                args: {
                    doctype: "Employee",
                    filters: { user_id: r.message.email },
                    fields: ["employee_name","designation","department","image"],
                    limit_page_length: 1
                },
                callback: function(res) {
                    if (!res.message.length) return;

                    let emp = res.message[0];

                    document.getElementById("employee_name").innerText = emp.employee_name;
                    document.getElementById("designation").innerText = emp.designation;
                    document.getElementById("department").innerText = emp.department;

                    let avatar = document.getElementById("avatar");
                    if(emp.image){
                        avatar.innerHTML = `<img src="${emp.image}">`;
                    } else {
                        avatar.innerText = emp.employee_name[0];
                    }
                }
            });
        }
    });
}


/* =========================
   ANNOUNCEMENTS
========================= */
function loadAnnouncements() {
    frappe.call({
        method: "frappe.client.get_list",
        args: {
            doctype: "Company Announcement",
            fields: ["title", "content", "start_date", "end_date"],
            filters: {
                is_active: 1
            },
            order_by: "start_date desc"
        },
        callback: function(r) {
            let container = document.getElementById("announcement_list");

            if (!r.message.length) {
                container.innerHTML = "Tidak ada pengumuman.";
                return;
            }

            let today = frappe.datetime.get_today();
            let html = "";

            r.message.forEach(row => {
                if (row.start_date <= today && row.end_date >= today) {
                    html += `
                        <div class="announcement-item">
                            <div class="title">${row.title}</div>
                            <div class="date">${frappe.datetime.str_to_user(row.start_date)}</div>
                            <div class="content">${row.content}</div>
                        </div>
                    `;
                }
            });

            container.innerHTML = html || "Tidak ada pengumuman aktif.";
        }
    });
}


/* =========================
   BIRTHDAY
========================= */
function loadBirthdays() {
    frappe.call({
        method: "frappe.client.get_list",
        args: {
            doctype: "Employee",
            fields: ["employee_name", "date_of_birth"],
            filters: { status: "Active" },
            limit_page_length: 200
        },
        callback: function(r) {

            let today = frappe.datetime.get_today().substr(5);
            let html = "";

            r.message.forEach(emp => {
                if (!emp.date_of_birth) return;

                let dob = emp.date_of_birth.substr(5);
                if (dob === today) {
                    html += `<div class="employee-item">🎂 ${emp.employee_name}</div>`;
                }
            });

            document.getElementById("birthday_list").innerHTML =
                html || "Tidak ada yang ulang tahun hari ini.";
        }
    });
}


/* =========================
   ANNIVERSARY
========================= */
function loadAnniversary() {
    frappe.call({
        method: "frappe.client.get_list",
        args: {
            doctype: "Employee",
            fields: ["employee_name", "date_of_joining"],
            filters: { status: "Active" }
        },
        callback: function(r) {

            let today = frappe.datetime.get_today().substr(5);
            let html = "";

            r.message.forEach(emp => {
                if (!emp.date_of_joining) return;

                let doj = emp.date_of_joining.substr(5);
                if (doj === today) {
                    html += `<div class="employee-item">🎉 ${emp.employee_name}</div>`;
                }
            });

            document.getElementById("anniversary_list").innerHTML =
                html || "Tidak ada anniversary hari ini.";
        }
    });
}

// =========================
// STATUS FEED WITH PAGINATION
// =========================
let statusFeedState = {
    page: 1,
    page_length: 5,
    total: 0,
    comments: []
};

function loadStatusFeed(page = 1) {
    statusFeedState.page = page;

    frappe.call({
        method: "frappe.client.get_list",
        args: {
            doctype: "Comment",
            fields: [
                "name",
                "content",
                "comment_by",
                "creation",
                "reference_doctype",
                "reference_name",
                "seen"  // pakai field seen
            ],
            filters: [
                ["comment_type", "=", "Comment"],
                ["content", "like", "%" + frappe.session.user + "%"]
            ],
            order_by: "creation desc",
            limit_page_length: 100 // ambil semua, paginate manual
        },
        callback: function (r) {
            if (!r.message || r.message.length === 0) {
                document.getElementById("status_feed_list").innerHTML =
                    "<div class='text-muted'>Belum ada aktivitas.</div>";
                return;
            }

            statusFeedState.comments = r.message;
            statusFeedState.total = r.message.length;

            renderStatusFeedPage();
        }
    });
}

function renderStatusFeedPage() {
    const container = document.getElementById("status_feed_list");
    container.innerHTML = "";

    const start = (statusFeedState.page - 1) * statusFeedState.page_length;
    const end = start + statusFeedState.page_length;
    const pageItems = statusFeedState.comments.slice(start, end);

    if (!pageItems.length) {
        container.innerHTML = "<div class='text-muted'>Tidak ada aktivitas di halaman ini.</div>";
        return;
    }

    pageItems.forEach(row => {
        let link = "#";
        if (row.reference_doctype && row.reference_name) {
            link = `/app/${frappe.router.slug(row.reference_doctype)}/${row.reference_name}`;
        }

        // Unread indicator: jika seen = 0 / false
        const isUnread = !row.seen;
        const unreadDot = isUnread ? "<span class='unread-dot'>•</span> " : "";

        container.innerHTML += `
            <div class="status-item clickable" data-link="${link}" data-comment-name="${row.name}">
                <div class="status-header">
                    <strong>${row.comment_by}</strong>
                    <span class="status-time">
                        ${frappe.datetime.prettyDate(row.creation)}
                    </span>
                </div>
                <div class="status-content">
                    ${unreadDot}${row.content}
                </div>
            </div>
        `;
    });

    renderPaginationControls();

    container.querySelectorAll(".status-item.clickable").forEach(el => {
        el.onclick = function () {
            const link = el.dataset.link;
            const commentName = el.dataset.commentName;

            // Tandai comment sebagai read
            markCommentAsRead(commentName, el);

            if (link && link !== "#") {
                frappe.set_route(link.replace("/app/", ""));
            }
        };
    });
}

function renderPaginationControls() {
    const container = document.getElementById("status_feed_list");
    const totalPages = Math.ceil(statusFeedState.total / statusFeedState.page_length);

    let paginationHTML = `<div class="status-pagination">`;
    if (statusFeedState.page > 1) {
        paginationHTML += `<button class="page-btn" onclick="loadStatusFeed(${statusFeedState.page - 1})">Prev</button>`;
    }
    if (statusFeedState.page < totalPages) {
        paginationHTML += `<button class="page-btn" onclick="loadStatusFeed(${statusFeedState.page + 1})">Next</button>`;
    }
    paginationHTML += `</div>`;

    container.innerHTML += paginationHTML;
}

// Tandai comment sebagai read dengan field "seen"
function markCommentAsRead(commentName, el) {
    frappe.call({
        method: "frappe.client.set_value",
        args: {
            doctype: "Comment",
            name: commentName,
            fieldname: "seen",
            value: 1
        },
        callback: function() {
            const dot = el.querySelector(".unread-dot");
            if(dot) dot.remove();
        }
    });
}
// /* =========================
//    STATUS FEED
// ========================= */
// function loadStatusFeed() {
//     frappe.call({
//         method: "frappe.client.get_list",
//         args: {
//             doctype: "Comment",
//             fields: [
//                 "name",
//                 "content",
//                 "comment_by",
//                 "creation",
//                 "reference_doctype",
//                 "reference_name"
//             ],
//             filters: [
//                 ["comment_type", "=", "Comment"],
//                 ["content", "like", "%" + frappe.session.user + "%"]
//             ],
//             order_by: "creation desc",
//             limit_page_length: 10
//         },
//         callback: function (r) {

//             const container = document.getElementById("status_feed_list");

//             if (!r.message || r.message.length === 0) {
//                 container.innerHTML = "<div class='text-muted'>Belum ada aktivitas.</div>";
//                 return;
//             }

//             let html = "";

//             r.message.forEach(row => {

//                 let link = "#";
//                 if (row.reference_doctype && row.reference_name) {
//                     link = `/app/${frappe.router.slug(row.reference_doctype)}/${row.reference_name}`;
//                 }

//                 html += `
//                     <div class="status-item clickable" data-link="${link}">
//                         <div class="status-header">
//                             <strong>${row.comment_by}</strong>
//                             <span class="status-time">
//                                 ${frappe.datetime.prettyDate(row.creation)}
//                             </span>
//                         </div>
//                         <div class="status-content">
//                             ${row.content}
//                         </div>
//                     </div>
//                 `;
//             });

//             container.innerHTML = html;

//             document.querySelectorAll(".status-item.clickable")
//                 .forEach(el => {
//                     el.onclick = function () {
//                         const link = el.dataset.link;
//                         if (link && link !== "#") {
//                             frappe.set_route(link.replace("/app/", ""));
//                         }
//                     };
//                 });
//         }
//     });
// }

function loadQuoteOfTheDay() {

    const quotes = {

        lucu: [
            "Kerja itu seperti kopi, kadang pahit, tapi tetap dibutuhkan.",
            "Deadline itu tidak menakutkan, yang menakutkan itu lupa ada deadline.",
            "Kadang kita butuh istirahat, bukan resign.",
            "Kerja pelan tidak apa-apa, yang penting tidak berhenti.",
            "Kalau hari terasa berat, mungkin kamu lagi naik level.",
            "Yang penting hari ini bergerak, walaupun sedikit.",
            "Produktif itu bukan sibuk, tapi selesai.",
            "Kalau bingung, tarik napas… lalu lanjut lagi.",
            "Tidak apa-apa pelan, asal tidak mundur.",
            "Kerja itu bukan soal mood, tapi soal komitmen."
        ],

        kerja: [
            "Kesuksesan itu bukan sekali besar, tapi berkali-kali kecil.",
            "Kerja keras itu biasa, kerja konsisten itu luar biasa.",
            "Mulai saja dulu, nanti jalan akan terbuka.",
            "Progres kecil tetap progres.",
            "Setiap hari adalah kesempatan untuk jadi lebih baik.",
            "Kerja hari ini adalah investasi masa depan.",
            "Jangan tunggu siap untuk mulai.",
            "Yang penting bukan cepat, tapi konsisten.",
            "Belajar dari masalah membuat kita lebih kuat.",
            "Lakukan yang bisa hari ini."
        ],

        leadership: [
            "Pemimpin yang baik menciptakan pemimpin baru.",
            "Tugas pemimpin adalah membuat tim berkembang.",
            "Leadership adalah tanggung jawab, bukan jabatan.",
            "Arah lebih penting daripada kecepatan.",
            "Kepercayaan lebih penting daripada kekuasaan.",
            "Pemimpin hadir saat sulit.",
            "Tim hebat lahir dari pemimpin yang peduli.",
            "Pemimpin yang baik selalu belajar.",
            "Keberhasilan tim adalah keberhasilan pemimpin.",
            "Pemimpin yang tenang membuat tim tenang."
        ],

        teamwork: [
            "Sendiri kita cepat, bersama kita kuat.",
            "Tim hebat saling melengkapi.",
            "Kerja sama membuat hal sulit jadi mudah.",
            "Komunikasi yang baik menyelesaikan banyak masalah.",
            "Tim kuat bukan tanpa masalah, tapi bisa melewati masalah.",
            "Saling bantu hari ini, hasilnya terasa nanti.",
            "Tidak ada tim hebat tanpa kepercayaan.",
            "Menang bersama lebih menyenangkan.",
            "Tim yang solid bisa menghadapi apa saja.",
            "Kerja sama adalah kekuatan."
        ],

        sales: [
            "Setiap penolakan mendekatkan pada keberhasilan.",
            "Relasi lebih penting dari transaksi.",
            "Closing terjadi setelah trust.",
            "Jual solusi, bukan produk.",
            "Konsistensi adalah kunci sales.",
            "Semakin banyak mencoba, semakin banyak berhasil.",
            "Kepercayaan adalah modal utama sales.",
            "Follow up adalah kunci closing.",
            "Sales hebat adalah pendengar yang baik.",
            "Peluang datang dari relasi."
        ],

        motivasi: [
            "Lakukan yang terbaik hari ini.",
            "Jangan menyerah, proses tidak pernah mengkhianati hasil.",
            "Setiap hari adalah kesempatan baru.",
            "Kamu lebih kuat dari yang kamu pikir.",
            "Langkah kecil tetap langkah maju.",
            "Terus berjalan walaupun pelan.",
            "Kesulitan membuat kita lebih kuat.",
            "Jangan takut mencoba.",
            "Masa depan dibangun hari ini.",
            "Percaya pada prosesmu."
        ],

        discipline: [
            "Disiplin adalah jembatan antara tujuan dan hasil.",
            "Motivasi membuat mulai, disiplin membuat selesai.",
            "Konsistensi mengalahkan semangat sesaat.",
            "Kebiasaan kecil menentukan masa depan.",
            "Lakukan walaupun tidak ingin.",
            "Disiplin hari ini, hasil besok.",
            "Bangun kebiasaan baik setiap hari.",
            "Tidak harus hebat untuk mulai.",
            "Disiplin adalah bentuk cinta pada masa depan.",
            "Kemenangan kecil setiap hari sangat berarti."
        ]
    };

    const categoryByDay = {
        1: "discipline", // Senin
        2: "kerja",      // Selasa
        3: "teamwork",   // Rabu
        4: "leadership", // Kamis
        5: "lucu",       // Jumat
        6: "sales",      // Sabtu
        0: "motivasi"    // Minggu
    };

    const today = new Date();
    const day = today.getDay();

    const category = categoryByDay[day];
    const quoteList = quotes[category];

    const quoteIndex = today.getDate() % quoteList.length;
    const quote = quoteList[quoteIndex];

    document.getElementById("quote_of_the_day").innerHTML = `
        <div class="quote-text-big">${quote}</div>
    `;
}

/* =========================
   PORTAL BUTTON
========================= */
function bindPortalButton() {
    document.getElementById("btn_portal").onclick = function() {
        frappe.set_route("/app");
    };
}