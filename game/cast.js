// Everyone in the building, drawn as SVG. Moods swap the face; CSS moves the rest.
const INK = "#20124d";
const line = `stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"`;

function eye(x, y, r, mood, side) {
  const white = `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line}/>`;
  const pupil = (dy = 0, s = 0.46) => `<g class="pupil"><circle cx="${x}" cy="${y + dy}" r="${r * s}" fill="${INK}"/><circle cx="${x + r * 0.16}" cy="${y + dy - r * 0.16}" r="${r * 0.15}" fill="#fff"/></g>`;
  if (mood === "happy") return `<path d="M${x - r} ${y + r * 0.3}Q${x} ${y - r * 1.2} ${x + r} ${y + r * 0.3}" fill="none" ${line} stroke-width="11"/>`;
  if (mood === "fooled") return `${white}<g class="spin" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y}a${r * 0.2} ${r * 0.2} 0 0 1 ${r * 0.4} 0a${r * 0.4} ${r * 0.4} 0 0 1 -${r * 0.8} 0a${r * 0.58} ${r * 0.58} 0 0 1 ${r * 1.12} -${r * 0.1}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></g>`;
  if (mood === "suspicious") return `${white}${pupil(r * 0.25)}<path d="M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z" fill="var(--skin)" ${line}/>`;
  if (mood === "angry") return `${white}${pupil(r * 0.1)}<path d="M${x - r - 6} ${y - r * (side < 0 ? 1.15 : 0.35)}L${x + r + 6} ${y - r * (side < 0 ? 0.35 : 1.15)}" ${line} stroke-width="15"/>`;
  return `<g class="blink" style="transform-origin:${x}px ${y}px">${white}${pupil(mood === "reading" ? r * 0.4 : 0)}</g>`;
}

function mouth(x, y, w, mood) {
  const h = w * 0.55;
  if (mood === "eat") return `<ellipse cx="${x}" cy="${y + 6}" rx="${w * 0.62}" ry="${w * 0.5}" fill="${INK}" ${line}/><ellipse cx="${x}" cy="${y + w * 0.3}" rx="${w * 0.36}" ry="${w * 0.16}" fill="#ff4b3e"/>`;
  if (mood === "happy" || mood === "fooled") return `<path d="M${x - w / 2} ${y - 6}H${x + w / 2}A${w / 2} ${h} 0 0 1 ${x - w / 2} ${y - 6}Z" fill="${INK}" ${line}/><path d="M${x - w * 0.24} ${y + h * 0.55}Q${x} ${y + h * 0.15} ${x + w * 0.24} ${y + h * 0.55}Q${x} ${y + h * 0.95} ${x - w * 0.24} ${y + h * 0.55}Z" fill="#ff4b3e"/>`;
  if (mood === "reading") return `<circle cx="${x}" cy="${y + 2}" r="${w * 0.15}" fill="${INK}" ${line}/>`;
  if (mood === "suspicious") return `<path d="M${x - w * 0.36} ${y + 6}Q${x - w * 0.1} ${y - 10} ${x + w * 0.06} ${y + 2}T${x + w * 0.4} ${y - 6}" fill="none" ${line}/>`;
  if (mood === "angry") return `<path d="M${x - w * 0.42} ${y + 14}Q${x} ${y - 20} ${x + w * 0.42} ${y + 14}" fill="none" ${line}/>`;
  return `<path d="M${x - w * 0.38} ${y - 2}Q${x} ${y + 20} ${x + w * 0.38} ${y - 2}" fill="none" ${line}/>`;
}

const svg = (id, mood, body) => `<svg viewBox="0 0 400 420" class="who who-${id}" data-mood="${mood}" aria-hidden="true">${body}</svg>`;

