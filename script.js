
const newsInput = document.getElementById("newsInput");
const urlInput = document.getElementById("urlInput");
const analyzeBtn = document.getElementById("analyzeBtn");
const clearBtn = document.getElementById("clearBtn");
const loading = document.getElementById("loading");
const resultSection = document.getElementById("resultSection");

const resultStatus = document.getElementById("resultStatus");
const scoreElement = document.getElementById("score");
const resultSummary = document.getElementById("resultSummary");
const analysisList = document.getElementById("analysisList");
const scoreCircle = document.getElementById("scoreCircle");

const historyList = document.getElementById("historyList");
const charCount = document.getElementById("charCount");

let history = JSON.parse(localStorage.getItem("truthlensHistory") || "[]");

newsInput.addEventListener("input", () => {
    charCount.textContent = newsInput.value.length + " characters";
});

clearBtn.addEventListener("click", () => {
    newsInput.value = "";
    urlInput.value = "";
    charCount.textContent = "0 characters";
    resultSection.classList.add("hidden");
    newsInput.focus();
});

analyzeBtn.addEventListener("click", analyzeNews);

newsInput.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key === "Enter") {
        analyzeNews();
    }
});

function analyzeNews() {
    const text = newsInput.value.trim();
    const url = urlInput.value.trim();

    if (!text) {
        alert("Please enter a news headline or article.");
        newsInput.focus();
        return;
    }

    if (text.length < 15) {
        alert("Please enter more information for analysis.");
        return;
    }

    if (url) {
        try {
            const parsed = new URL(url);
            if (!["http:", "https:"].includes(parsed.protocol)) {
                throw new Error("Invalid protocol");
            }
        } catch {
            alert("Please enter a valid article URL.");
            return;
        }
    }

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyzing...";

    resultSection.classList.add("hidden");
    loading.classList.remove("hidden");

    setTimeout(() => {
        const result = performAnalysis(text, url);

        loading.classList.add("hidden");
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = "<span>◈</span> Analyze News";

        displayResult(result);
        saveHistory(text, result);
    }, 1200);
}

function performAnalysis(text, url) {

    const lowerText = text.toLowerCase();

    let risk = 0;
    const findings = [];

    // 1. Detect sensational language
    const sensationalWords = [
        "shocking", "unbelievable", "miracle",
        "secret", "explosive", "breaking",
        "guaranteed", "everyone must",
        "share immediately", "100% true",
        "they don't want you to know",
        "forward this message"
    ];

    const foundSensational = sensationalWords.filter(word =>
        lowerText.includes(word)
    );

    if (foundSensational.length > 0) {
        risk += Math.min(30, foundSensational.length * 10);

        findings.push(
            "Sensational or emotionally charged language detected: " +
            foundSensational.join(", ")
        );
    } else {
        findings.push("No listed sensational phrases were detected.");
    }

    // 2. Detect urgency and forwarding pressure
    const urgencyWords = [
        "urgent", "immediately", "forward",
        "share with everyone", "act now",
        "don't ignore"
    ];

    const foundUrgency = urgencyWords.filter(word =>
        lowerText.includes(word)
    );

    if (foundUrgency.length > 0) {
        risk += Math.min(20, foundUrgency.length * 8);

        findings.push(
            "Urgency or forwarding pressure detected."
        );
    } else {
        findings.push("No listed forwarding-pressure phrases detected.");
    }

    // 3. Detect unsupported certainty
    const certaintyWords = [
        "100%", "always works", "guaranteed cure",
        "definitely true", "zero risk"
    ];

    if (certaintyWords.some(word => lowerText.includes(word))) {
        risk += 15;
        findings.push("Strong certainty claims need independent verification.");
    } else {
        findings.push("No listed absolute-certainty phrases detected.");
    }

    // 4. Check article length
    if (text.length < 80) {
        risk += 10;
        findings.push("Limited context provided. More information is needed.");
    } else {
        findings.push("Sufficient text length for preliminary pattern analysis.");
    }

    // 5. Check URL presence
    if (!url) {
        findings.push("No article URL supplied for source checking.");
        risk += 10;
    } else {
        findings.push(
            "An article URL was supplied, but its publisher and contents have not been independently verified."
        );
    }

    // 6. Look for source attribution
    const sourceWords = [
        "according to", "reported by",
        "official statement", "research published",
        "government website", "study by"
    ];

    const hasAttribution = sourceWords.some(word =>
        lowerText.includes(word)
    );

    if (hasAttribution) {
        findings.push("Source attribution language was detected; the source itself remains unverified.");
    } else {
        risk += 10;
        findings.push("No listed source-attribution phrases were detected.");
    }

    risk = Math.min(100, risk);

    // This is a heuristic risk indicator, not a factual truth score.
    let status;
    let summary;

    if (risk >= 55) {
        status = "Potentially Misleading";
        summary = "Several warning signs were identified. Treat this content cautiously and verify its claims.";
    } else if (risk >= 30) {
        status = "Needs Verification";
        summary = "Some warning signs were detected. Check reliable sources before sharing.";
    } else if (risk >= 15) {
        status = "Unverified";
        summary = "Few warning signs were detected, but there is not enough evidence to confirm the claims.";
    } else {
        status = "No Major Warning Signs";
        summary = "The basic text checks found few warning signs. This does not mean the news is verified or true.";
    }

    return {
        status,
        score: 100 - risk,
        findings,
        summary,
        risk
    };
}

