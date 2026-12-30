// 右端に岸辺を固定し、画面幅に合わせて左側の湖をトリミングする。
export function HomeScenery() {
  return (
    <svg className="home-scenery" viewBox="0 0 660 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#b9dffb" />
          <stop offset=".55" stopColor="#ffefd4" />
        </linearGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor="#b1d9e7" />
          <stop offset="1" stopColor="#5ea3c4" />
        </linearGradient>
        <radialGradient id="sun-haze">
          <stop stopColor="#ffe2a1" />
          <stop offset="1" stopColor="#ffedc1" stopOpacity="0" />
        </radialGradient>
        <g id="pine">
          <path d="M-1 0v-18h2V0" stroke="currentColor" strokeWidth="2" />
          <path d="M0-75-10-42l5-2-9 18 6-2-9 19Q0-5 17-9L8-28l6 2-9-18 5 2Z" fill="currentColor" />
        </g>
        <g id="flowers" stroke="#96c89a" strokeWidth="1.6">
          <path d="M0 0q0-10-4-15M0 0q1-7 8-10" fill="none" />
          <circle cx="-4" cy="-15" r="2.6" fill="#ffdb91" stroke="none" />
          <circle cx="8" cy="-10" r="2" fill="#fff0c0" stroke="none" />
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0h660v220H0Z" />
      <circle cx="397" cy="80" r="129" fill="url(#sun-haze)" />
      <circle cx="397" cy="80" r="33" fill="#fff5c9" />
      <g fill="#fff" opacity=".72">
        <path d="M125 53h160q-8-8-27-7-10-15-32-10-22-27-51 5-32-3-50 12M464 47h119q-8-7-23-6-10-18-32-9-19-7-34 8-16-1-30 7" />
        <path d="M278 73h78q-8-5-20-4-11-12-24-2-22-1-34 6" />
      </g>
      <path stroke="#477997" strokeWidth="1.8" strokeLinecap="round" fill="none" d="M300 39q7-1 11 6 2-7 10-9m8-11q5 0 8 4 1-5 7-6m8 28q4-1 7 3 1-4 6-5" />
      <path fill="#aec9da" d="m0 105 112-43 102 34 59-18 69 22 29-9 35 10 54-26 38 11 75-33 87 45v46H0Z" />
      <path fill="#87b2ca" d="M0 108 105 92l53 12 61-22 71 28 34-7 55 13 63-17 30 2 63-19 45 4 80-24v85H0Z" />
      <path fill="#659bb5" d="M0 73q123-10 198 30l34-2 128 30 120-24 49 7 131-27v55H0Z" />
      <path fill="#417c99" d="m0 119 125-31q72 13 114 36l70 9H0Zm401 15q99-18 113-15l81-20 65 7v28Z" />
      <path fill="url(#lake)" d="M0 133h660v87H0Z" />
      <path stroke="#fff6d2" strokeLinecap="round" strokeWidth="3" fill="none" opacity=".86" d="M365 135h68m-49 5h32m-43 6h35m6 0h5m-31 6h21m-37 6h10m6 0h30m-42 9h28m-7 8h19" />
      <path stroke="#e2f3fd" strokeLinecap="round" strokeWidth="2" opacity=".6" d="M132 145h126m14 0h39m-82 13h61m26-6h31m-159 22h47m50 7h36m0-12h39m78-26h39m-42 11h22m-109 36h33m-112 12h30" />
      <path fill="#497f80" d="M431 160q45-18 82-18l40-20 107-9v73Z" />
      <g color="#326970">
        <use href="#pine" transform="translate(479 156) scale(.49)" />
        <use href="#pine" transform="translate(499 155) scale(.78)" />
        <use href="#pine" transform="translate(582 147) scale(1.05)" />
        <use href="#pine" transform="translate(600 152) scale(.74)" />
      </g>
      <g>
        <path fill="#895243" d="M555 100h7v22h-7z" />
        <path fill="#fff5e0" opacity=".85" d="M555 95q1-8-10-11-14-6-14-16 4 7 13 9 21 5 15 18Z" />
        <path fill="#fff1cf" d="m510 127 18-19 18 19v28h-36Z" />
        <path fill="#d09a6c" d="M546 125h27v30h-27Z" />
        <path fill="#bd5e45" d="m505 130 21-26h33l19 26h-34l-17-21-17 21Z" />
        <path fill="#784337" d="m526 104 21 26h-5l-16-19-16 19h-5Z" />
        <path fill="#346073" d="M522 135h10v19h-10zm30 0h12v10h-12z" />
        <path fill="#ffd581" d="M554 137h3v6h-3zm5 0h3v6h-3z" />
        <circle cx="527" cy="125" r="3.6" fill="#467183" />
      </g>
      <path fill="#9dc584" d="M360 205q110-51 171-53t129-11v79H360Z" />
      <path fill="#ffde9d" d="M524 151q-48 13-1 23t18 35l-44-4q49-15-1-29t28-25Z" />
      <path fill="#448679" d="M227 220q104-42 184-33t249-44v77Z" />
      <g color="#205765">
        <use href="#pine" transform="translate(619 185) scale(1.56)" />
        <use href="#pine" transform="translate(657 172) scale(1.95)" />
        <use href="#pine" transform="translate(579 194) scale(.68)" />
      </g>
      <path fill="#235d62" d="M306 220q35-24 64-14 18-17 56-7 45-18 62-8 24-16 46-4 47-18 62-19 43-18 64-10v62Z" />
      <use href="#flowers" x="447" y="217" />
      <use href="#flowers" x="475" y="224" />
      <use href="#flowers" x="545" y="205" />
      <use href="#flowers" x="573" y="209" />
      <use href="#flowers" x="621" y="192" />
      <use href="#flowers" x="643" y="191" />
    </svg>
  )
}