const CAST = {
  // A mailbox. The flag goes up when Pip is pleased.
  intern: (m) => svg("intern", m, `
    <path d="M150 360v44M250 360v44" ${line} stroke-width="16"/>
    <g class="flag"><path d="M330 236V120" ${line} stroke-width="14"/><path d="M330 116h54v42h-54z" fill="#ff4b3e" ${line}/></g>
    <path d="M70 368V178a130 130 0 0 1 260 0v190z" fill="#ffd12b" ${line}/>
    <path d="M100 336V184a100 100 0 0 1 36-76" fill="none" stroke="#fff3b0" stroke-width="13" stroke-linecap="round"/>
    <path d="M112 78Q200 6 288 78L300 98Q200 52 100 98Z" fill="#3b6bff" ${line}/><path d="M92 100Q200 50 308 100Q200 88 92 100Z" fill="${INK}" ${line}/>
    ${eye(150, 172, 34, m, -1)}${eye(250, 172, 34, m, 1)}
    <circle cx="112" cy="222" r="16" fill="#ff9838"/><circle cx="288" cy="222" r="16" fill="#ff9838"/>
    ${mouth(200, 240, 100, m)}
    <g transform="rotate(-5 200 330)"><rect x="142" y="306" width="116" height="46" rx="9" fill="#fff" ${line} stroke-width="7"/><text x="200" y="338" text-anchor="middle" font-family="Chango" font-size="25" fill="${INK}">Pip</text></g>`),

  // A filing cabinet. The bottom drawer slides out when Dolores approves you.
  clerk: (m) => svg("clerk", m, `
    <path d="M104 396v12M296 396v12" ${line} stroke-width="20"/>
    <circle cx="200" cy="40" r="32" fill="#f1edff" ${line}/><path d="M118 92Q120 46 200 46T282 92Z" fill="#f1edff" ${line}/>
    <path d="M150 20l100 40" stroke="#ffd12b" stroke-width="13" stroke-linecap="round"/><path d="M150 20l100 40" fill="none" stroke="${INK}" stroke-width="3"/>
    <rect x="66" y="84" width="268" height="312" rx="20" fill="#a78bff" ${line}/>
    <rect x="86" y="104" width="228" height="164" rx="12" fill="#bba6ff" ${line} stroke-width="6"/>
    ${eye(152, 168, 30, m, -1)}${eye(248, 168, 30, m, 1)}
    <g fill="none" stroke="#ff4b3e" stroke-width="11" stroke-linecap="round"><circle cx="152" cy="168" r="38"/><circle cx="248" cy="168" r="38"/><path d="M190 164q10-8 20 0"/></g><path d="M116 158L92 126l44 8zM284 158l24-32-44 8z" fill="#ff4b3e" stroke="#ff4b3e" stroke-width="6" stroke-linejoin="round"/>
    <path d="M100 150q-28 70 8 118M300 150q28 70-8 118" fill="none" stroke="#ffd12b" stroke-width="6" stroke-dasharray="1 12" stroke-linecap="round"/>
    ${mouth(200, 228, 82, m)}
    <g class="drawer"><path class="paper" d="M118 296l14-34h138l12 34z" fill="#fff" ${line} stroke-width="6"/><rect x="82" y="286" width="236" height="92" rx="12" fill="#8f6ff5" ${line}/><rect x="152" y="302" width="96" height="30" rx="5" fill="#fff" ${line} stroke-width="5"/><path d="M168 354h64" ${line} stroke-width="13"/></g>`),

  // A padlock. The shackle pops when Brick slips up.
  chief: (m) => svg("chief", m, `
    <path class="shackle" d="M118 190V122a82 82 0 0 1 164 0v68" fill="none" stroke="${INK}" stroke-width="50" stroke-linecap="butt"/>
    <path class="shackle" d="M118 194V122a82 82 0 0 1 164 0v72" fill="none" stroke="#dfe6ff" stroke-width="31"/>
    <path d="M128 384v22M272 384v22" ${line} stroke-width="26"/>
    <rect x="42" y="168" width="316" height="222" rx="56" fill="#3b6bff" ${line}/>
    <path d="M70 244q4-46 46-50" fill="none" stroke="#a9c0ff" stroke-width="13" stroke-linecap="round"/>
    ${eye(140, 236, 29, m, -1)}${eye(260, 236, 29, m, 1)}
    ${m === "angry" ? "" : `<path class="brow" d="M100 194q36-20 74 2M226 196q38-22 74-2" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>`}
    <circle cx="200" cy="258" r="14" fill="${INK}"/><path d="M200 260l-12 32h24z" fill="${INK}"/>
    ${mouth(200, 336, 84, m)}
    <path class="tache" d="M200 296q-26-20-58-4t-54-2q8 38 50 38t62-22q20 22 62 22t50-38q-22 18-54 2t-58 4z" fill="#ff9838" ${line} stroke-width="7"/>
    <g transform="translate(312 340)"><path d="M0-24l7 15 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2z" fill="#ffd12b" ${line} stroke-width="6"/></g>`),

  // Hollow on purpose: you can see straight through Echo.
  nobody: (m) => svg("nobody", m, `
    <g class="ghost"><path d="M64 366V196a136 136 0 0 1 272 0v170q-22 30-45 0t-45 0-46 0-46 0-45 0-45 0z" fill="#fff" fill-opacity=".2" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>
    <path d="M100 262v-62a100 100 0 0 1 44-82" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".75"/>
    ${eye(152, 192, 32, m, -1)}${eye(248, 192, 32, m, 1)}
    <circle cx="112" cy="240" r="15" fill="#ff8fb8" opacity=".85"/><circle cx="288" cy="240" r="15" fill="#ff8fb8" opacity=".85"/>${mouth(200, 256, 80, m)}</g>`),
};

