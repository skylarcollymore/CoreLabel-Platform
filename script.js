// --- Global State & Level Logic ---
const path = window.location.pathname;

let db = JSON.parse(localStorage.getItem("coreLabelDB")) || [];
let userXP = parseInt(localStorage.getItem("coreLabelXP")) || 0;

updateUserLevel();

/**
 * Updates the visible level badge based on XP.
 * Level formula: every 100 XP = +1 level, starting from Level 1.
 */
function updateUserLevel() {
    const level = Math.floor(userXP / 100) + 1;
    const lvlDisplay = document.getElementById("lvl-display");
    if (lvlDisplay) lvlDisplay.innerText = level;

    const settingsLevel = document.getElementById("settings-level");
    if (settingsLevel) settingsLevel.innerText = `Level ${level}`;
}

/**
 * Global toast helper – safe on pages without #toast-container.
 */
function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${message}`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// --- WORKSPACE LOGIC ---
if (path.includes("workspace.html")) {
    const dataSamples = [
        "The interface is clean, but the export function is buggy.",
        "Great customer service, very professional team.",
        "I wouldn't recommend this for enterprise use yet.",
        "Solid performance, handles large datasets well.",
        "Pricing is a bit steep for the features provided."
    ];

    const textElem = document.getElementById("data-text");
    const taskIdElem = document.getElementById("task-id");
    const timerElem = document.getElementById("timer");
    let seconds = 0;

    loadNewTask();

    // Session Timer
    setInterval(() => {
        seconds++;
        const mins = Math.floor(seconds / 60)
            .toString()
            .padStart(2, "0");
        const secs = (seconds % 60).toString().padStart(2, "0");
        if (timerElem) timerElem.innerText = `${mins}:${secs}`;
    }, 1000);

    // Hotkeys
    document.addEventListener("keydown", (e) => {
        const tag = e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;

        if (e.key === "1") submitWork("Negative");
        if (e.key === "2") submitWork("Neutral");
        if (e.key === "3") submitWork("Positive");
    });

    window.submitWork = function (sentiment) {
        if (!textElem || !taskIdElem) return;

        const text = textElem.innerText;

        const entry = {
            id: taskIdElem.innerText,
            text: text,
            sentiment: sentiment,
            timestamp: new Date().toLocaleString()
        };

        db.unshift(entry);
        localStorage.setItem("coreLabelDB", JSON.stringify(db));

        // XP Logic (+10 per label)
        userXP += 10;
        localStorage.setItem("coreLabelXP", userXP);
        updateUserLevel();

        showToast(`Labeled: ${sentiment}`);
        loadNewTask();
    };

    function loadNewTask() {
        if (!textElem || !taskIdElem) return;

        const randomIndex = Math.floor(Math.random() * dataSamples.length);
        textElem.innerText = dataSamples[randomIndex];
        taskIdElem.innerText = Math.floor(Math.random() * 9000) + 1000;

        textElem.style.opacity = 0;
        setTimeout(() => (textElem.style.opacity = 1), 200);
    }
}

// --- ANALYTICS LOGIC ---
if (path.includes("analytics.html")) {
    const totalElem = document.getElementById("total-tasks");
    const tbody = document.getElementById("table-body");

    if (totalElem) totalElem.innerText = db.length;

    if (tbody) {
        tbody.innerHTML = "";
        if (db.length === 0) {
            tbody.innerHTML =
                "<tr><td colspan='4' style='text-align:center; color:#9ca3af;'>No records found. Start working in the workspace.</td></tr>";
        } else {
            db.forEach((item) => {
                const row = `
                    <tr>
                        <td style="color: #6b7280; font-family: monospace;">${item.timestamp}</td>
                        <td style="font-weight: 600;">#${item.id}</td>
                        <td>${item.text.substring(0, 40)}...</td>
                        <td><span style="color: ${getColor(
                            item.sentiment
                        )}; font-weight:600;">${item.sentiment}</span></td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        }
    }

    function getColor(sentiment) {
        if (sentiment === "Positive") return "#10b981";
        if (sentiment === "Negative") return "#ef4444";
        return "#f59e0b";
    }

    window.exportToCSV = function () {
        if (db.length === 0) {
            alert("No data available to export.");
            return;
        }

        let csvContent = "data:text/csv;charset=utf-8,ID,Timestamp,Text,Sentiment\n";

        db.forEach((row) => {
            const safeText = (row.text || "").replace(/"/g, '""');
            csvContent += `${row.id},"${row.timestamp}","${safeText}",${row.sentiment}\n`;
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "corelabel_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    window.clearData = function () {
        if (confirm("Are you sure you want to clear the audit log?")) {
            localStorage.removeItem("coreLabelDB");
            localStorage.removeItem("coreLabelXP");

            db = [];
            userXP = 0;
            updateUserLevel();

            location.reload();
        }
    };
}

// --- HISTORY PAGE LOGIC ---
if (path.includes("history.html")) {
    const tbody = document.getElementById("history-body");

    if (tbody) {
        tbody.innerHTML = "";
        if (db.length === 0) {
            tbody.innerHTML =
                "<tr><td colspan='4' style='text-align:center; color:#9ca3af;'>No records yet. Label tasks in the Queue to see history here.</td></tr>";
        } else {
            db.slice(0, 20).forEach((item) => {
                const row = `
                    <tr>
                        <td style="color: #6b7280; font-family: monospace;">${item.timestamp}</td>
                        <td style="font-weight: 600;">#${item.id}</td>
                        <td>${item.text.substring(0, 40)}...</td>
                        <td><span style="color: ${getColor(
                            item.sentiment
                        )}; font-weight:600;">${item.sentiment}</span></td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        }
    }

    function getColor(sentiment) {
        if (sentiment === "Positive") return "#10b981";
        if (sentiment === "Negative") return "#ef4444";
        return "#f59e0b";
    }

    // Reuse global clearData from analytics if available, else inline:
    if (typeof window.clearData !== "function") {
        window.clearData = function () {
            if (confirm("Are you sure you want to clear the audit log?")) {
                localStorage.removeItem("coreLabelDB");
                localStorage.removeItem("coreLabelXP");
                db = [];
                userXP = 0;
                updateUserLevel();
                location.reload();
            }
        };
    }
}

// --- SETTINGS PAGE LOGIC ---
if (path.includes("settings.html")) {
    const resetBtn = document.getElementById("reset-xp-btn");
    const clearBtn = document.getElementById("clear-data-btn");

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            if (!confirm("Reset XP and level progress?")) return;

            userXP = 0;
            localStorage.setItem("coreLabelXP", userXP);
            updateUserLevel();
            showToast("XP has been reset.");
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            if (!confirm("Clear all labeled task history?")) return;

            localStorage.removeItem("coreLabelDB");
            db = [];
            showToast("All history cleared.");
        });
    }
}

// --- CONTACT FORM LOGIC (Features / Docs) ---
const contactForm = document.getElementById("contact-form");

if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const btn = document.getElementById("submit-btn");
        if (!btn) return;

        const originalText = btn.innerText;

        btn.innerText = "Sending...";
        btn.classList.add("btn-loading");

        setTimeout(() => {
            btn.innerText = "Message Sent!";
            btn.classList.remove("btn-loading");
            btn.style.backgroundColor = "#10b981";

            contactForm.reset();

            setTimeout(() => {
                btn.innerText = originalText;
                btn.style.backgroundColor = "";
            }, 3000);

            showToast("Support ticket created successfully.");
        }, 2000);
    });
}
