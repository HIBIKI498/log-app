import type { AlbumColor, DiaryAlbum } from '../../shared/albums'

// 一覧、表紙の選択画面、履歴からの追加で同じ図柄を使う。
const covers = {
  blue: (
    <>
      <rect width="320" height="128" fill="#d8edff" />
      <circle cx="224" cy="45" r="25" fill="#fff4ca" />
      <path fill="#90bfdf" d="M0 86 61 58 87 69 130 30 186 80 212 70 241 85 297 49 320 64V128H0Z" />
      <path fill="#fff" d="m109 50 21-20 22 20-12-5-6 4-7-5-5 5-4-3Z" />
      <path fill="#5089b9" d="M0 49Q39 53 97 78T217 98Q246 90 320 68V128H0Z" />
      <path fill="#24557c" d="M0 78Q41 76 109 106T264 100L320 84V128H0Z" />
      <path fill="none" stroke="#24557c" strokeWidth="1.8" d="M55 32q6 0 9 5 2-5 8-5m8-11q4 0 6 4 2-4 6-4" />
    </>
  ),
  green: (
    <>
      <rect width="320" height="128" fill="#dcf3e8" />
      <circle cx="100" cy="42" r="23" fill="#ffdf8a" />
      <path fill="#a2d3bd" d="M0 65Q40 28 105 73T240 59Q277 29 320 42V128H0Z" />
      <path fill="#5aab94" d="M0 84Q85 38 144 84T320 54V128H0Z" />
      <g fill="#225950" transform="translate(202 0)">
        <path d="M-13 41H13V107H-13Z" />
        <path d="M0 24Q5 35 28 40H-28Q-6 35 0 24M0 40Q12 54 33 56H-33Q-9 54 0 40M0 57Q10 71 38 73H-38Q-11 71 0 57" />
        <path d="M0 11V29" stroke="#225950" strokeWidth="2" />
        {[44, 60, 77].map((y) => (
          <path key={y} d={`M-8 ${y}h3v6h-3zM-1 ${y}h3v6h-3zM6 ${y}h3v6h-3z`} fill="#ffdf8a" />
        ))}
      </g>
      <path fill="#387c6c" d="M0 113Q71 69 149 103T320 77V128H0Z" />
      <path fill="#225950" d="M0 91Q56 79 101 111Q181 85 222 96T320 86V128H0Z" />
    </>
  ),
  orange: (
    <>
      <rect width="320" height="128" fill="#ffe4c7" />
      <circle cx="104" cy="59" r="35" fill="#ffad5a" />
      <path d="M0 47Q30 42 58 65L87 76H0M313 52Q263 51 215 76H320V52" fill="#dc826a" />
      <path d="M0 75h320v53H0Z" fill="#ca6850" />
      <path stroke="#ffbd83" strokeWidth="3" strokeLinecap="round" d="M73 78h65M88 85h32M79 92h47M92 99h26M101 106h10" />
      <path d="M175 87h58l-10 10h-39ZM205 37v51" fill="#793d3c" stroke="#793d3c" strokeWidth="2" />
      <path d="M200 42 177 81h23ZM210 51v30h19Z" fill="#fff8e8" />
      <path fill="#973e3e" d="M0 108Q54 101 123 116T320 98V128H0Z" />
    </>
  ),
  pink: (
    <>
      <rect width="320" height="128" fill="#ffe7ec" />
      <circle cx="217" cy="40" r="24" fill="#fff9df" />
      <path fill="#f0b6c9" d="M0 73Q51 39 149 78T320 54V128H0Z"/>
      <path fill="#cc829f" d="M0 108Q90 73 161 93T320 77V128H0Z" />
      <path d="M0 128Q116 89 167 108T320 98V128" fill="#965476" />
      <path d="M0 18Q87 45 160 17M78 31Q120 40 123 71M58 29Q79 18 81 0" fill="none" stroke="#743956" strokeWidth="5"/>
      {[[46,22],[76,15],[98,36],[129,24],[151,18],[119,57],[60,39]].map(([x,y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0,72,144,216,288].map((r) => (
            <ellipse key={r} cy="-7" rx="6" ry="8" transform={`rotate(${r})`} fill={x % 2 ? '#f995b9' : '#ef7da9'} />
          ))}
          <circle r="3" fill="#ffefbc" />
        </g>
      ))}
    </>
  ),
  purple: (
    <>
      <rect width="320" height="128" fill="#c6bfea" />
      <circle cx="208" cy="34" r="18" fill="#fff4c6" />
      <circle cx="215" cy="29" r="16" fill="#c6bfea" />
      <path fill="#fff" d="m90 18 2 6 5 2-5 2-2 6-2-6-5-2 5-2Zm67 19 1 4 4 1-4 1-1 5-1-5-4-1 4-1Zm98-16 1 4 4 1-4 1-1 5-1-5-4-1 4-1Z" />
      <path fill="#8b7bb8" d="M0 68h60V53h19v19h10v-7h20v20h46V61h30v18h16V58h18v31h21V50h14v19h50V52h16v76H0Z" />
      <path fill="#4e457c" d="M0 90h44V70h24v24h17V79h20v19h11l9-44h-5V45h7l4-28 4 28h7v9h-5l9 44h24V78h28v25h24V74h29v12h20V56h23v24h26v48H0Z" />
      <path stroke="#ffe9b2" strokeWidth="4" strokeDasharray="4 5" d="M51 78v36m9-36v23m64-51h18m37 36v25m9-25v20m41-23v29m9-29v23m41-39v28m8-28v28" />
    </>
  ),
}

export function AlbumCover({ color }: { color: AlbumColor }) {
  return (
    <svg className="album-cover" viewBox="0 0 320 128" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {covers[color]}
      <path stroke="#fff" opacity=".5" d="M14 0v128" />
      <path stroke="#1f2328" opacity=".1" strokeWidth="14" d="M7 0v128" />
    </svg>
  )
}

export function AlbumPeriod({ album }: { album: DiaryAlbum }) {
  const { firstDate, lastDate } = album
  if (!firstDate || !lastDate) return null
  return <span>{firstDate === lastDate ? firstDate : `${firstDate} 〜 ${lastDate}`}</span>
}