function displayResult(result) {

    resultStatus.textContent = result.status;
    scoreElement.textContent = result.score;

    resultSummary.textContent = result.summary;

    scoreCircle.style.borderColor =
        result.risk >= 55 ? "#ef5350" :
        result.risk >= 30 ? "#e6a23c" :
        "#20c5e8";

    scoreCircle.style.color = scoreCircle.style.borderColor;

    analysisList.innerHTML = "";

    result.findings.forEach(finding => {
        const li = document.createElement("li");
        li.textContent = "• " + finding;
        analysisList.appendChild(li);
    });

    resultSection.classList.remove("hidden");

    resultSection.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function saveHistory(text, result) {

    const item = {
        text: text.substring(0, 100),
        status: result.status,
        score: result.score,
        date: new Date().toLocaleString()
    };

    history.unshift(item);

    history = history.slice(0, 15);

    localStorage.setItem(
        "truthlensHistory",
        JSON.stringify(history)
    );

    renderHistory();
}

function renderHistory() {

    historyList.innerHTML = "";

    if (history.length === 0) {
        historyList.innerHTML =
            '<p class="empty-history">No analyses yet. Start by checking a news article.</p>';
        return;
    }

    history.forEach(item => {

        const div = document.createElement("div");
        div.className = "history-item";

        const details = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = item.text;

        const date = document.createElement("p");
        date.textContent = item.date;

        details.append(heading, date);

        const status = document.createElement("span");
        status.className = "history-status";
        status.textContent = item.status + " · " + item.score + "/100";

        div.append(details, status);

        historyList.appendChild(div);
    });
}

document.getElementById("clearHistory").addEventListener("click", () => {

    if (confirm("Are you sure you want to delete all analysis history?")) {
        history = [];
        localStorage.removeItem("truthlensHistory");
        renderHistory();
    }
});

// Dark and light theme
const themeToggle = document.getElementById("themeToggle");

themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("light");

    const isLight = document.body.classList.contains("light");

    themeToggle.textContent = isLight ? "☾" : "☀";

    localStorage.setItem("truthlensTheme", isLight ? "light" : "dark");
});

const savedTheme = localStorage.getItem("truthlensTheme");

if (savedTheme === "light") {
    document.body.classList.add("light");
    themeToggle.textContent = "☾";
}

renderHistory();
