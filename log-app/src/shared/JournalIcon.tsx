const icons = {
  pen: 'M13 6 18 11M4 20l5-1L21 7l-5-5L4 14z',
  date: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4m8-4v4M8 14h2m4 0h2',
  right: 'm9 6 6 6-6 6',
  quick: 'M4 3h16v12l-5 6H4ZM14 21v-7h6M8 8h8m-8 4h3',
  meals: 'M4 3v5a3 3 0 0 0 6 0V3M7 3v18m12 0V3q-5 2-5 11h5',
  habits: 'M21 12a9 9 0 1 1-9-9m-4 8 4 4L21 5',
  todos: 'M9 6h12M9 12h12M9 18h12M3 5l1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2',
  events: 'M21 11a9 8 0 0 1-9 8 10 9 0 0 1-4-1l-5 2 1.5-5A9 8 0 1 1 21 11ZM8 10h8m-8 4h5',
  bullets: 'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
  condition: 'M3 12h5l3-8 3 16 3-8h4',
  tags: 'M3 3h9l10 10-9 9L3 12ZM8 8h.5',
  ai: 'M10 4q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8Zm9-2v6m-3-3h6m-3 11v4m-2-2h4',
  options: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2',
  albums: 'M5 3h15v18H5q-2 0-2-2V5q0-2 2-2ZM8 3v18m4-13h4v4h-4Z',
}

export function JournalIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  )
}
