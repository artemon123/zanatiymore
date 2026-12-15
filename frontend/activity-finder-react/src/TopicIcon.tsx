// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
const paths:Record<string,string>={
  volleyball:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 12Q8 8 10 2 M12 12Q18 10 21 15 M12 12Q10 18 4 18 M6 4Q4 10 9 15 M14 3Q13 7 15 9 M8 21Q14 20 17 13',
  football:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 7l5 4-2 5H9l-2-5z M12 7V2 M17 11l4-2 M15 16l3 4 M9 16l-3 4 M7 11 3 9',
  hockey:'M19 2l-7 15H4q-3 0-2 4h10q2 0 3-2l7-16z M6 17v4 M17 21h5v-2h-5z',
  yoga:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M2 14q4 0 6-4h8q2 4 6 4 M9 13l-1 3 9 5H6q-5-3 0-4l2-1 M15 13l1 3q10 3 1 5 M12 18l4-2',
  club:'M12 6Q6 2 2 4v15q5-2 10 1 5-3 10-1V4Q18 2 12 6v14',
  drawing:'M9 14 19 3q3-2 2 2L13 17z M9 14q-4 0-4 4l-3 3q10 1 11-4',
  music:'M9 18V5l12-3v13 M9 9l12-3 M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  excursion:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  exhibition:'M2 4h20v16H2z M2 17l6-6 4 4 4-5 6 6 M10 8h1',
  theater:'M2 4q6 3 12 0v5q0 8-6 10-6-2-6-10z M5 9h1m4 0h1 M6 13q2 3 4 0 M14 8q5 1 8-1v6q0 6-6 9l-4-3 M18 12h1 M15 17q2-2 3 0',
  masterclass:'M8 3h8v2q-4 3 1 6c5 4 1 8-1 10H8c-2-2-6-6-1-10q5-3 1-6z M9 7h6',
  kidsSport:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M5 16l4-8h8l-5 8H5 M12 16 8 5H6 M19 16 16 4h4',
  kidsArt:'M3 7l11-5 7 10-13 5z M3 7l18 5 M14 2 8 17q2 6-5 4',
  basketball:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2v20 M5 5q8 7 0 14 M19 5q-8 7 0 14',
  swimming:'M2 16q2 2 5 0t5 0 5 0 5 0 M2 20q2 2 5 0t5 0 5 0 5 0 M4 13l8-6-5-3 2-2 7 5-5 6 M22 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  tennis:'M8 11C6 3 19-2 21 6c2 6-7 12-11 8z M8 10l-2 7 7-2 M7 16l-5 6 M22 20a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  climbing:'M2 20 10 4l5 8 3-5 5 13z M7 10l3 2 2-3 M15 12l-2 4',
  chess:'M9 10a4 4 0 1 1 6 0l2 2H7z M9 12q0 5-4 7v2h14v-2q-4-2-4-7 M5 19h14',
  photography:'M2 5h20v14H2z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M5 2h4 M5 8h1 M19 8v8',
  ceramics:'M3 9h14v5a7 7 0 0 1-14 0z M17 10h2a3 3 0 0 1 0 6h-2 M2 22h18 M7 2q-2 2 0 4 M13 2q-2 2 0 4',
  cooking:'M5 15a5 5 0 1 1 2-10 6 6 0 0 1 10 0 5 5 0 1 1 2 10v6H5z M5 18h14 M10 15v-4 M14 15v-4',
  robotics:'M4 6h16v14H4z M12 6V2H9 M1 11v4m22-4v4 M8 11v1m8-1v1 M9 16h6',
  kidsDance:'M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M2 4q10 10 20 0 M12 9v3l-6 4q6 3 12 0l-6-4 M10 18l3 4 M14 18l-3 4',
  earlyLearning:'M2 13h9v9H2z M13 13h9v9h-9z M5 11l7-9 7 9z M6 16v3 M16 17h3',
  kidsScience:'M8 2h8 M10 2v7L3 20q0 2 2 2h14q2 0 2-2L14 9V2 M7 14h10 M10 18h1 M14 16h1',
  walkingTour:'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M4 13l3-5 5-1 4 5h4 M12 7l-2 7 5 3 1 5 M10 14l-2 5-5 3',
  historyTour:'M2 8l10-6 10 6z M5 11v7m5-7v7m4-7v7m5-7v7 M3 21h18',
  boatTour:'M2 13h20l-4 6H6z M12 3v10 M12 3l7 7h-7 M2 22q3-2 5 0t5 0 5 0 5 0',
  photoShow:'M2 5h20v14H2z M8 5v14 M16 5v14 M4 8h1m-1 4h1m-1 4h1 M19 8h1m-1 4h1m-1 4h1',
  modernArt:'M2 20 9 5l7 15z M22 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M19 16v5',
  paintingShow:'M4 5h16v12H4z M12 2v3 M9 17l-3 5 M15 17l3 5 M7 14l4-4 3 3 3-4',
  dramaPlay:'M3 4q9 5 18 0v5q0 10-9 13Q3 19 3 9z M7 10l3 1m4 0 3-1 M9 17q3-4 6 0',
  comedyPlay:'M3 4q9 5 18 0v5q0 10-9 13Q3 19 3 9z M7 11q1-2 3 0m4 0q1-2 3 0 M8 14q4 7 8 0z',
  puppetPlay:'M2 3h20 M5 3v10m14-10v10 M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M5 13l7 2 7-2 M12 12v6l-4 4 M12 18l4 4',
  potteryClass:'M4 8h16q0 9-8 9T4 8z M2 20h20 M8 5q-2-2 0-3 M15 5q2-2 0-3',
  artClass:'M12 2a10 10 0 1 0 0 20q4 0 2-4t4-4q5 1 4-5T12 2 M6 12h1m1-5h1m4-1h1m3 3h1',
  cookingClass:'M3 11h18l-2 9H5z M2 8h20 M10 5h4 M1 14h2m18 0h2',
  sportOther:'M6 3h12v5a6 6 0 0 1-12 0z M6 5H2q0 7 5 7m11-7h4q0 7-5 7 M12 14v6m-5 1h10',
  clubsOther:'M3 4h18v13H9l-6 4z M7 10h.5m4 0h.5m4 0h.5',
  excursionOther:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 7l-3 7-7 3 3-7z M10 10l4 4',
  exhibitionOther:'M3 8h18v13H3z M6 8l6-6 6 6 M7 14h.5m4 0h.5m4 0h.5',
  theaterOther:'M2 3h20v18H2z M3 6q10 3 0 10l4 5 M21 6q-10 3 0 10l-4 5 M3 6q9 5 18 0',
  masterclassOther:'M4 20l9-10-2-2 4-4 5 5-4 4-2-2-9 10z M4 3v6M1 6h6 M19 15v6m-3-3h6',
  childrenOther:'M19 10a7 8 0 1 1-14 0 7 8 0 1 1 14 0 M9 9h.5m5 0h.5 M10 13q2 2 4 0 M12 18q-4 2 0 4',
  admission_example:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4z M15 6v3m0 3v1m0 3v2'
}

export default function TopicIcon({category}:{category:string}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[category]||'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9z'}/>
  </svg>
}
