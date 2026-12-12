const DATA_URL = "data/compton-2026.json";

const COLORS = {
  yes: "#0d746b",
  no: "#b63434",
  unknown: "#b77a1b",
  victims: "#171716",
  muted: "#64605a",
  line: "#ded8cc",
  paper: "#fffdfa",
};

const STATUS_LABELS = {
  yes: "Arrest reported",
  no: "No arrest report located",
  unknown: "No arrest report located",
};

let currentData = null;

function fmtDate(value) {
  if (!value) return "Unknown";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtTableDate(value) {
  if (!value) return "Unknown";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function fmtMonth(value) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "short",
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function statusClass(status) {
  return status === "yes" ? "yes" : "unknown";
}

function statusLabel(status) {
  return STATUS_LABELS[status] || STATUS_LABELS.unknown;
}

function arrestDetail(victim) {
  const dateLine =
    victim.arrestMade === "yes"
      ? victim.arrestDate
        ? `Arrest date: ${fmtDate(victim.arrestDate)}`
        : "Arrest date not yet pinned down"
      : victim.arrestMade === "no"
        ? "Authority reported no arrest as of cited date; later status unconfirmed"
        : victim.arrestEvidenceState === "no_report_located"
          ? "No public arrest report located in the documented search; no absence of arrest established"
          : victim.arrestEvidenceState === "records_unavailable"
            ? "Relevant records unavailable"
            : victim.arrestEvidenceState === "conflicting"
              ? "Conflicting public evidence requires review"
              : "Public arrest status not recently checked";
  const sourceLabel = victim.arrestSourcePublisher
    ? `Source: ${victim.arrestSourcePublisher}`
    : victim.arrestSourceTitle
      ? "Source"
      : "";
  const sourceUrl = safeUrl(victim.arrestSourceUrl);
  const sourceLine = sourceUrl
    ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sourceLabel || "Source")}</a>`
    : sourceLabel
      ? escapeHtml(sourceLabel)
      : "";
  return [escapeHtml(dateLine), sourceLine, victim.arrestSourceDate ? `Source dated ${escapeHtml(victim.arrestSourceDate)}` : "", victim.lastVerifiedDate ? `Checked ${escapeHtml(victim.lastVerifiedDate)}: victim-name searches, LASD releases and local news; later developments may be missing. Next manual review target: Dec 26, 2026` : "Status not recently checked"].filter(Boolean).join(" · ");
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function renderSummary(data) {
  const s = data.summary;
  setText("heroRate", s.arrestReportedVictims);
  setText("heroBasis", `${s.arrestReportedVictims} of ${s.victims} tracked victims · ${data.metadata.coverageComplete ? "reviewed cohort" : "incomplete coverage"}`);
  setText("coverageSummary", `${s.victims} reviewed victims through ${fmtDate(data.metadata.lastChecked)}. Citywide total and arrest percentage are not established.`);
  setText("metricVictims", s.victims);
  setText("metricIncidents", s.incidents);
  setText("metricArrests", s.arrestReportedVictims);
  setText("metricCharges", s.chargeReportedVictims);
  setText("metricUnresolved", s.noPublicArrestVictims + s.unknownArrestStatusVictims);
  setText(
    "scopeNote",
    data.metadata.scopeNote,
  );
  setText("lastChecked", data.metadata.lastChecked || "unknown");
  const c = data.metadata.coverage;
  if (c) {
    document.getElementById("coverageDetails").innerHTML = `<p><strong>${s.victims} retained victim records; ${escapeHtml(c.candidates)} unresolved lead groups.</strong> Incident search window: ${escapeHtml(c.periodStart)} through ${escapeHtml(c.periodEnd)}. Research cutoff: ${escapeHtml(c.researchCutoff)} (America/Los_Angeles).</p><p>${escapeHtml(c.assessment)}</p><p>Last completed systematic inventory pass: ${escapeHtml(c.lastCompletedPass || "None")}. ${escapeHtml(c.checkpointNote)}</p><p>${escapeHtml(c.geographyNote)}</p><h3>Sources searched and access limits</h3><ul>${c.sourceSearches.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul><h3>Known gaps</h3><ul>${c.gaps.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`;
  }
}

function svg(width, height, inner) {
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Counts of retained records only; incomplete coverage. Values are available in the victim table.">${inner}</svg>`;
}

function linePath(points) {
  return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
}

function renderCumulativeChart(data) {
  const rows = data.cumulative;
  if (!rows.length) {
    document.getElementById("cumulativeChart").innerHTML = `<div class="empty-state">No victim records to chart.</div>`;
    return;
  }
  const width = 780;
  const height = 385;
  const pad = { top: 54, right: 28, bottom: 48, left: 44 };
  const dates = rows.map((r) => new Date(`${r.date}T00:00:00`));
  const minDate = new Date(`${data.metadata.year}-01-01T00:00:00`);
  const maxDate = new Date(`${data.metadata.lastChecked}T00:00:00`);
  const maxY = Math.max(...rows.map((r) => r.victims), 1);
  const span = Math.max(maxDate - minDate, 1);
  const x = (date) => pad.left + ((date - minDate) / span) * (width - pad.left - pad.right);
  const y = (value) => height - pad.bottom - (value / maxY) * (height - pad.top - pad.bottom);
  const victimPoints = rows.map((r) => ({ x: x(new Date(`${r.date}T00:00:00`)), y: y(r.victims) }));
  const arrestPoints = rows.map((r) => ({
    x: x(new Date(`${r.date}T00:00:00`)),
    y: y(r.arrestReportedVictims),
  }));
  const ticks = [0, Math.ceil(maxY / 2), maxY];
  const monthLabels = data.byMonth.filter(r => r.month <= data.metadata.lastChecked.slice(0, 7)).map(r => r.month);

  const grid = ticks
    .map(
      (tick) =>
        `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}" stroke="${COLORS.line}" />
         <text x="${pad.left - 10}" y="${y(tick) + 4}" text-anchor="end" class="axis">${tick}</text>`,
    )
    .join("");

  const labels = monthLabels
    .map((m) => {
      const lx = x(new Date(`${m}-01T00:00:00`));
      return `<text x="${lx}" y="${height - 18}" text-anchor="middle" class="axis">${fmtMonth(m)}</text>`;
    })
    .join("");

  const points = rows
    .map((r) => {
      const cx = x(new Date(`${r.date}T00:00:00`));
      return `<circle cx="${cx}" cy="${y(r.victims)}" r="3.2" fill="${COLORS.victims}" />`;
    })
    .join("");

  document.getElementById("cumulativeChart").innerHTML = svg(
    width,
    height,
    `<g aria-label="Legend">
       <line x1="${pad.left}" x2="${pad.left + 34}" y1="20" y2="20" stroke="${COLORS.victims}" stroke-width="4" />
       <text x="${pad.left + 44}" y="24" class="chart-label">Total homicide victims tracked</text>
       <line x1="${pad.left + 260}" x2="${pad.left + 294}" y1="20" y2="20" stroke="${COLORS.yes}" stroke-width="4" />
       <text x="${pad.left + 304}" y="24" class="chart-label">Victims with public arrest reported</text>
     </g>
     ${grid}
     <path d="${linePath(victimPoints)}" fill="none" stroke="${COLORS.victims}" stroke-width="4" />
     <path d="${linePath(arrestPoints)}" fill="none" stroke="${COLORS.yes}" stroke-width="4" />
     ${points}
     ${labels}`,
  );
}

function renderStatusChart(data) {
  const values = [
    { key: "yes", value: data.statusCounts.yes || 0 },
    { key: "unknown", value: (data.statusCounts.no || 0) + (data.statusCounts.unknown || 0) },
  ];
  const total = values.reduce((sum, d) => sum + d.value, 0);
  const width = 360;
  const height = 245;
  let x = 20;
  const barY = 74;
  const barH = 38;
  const barW = width - 40;
  const segments = values
    .map((d) => {
      const w = total ? (d.value / total) * barW : 0;
      const out = `<rect x="${x}" y="${barY}" width="${w}" height="${barH}" fill="${COLORS[d.key]}" />`;
      x += w;
      return out;
    })
    .join("");
  const legend = values
    .map((d, i) => {
      const y = 145 + i * 28;
      return `<rect x="22" y="${y - 12}" width="14" height="14" fill="${COLORS[d.key]}" />
              <text x="44" y="${y}" class="chart-label">${statusLabel(d.key)}: ${d.value}</text>`;
    })
    .join("");

  document.getElementById("statusChart").innerHTML = svg(
    width,
    height,
    `<text x="20" y="34" font-size="32" font-weight="800" fill="${COLORS.victims}">${data.summary.arrestReportedVictims} tracked</text>
     <text x="20" y="56" class="chart-label">victims with a sourced arrest</text>
     ${segments}
     ${legend}`,
  );
}

function renderMonthlyChart(data) {
  const rows = data.byMonth.filter(r => r.total > 0);
  const width = 360;
  const height = 245;
  const pad = { top: 18, right: 16, bottom: 34, left: 34 };
  const max = Math.max(...rows.map((r) => r.total), 1);
  const gap = 14;
  const barW = (width - pad.left - pad.right - gap * (rows.length - 1)) / rows.length;
  const y = (value) => height - pad.bottom - (value / max) * (height - pad.top - pad.bottom);
  const bars = rows
    .map((row, i) => {
      const bx = pad.left + i * (barW + gap);
      let currentY = height - pad.bottom;
      const pieces = ["yes", "unknown"]
        .map((key) => {
          const h = ((key === "unknown" ? (row.no || 0) + (row.unknown || 0) : (row[key] || 0)) / max) * (height - pad.top - pad.bottom);
          currentY -= h;
          return `<rect x="${bx}" y="${currentY}" width="${barW}" height="${h}" fill="${COLORS[key]}" />`;
        })
        .join("");
      return `${pieces}
        <text x="${bx + barW / 2}" y="${height - 12}" text-anchor="middle" class="axis">${fmtMonth(row.month)}</text>
        <text x="${bx + barW / 2}" y="${y(row.total) - 6}" text-anchor="middle" class="axis">${row.total}</text>`;
    })
    .join("");

  document.getElementById("monthlyChart").innerHTML = svg(
    width,
    height,
    `<line x1="${pad.left}" x2="${width - pad.right}" y1="${height - pad.bottom}" y2="${height - pad.bottom}" stroke="${COLORS.line}" />
     ${bars}`,
  );
}

function renderVictims(data, filter = "") {
  const needle = filter.trim().toLowerCase();
  const searchableFields = (victim) =>
    [
      victim.name,
      victim.location,
      victim.neighborhood,
      victim.method,
      victim.caseNumber,
      victim.arrestMade,
      statusLabel(victim.arrestMade),
      victim.clearanceStatus,
      victim.publicChargeSummary,
      victim.circumstancesSummary,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  const rows = data.victims.filter((victim) => searchableFields(victim).includes(needle));
  document.getElementById("victimRows").innerHTML = rows
    .map((victim) => {
      const race = victim.raceEthnicity ? `<div class="subtext">${escapeHtml(victim.raceEthnicity)}</div>` : "";
      return `<tr>
        <td>${fmtTableDate(victim.incidentDate)}<div class="subtext">${escapeHtml(victim.incidentTime || "")}</div></td>
        <td><div class="name">${escapeHtml(victim.name)}</div><div class="subtext">${escapeHtml([victim.age, victim.gender].filter(Boolean).join(", "))}</div>${race}</td>
        <td class="location-cell">${escapeHtml(victim.location)}<div class="subtext">${escapeHtml(victim.neighborhood || victim.method || "")}</div></td>
        <td>${escapeHtml(victim.caseNumber || "unknown")}</td>
        <td><span class="pill ${statusClass(victim.arrestMade)}">${statusLabel(victim.arrestMade)}</span><div class="microtext">${`Checked: ${escapeHtml(fmtDate(victim.lastVerifiedDate))}`}</div><details class="case-details"><summary>Source &amp; verification</summary><div class="microtext">${arrestDetail(victim)}</div></details></td>
        <td>${escapeHtml(victim.publicChargeSummary || "Status pending")}${safeUrl(victim.chargeSourceUrl) ? `<div class="microtext"><a href="${escapeHtml(safeUrl(victim.chargeSourceUrl))}">Charge source · ${escapeHtml(victim.chargeSourceDate)}</a></div>` : ""}<details class="case-details"><summary>Clearance &amp; outcome</summary><div class="microtext">${escapeHtml(`Official clearance: ${victim.clearanceStatus}. Court outcome: ${victim.courtOutcome}.`)}</div></details></td>
        <td>${escapeHtml(victim.circumstancesSummary || "Summary pending.")}<details class="case-details"><summary>Sources &amp; case history</summary><p class="microtext"><a href="${escapeHtml(safeUrl(victim.sourceUrl))}">${escapeHtml(victim.sourceTitle)} · ${escapeHtml(victim.sourceDate)}</a></p>${(data.caseEvents || []).filter(e => e.victimId === victim.victimId).map(e => `<p class="microtext"><strong>${escapeHtml(e.eventDate || "Date not established")}</strong>: ${escapeHtml(e.summary)} <a href="${escapeHtml(safeUrl(e.sourceUrl))}">Event source (${escapeHtml(e.sourceDate)})</a></p>`).join("")}</details></td>
      </tr>`;
    })
    .join("") || `<tr><td colspan="7">No matching victim records.</td></tr>`;
}

function renderCountReports(data) {
  const reports = data.countReports.slice(-4).reverse();
  if (!reports.length) { document.getElementById("countReports").innerHTML = `<div class="empty-state">No comparable city-only 2026 count checkpoint verified yet. Backfill and reconciliation are pending.</div>`; return; }
  document.getElementById("countReports").innerHTML = reports
    .map(
      (report) => {
        const publisher = escapeHtml(report.publisher);
        const reportUrl = safeUrl(report.url);
        const publisherLink = reportUrl
          ? `<a href="${escapeHtml(reportUrl)}" target="_blank" rel="noopener noreferrer">${publisher}</a>`
          : publisher;
        const comparison = report.unit === "victims"
          ? `comparable tracker count: ${report.trackerVictimCount}`
          : "context only; count unit not confirmed";
        return `<div class="count-item">
          <strong>${report.reportedTotal} reported through ${fmtDate(report.periodEnd)}</strong>
          <span>${publisherLink} · ${comparison}</span>
          <div class="subtext">${escapeHtml(report.discrepancy)}</div>
        </div>`;
      },
    )
    .join("");
}

function render(data) {
  currentData = data;
  renderSummary(data);
  renderCumulativeChart(data);
  renderStatusChart(data);
  renderMonthlyChart(data);
  renderVictims(data);
  renderCountReports(data);
}

async function init() {
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error(`Failed to load ${DATA_URL}`);
  const data = await response.json();
  render(data);
  document.getElementById("caseFilter").addEventListener("input", (event) => {
    renderVictims(currentData, event.target.value);
  });
}

init().catch((error) => {
  document.body.innerHTML = `<main class="error"><h1>Data failed to load</h1><p>${escapeHtml(error.message)}</p></main>`;
});