export const guard = (id, mood = "idle") => CAST[id](mood);

let uid = 0;
/** The player: an envelope in a burglar's mask. */
export function envelope({ mask = true, happy = false } = {}) {
  const id = `air${uid++}`;
  return `<svg viewBox="0 0 220 160" class="env" aria-hidden="true"><defs><pattern id="${id}" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)"><path fill="#fff" d="M0 0h48v48H0z"/><path fill="#ff4b3e" d="M0 0h14v48H0z"/><path fill="#3b6bff" d="M24 0h14v48H24z"/></pattern></defs>
    <rect x="8" y="10" width="204" height="140" rx="14" fill="url(#${id})" stroke="${INK}" stroke-width="8"/><rect x="24" y="26" width="172" height="108" rx="5" fill="#fff"/>
    <path d="M24 30l86 62 86-62" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
    ${mask ? `<path d="M34 62q38-22 76-2 38-20 76 2-4 38-40 38-22 0-36-20-14 20-36 20-36 0-40-38z" fill="${INK}"/><ellipse cx="74" cy="78" rx="17" ry="13" fill="#fff"/><ellipse cx="146" cy="78" rx="17" ry="13" fill="#fff"/><g class="pupil"><circle cx="76" cy="79" r="7" fill="${INK}"/><circle cx="148" cy="79" r="7" fill="${INK}"/></g><path d="${happy ? "M88 112q22 22 44 0" : "M96 116q14 10 28 0"}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` : ""}</svg>`;
}

export const gate = `<svg viewBox="0 0 200 300" aria-hidden="true"><path d="M22 292V96a78 78 0 0 1 156 0v196h-34V98a44 44 0 0 0-88 0v194z" fill="#fff" ${line} stroke-width="8"/><path class="beam" d="M60 104h80v184H60z" fill="#ffd12b"/><path d="M22 292h34M144 292h34" ${line} stroke-width="8"/><g class="lamp"><circle cx="100" cy="18" r="13" fill="#4fe0a4" ${line} stroke-width="7"/></g><path d="M26 210h28M26 244h28M146 210h28M146 244h28" stroke="#3b6bff" stroke-width="13"/></svg>`;
