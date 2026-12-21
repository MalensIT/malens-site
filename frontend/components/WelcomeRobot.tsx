"use client";

import { useEffect, useState } from "react";

export default function WelcomeRobot() {
  const [visible, setVisible] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    try {
      if (!window.sessionStorage.getItem("malens-welcome-seen")) {
        const reveal = window.setTimeout(() => setVisible(true), 420);
        return () => window.clearTimeout(reveal);
      }
    } catch {
      const reveal = window.setTimeout(() => setVisible(true), 420);
      return () => window.clearTimeout(reveal);
    }
  }, []);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        try {
          window.sessionStorage.setItem("malens-welcome-seen", "1");
        } catch {
          // Ignore unavailable browser storage.
        }
        setVisible(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible]);

  function dismiss() {
    try {
      window.sessionStorage.setItem("malens-welcome-seen", "1");
    } catch {
      // The welcome experience still works when browser storage is unavailable.
    }
    setVisible(false);
  }

  if (!visible) return null;

  const date = now
    ? new Intl.DateTimeFormat("en-NG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Lagos",
      }).format(now)
    : "Welcome to a healthier tomorrow";
  const time = now
    ? new Intl.DateTimeFormat("en-NG", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone: "Africa/Lagos",
      }).format(now)
    : "--:--:--";

  return (
    <div className="malens-welcome-backdrop" role="presentation">
      <section
        className="malens-welcome-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="malens-welcome-title"
        aria-describedby="malens-welcome-description"
      >
        <button className="malens-welcome-close" onClick={dismiss} aria-label="Close welcome message">
          ×
        </button>
        <div className="malens-welcome-glow" aria-hidden="true" />
        <div className="malens-welcome-copy">
          <div className="malens-welcome-kicker"><span /> YOUR HEALTH, OUR PRIORITY</div>
          <p className="malens-welcome-hello">Hello there!</p>
          <h2 id="malens-welcome-title">Welcome to <em>Malens.</em></h2>
          <p id="malens-welcome-description" className="malens-welcome-description">
            Where expertise meets compassionate care. We&apos;re delighted you&apos;re here.
          </p>
          <div className="malens-welcome-clock" aria-live="off">
            <div className="malens-clock-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></svg>
            </div>
            <div>
              <strong>{time}</strong>
              <span>{date} · Lagos, Nigeria</span>
            </div>
          </div>
          <button className="malens-welcome-enter" onClick={dismiss}>
            Explore Malens <span aria-hidden="true">↗</span>
          </button>
          <p className="malens-welcome-footnote">DIAGNOSTIC AND HEALTHCARE SERVICES LIMITED</p>
        </div>

        <div className="malens-robot-stage" aria-hidden="true">
          <div className="malens-orbit malens-orbit-one" />
          <div className="malens-orbit malens-orbit-two" />
          <div className="malens-spark malens-spark-one">✦</div>
          <div className="malens-spark malens-spark-two">✧</div>
          <div className="malens-robot-shadow" />
          <svg className="malens-robot" viewBox="0 0 360 430" role="img">
            <defs>
              <linearGradient id="robotMetal" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#dfe5f4" />
              </linearGradient>
              <linearGradient id="robotCoat" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#e8edf7" />
              </linearGradient>
              <linearGradient id="robotBlue" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="#4542a0" />
                <stop offset="1" stopColor="#22215d" />
              </linearGradient>
            </defs>
            <ellipse cx="180" cy="398" rx="92" ry="14" fill="#16164d" opacity=".12" />
            <g className="robot-float">
              <path d="M180 48V29" stroke="#c6d0e8" strokeWidth="7" strokeLinecap="round" />
              <circle className="robot-antenna" cx="180" cy="22" r="10" fill="#d92e3a" />
              <path d="M108 125Q91 125 86 143L68 218Q64 235 80 240L96 244L122 169" fill="url(#robotMetal)" stroke="#b9c5dd" strokeWidth="4" />
              <path d="M252 125Q269 125 274 143L292 218Q296 235 280 240L264 244L238 169" fill="url(#robotMetal)" stroke="#b9c5dd" strokeWidth="4" />
              <g className="robot-wave">
                <path d="M282 220L297 177Q301 166 311 170L318 174Q325 179 320 190L306 236Q300 251 285 245L273 240" fill="url(#robotMetal)" stroke="#b9c5dd" strokeWidth="4" />
                <path d="M304 171L307 154M314 174L322 159M296 173L293 157" stroke="#b9c5dd" strokeWidth="6" strokeLinecap="round" />
              </g>
              <rect x="100" y="50" width="160" height="126" rx="43" fill="url(#robotMetal)" stroke="#b9c5dd" strokeWidth="5" />
              <rect x="115" y="68" width="130" height="91" rx="30" fill="url(#robotBlue)" />
              <ellipse cx="151" cy="111" rx="8" ry="12" fill="#fff" className="robot-eye" />
              <ellipse cx="209" cy="111" rx="8" ry="12" fill="#fff" className="robot-eye" />
              <path d="M159 137Q180 153 201 137" fill="none" stroke="#ff9a9d" strokeWidth="5" strokeLinecap="round" />
              <circle cx="100" cy="112" r="12" fill="#dfe5f4" stroke="#b9c5dd" strokeWidth="4" />
              <circle cx="260" cy="112" r="12" fill="#dfe5f4" stroke="#b9c5dd" strokeWidth="4" />
              <path d="M118 183Q180 165 242 183L270 331Q274 351 252 355H108Q86 351 90 331Z" fill="url(#robotCoat)" stroke="#c7d0e2" strokeWidth="4" />
              <path d="M151 177L180 222L209 177" fill="#f7f8fc" stroke="#d4dbea" strokeWidth="3" />
              <path d="M180 222V346" stroke="#c8d1e3" strokeWidth="3" />
              <path d="M130 210L155 239L139 318L104 334L92 274Z" fill="#fff" stroke="#d4dbea" strokeWidth="3" />
              <path d="M230 210L205 239L221 318L256 334L268 274Z" fill="#fff" stroke="#d4dbea" strokeWidth="3" />
              <path d="M139 244Q120 237 112 252L108 289Q109 301 122 302L144 298" fill="#fff" stroke="#c7d0e2" strokeWidth="3" />
              <path d="M221 244Q240 237 248 252L252 289Q251 301 238 302L216 298" fill="#fff" stroke="#c7d0e2" strokeWidth="3" />
              <rect x="132" y="276" width="37" height="45" rx="5" fill="#e9edf7" stroke="#c7d0e2" strokeWidth="3" />
              <path d="M139 286H162M139 295H158" stroke="#aab6d0" strokeWidth="3" strokeLinecap="round" />
              <path d="M180 230C202 242 207 267 194 281C183 293 163 280 168 265C172 254 188 257 189 270" fill="none" stroke="#29276c" strokeWidth="5" strokeLinecap="round" />
              <circle cx="189" cy="270" r="7" fill="#d92e3a" />
              <path d="M165 346L160 374Q180 389 200 374L195 346" fill="#dce3f1" stroke="#b9c5dd" strokeWidth="4" />
              <rect x="132" y="368" width="42" height="24" rx="11" fill="url(#robotBlue)" />
              <rect x="186" y="368" width="42" height="24" rx="11" fill="url(#robotBlue)" />
              <path d="M111 198L124 214M249 198L236 214" stroke="#d4dbea" strokeWidth="4" strokeLinecap="round" />
              <circle cx="180" cy="245" r="8" fill="#d92e3a" />
            </g>
          </svg>
          <div className="malens-robot-caption"><span className="malens-status-dot" /> YOUR FRIENDLY HEALTHCARE GUIDE</div>
        </div>
      </section>

      <style jsx global>{`
        .malens-welcome-backdrop{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:22px;background:rgba(12,13,43,.78);backdrop-filter:blur(13px);animation:malens-backdrop-in .45s ease both}
        .malens-welcome-card{position:relative;isolation:isolate;display:grid;grid-template-columns:1.04fr .96fr;align-items:center;width:min(980px,100%);min-height:560px;overflow:hidden;border:1px solid rgba(255,255,255,.7);border-radius:26px;background:linear-gradient(125deg,#fff 0%,#f7f8fd 58%,#eceef9 100%);box-shadow:0 40px 120px rgba(5,6,35,.38);animation:malens-card-in .72s cubic-bezier(.2,.8,.2,1) both}
        .malens-welcome-glow{position:absolute;z-index:-1;right:-130px;top:-180px;width:530px;height:530px;border-radius:50%;background:radial-gradient(circle,rgba(201,42,50,.12),rgba(41,39,108,.08) 45%,transparent 70%)}
        .malens-welcome-copy{position:relative;z-index:2;padding:66px 0 58px 66px}
        .malens-welcome-kicker{display:flex;align-items:center;gap:9px;color:#777894;font-size:10px;font-weight:800;letter-spacing:.17em}
        .malens-welcome-kicker span{width:7px;height:7px;border-radius:50%;background:#c92a32;box-shadow:0 0 0 5px rgba(201,42,50,.1)}
        .malens-welcome-hello{margin:36px 0 8px;color:#c92a32;font-size:clamp(1.2rem,2.2vw,1.55rem);font-weight:700;animation:malens-text-in .6s .22s both}
        .malens-welcome-copy h2{max-width:440px;margin:0;color:#1b1a4a;font:800 clamp(2.6rem,5vw,4.3rem)/1.04 "Manrope","DM Sans",sans-serif;letter-spacing:-.065em;animation:malens-text-in .65s .34s both}
        .malens-welcome-copy h2 em{color:#c92a32;font-style:normal}
        .malens-welcome-description{max-width:390px;margin:19px 0 26px;color:#666783;font-size:1.02rem;line-height:1.7;animation:malens-text-in .65s .46s both}
        .malens-welcome-clock{display:flex;align-items:center;gap:13px;width:fit-content;max-width:100%;padding:13px 16px;border:1px solid #e0e2ef;border-radius:12px;background:rgba(255,255,255,.78);box-shadow:0 12px 28px rgba(34,35,91,.06);animation:malens-text-in .65s .56s both}
        .malens-clock-icon{display:grid;width:39px;height:39px;flex:none;place-items:center;border-radius:10px;background:#f0f1fa;color:#29276c}
        .malens-clock-icon svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
        .malens-welcome-clock strong,.malens-welcome-clock span{display:block}
        .malens-welcome-clock strong{color:#1b1a4a;font:800 1.13rem/1.3 "Manrope","DM Sans",sans-serif;font-variant-numeric:tabular-nums}
        .malens-welcome-clock span{margin-top:2px;color:#777894;font-size:.75rem;line-height:1.4}
        .malens-welcome-enter{display:inline-flex;align-items:center;gap:20px;margin-top:25px;padding:14px 19px;border:0;border-radius:7px;background:#c92a32;color:#fff;font:700 .94rem "DM Sans",sans-serif;cursor:pointer;box-shadow:0 12px 25px rgba(201,42,50,.22);transition:transform .2s,background .2s,box-shadow .2s;animation:malens-text-in .65s .66s both}
        .malens-welcome-enter:hover{transform:translateY(-2px);background:#a91f26;box-shadow:0 16px 30px rgba(201,42,50,.3)}
        .malens-welcome-enter span{font-size:1.2rem}
        .malens-welcome-footnote{margin-top:30px;color:#9697ac;font-size:9px;font-weight:800;letter-spacing:.14em}
        .malens-welcome-close{position:absolute;z-index:5;top:18px;right:18px;display:grid;width:38px;height:38px;place-items:center;border:1px solid #e1e3ee;border-radius:50%;background:rgba(255,255,255,.75);color:#4d4e70;font-size:25px;line-height:1;cursor:pointer;transition:background .2s,transform .2s}
        .malens-welcome-close:hover{transform:rotate(90deg);background:#fff}
        .malens-robot-stage{position:relative;display:grid;min-height:510px;place-items:center;overflow:hidden}
        .malens-robot-stage:before{position:absolute;width:370px;height:370px;border-radius:50%;background:radial-gradient(circle,#fff 0%,#e5e8f5 64%,rgba(229,232,245,0) 70%);content:""}
        .malens-robot{position:relative;z-index:2;width:min(100%,360px);height:auto;overflow:visible;filter:drop-shadow(0 22px 18px rgba(34,35,91,.12));animation:malens-robot-enter .9s .15s cubic-bezier(.2,.8,.2,1) both}
        .robot-float{transform-box:fill-box;transform-origin:center;animation:malens-robot-float 3.5s ease-in-out infinite}
        .robot-wave{transform-box:fill-box;transform-origin:22% 80%;animation:malens-robot-wave 2.4s 1.1s ease-in-out infinite}
        .robot-antenna{transform-box:fill-box;transform-origin:center;animation:malens-antenna-pulse 1.8s ease-in-out infinite}
        .robot-eye{transform-box:fill-box;transform-origin:center;animation:malens-blink 4.8s 1.5s infinite}
        .malens-orbit{position:absolute;z-index:1;width:330px;height:330px;border:1px solid rgba(41,39,108,.12);border-radius:50%;animation:malens-orbit-spin 18s linear infinite}
        .malens-orbit:after{position:absolute;top:39px;left:38px;width:10px;height:10px;border-radius:50%;background:#c92a32;box-shadow:0 0 0 6px rgba(201,42,50,.09);content:""}
        .malens-orbit-two{width:420px;height:420px;border-style:dashed;border-color:rgba(41,39,108,.09);animation-direction:reverse;animation-duration:28s}
        .malens-orbit-two:after{top:auto;right:52px;bottom:58px;left:auto;width:7px;height:7px;background:#29276c}
        .malens-spark{position:absolute;z-index:3;color:#c92a32;font-size:25px;animation:malens-sparkle 2.5s ease-in-out infinite}
        .malens-spark-one{top:90px;right:65px}.malens-spark-two{bottom:105px;left:42px;color:#29276c;animation-delay:1s}
        .malens-robot-shadow{position:absolute;bottom:66px;width:150px;height:22px;border-radius:50%;background:rgba(35,35,88,.12);filter:blur(12px);animation:malens-shadow 3.5s ease-in-out infinite}
        .malens-robot-caption{position:absolute;z-index:4;right:20px;bottom:24px;display:flex;align-items:center;gap:8px;padding:10px 13px;border:1px solid rgba(255,255,255,.9);border-radius:999px;background:rgba(255,255,255,.84);color:#666783;font-size:9px;font-weight:800;letter-spacing:.1em;box-shadow:0 8px 24px rgba(34,35,91,.08)}
        .malens-status-dot{width:7px;height:7px;border-radius:50%;background:#36a477;box-shadow:0 0 0 4px rgba(54,164,119,.12)}
        @keyframes malens-backdrop-in{from{opacity:0}to{opacity:1}}
        @keyframes malens-card-in{from{opacity:0;transform:translateY(28px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes malens-text-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes malens-robot-enter{from{opacity:0;transform:translateY(28px) scale(.88)}to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes malens-robot-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes malens-robot-wave{0%,45%,100%{transform:rotate(0)}55%{transform:rotate(-18deg)}65%{transform:rotate(8deg)}75%{transform:rotate(-14deg)}85%{transform:rotate(5deg)}}
        @keyframes malens-antenna-pulse{0%,100%{filter:drop-shadow(0 0 0 rgba(217,46,58,0))}50%{filter:drop-shadow(0 0 9px rgba(217,46,58,.7))}}
        @keyframes malens-blink{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.12)}}
        @keyframes malens-orbit-spin{to{transform:rotate(360deg)}}
        @keyframes malens-sparkle{0%,100%{opacity:.45;transform:scale(.8) rotate(0)}50%{opacity:1;transform:scale(1.2) rotate(18deg)}}
        @keyframes malens-shadow{0%,100%{transform:scaleX(1);opacity:.75}50%{transform:scaleX(.85);opacity:.45}}
        @media(max-width:760px){.malens-welcome-backdrop{padding:12px;overflow-y:auto;align-items:center}.malens-welcome-card{grid-template-columns:1fr;min-height:0;max-width:520px;border-radius:20px}.malens-welcome-copy{padding:42px 30px 22px}.malens-welcome-hello{margin-top:24px}.malens-welcome-copy h2{font-size:clamp(2.5rem,10vw,3.5rem)}.malens-welcome-description{margin:13px 0 18px}.malens-welcome-footnote{margin-top:20px}.malens-robot-stage{min-height:290px;margin-top:-4px}.malens-robot-stage:before{width:245px;height:245px}.malens-robot{width:220px}.malens-orbit{width:230px;height:230px}.malens-orbit-two{width:280px;height:280px}.malens-robot-shadow{bottom:30px}.malens-spark-one{top:24px;right:65px}.malens-spark-two{bottom:52px;left:55px}.malens-robot-caption{right:50%;bottom:7px;transform:translateX(50%);white-space:nowrap}}
        @media(max-width:390px){.malens-welcome-copy{padding:38px 22px 18px}.malens-welcome-clock{padding:10px}.malens-welcome-clock span{font-size:.68rem}.malens-robot-stage{min-height:260px}}
        @media(prefers-reduced-motion:reduce){.malens-welcome-backdrop,.malens-welcome-card,.malens-welcome-hello,.malens-welcome-copy h2,.malens-welcome-description,.malens-welcome-clock,.malens-welcome-enter,.malens-robot,.robot-float,.robot-wave,.robot-antenna,.robot-eye,.malens-orbit,.malens-spark,.malens-robot-shadow{animation:none!important;transition:none!important}}
      `}</style>
    </div>
  );
}
