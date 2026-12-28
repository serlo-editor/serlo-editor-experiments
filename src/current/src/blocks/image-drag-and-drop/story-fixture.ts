import type { SnapshotOf } from "@editor/schema"

import type { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"

const solarSystem = `data:image/svg+xml,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs>
      <radialGradient id="space"><stop stop-color="#1d2b52"/><stop offset="1" stop-color="#0a1024"/></radialGradient>
      <radialGradient id="ocean" cx=".35" cy=".3" r=".75"><stop stop-color="#6cc4f5"/><stop offset=".6" stop-color="#1f74c4"/><stop offset="1" stop-color="#0f3f80"/></radialGradient>
      <radialGradient id="shade" cx=".33" cy=".3" r=".78"><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-opacity=".6"/></radialGradient>
      <radialGradient id="corona"><stop offset=".55" stop-color="#ffb52e" stop-opacity=".6"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient>
      <radialGradient id="sun"><stop stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffd24a"/><stop offset="1" stop-color="#f98f1d"/></radialGradient>
      <clipPath id="earth"><circle cx="140" cy="150" r="37"/></clipPath>
      <clipPath id="jupiter"><circle cx="245" cy="150" r="53"/></clipPath>
    </defs>
    <rect width="640" height="360" fill="url(#space)"/>
    <g fill="white" opacity=".75">
      <circle cx="28" cy="40" r="1.2"/><circle cx="70" cy="92" r="0.8"/><circle cx="62" cy="212" r="1"/><circle cx="186" cy="38" r="1"/>
      <circle cx="222" cy="72" r="0.7"/><circle cx="318" cy="48" r="1.3"/><circle cx="338" cy="118" r="0.8"/><circle cx="326" cy="214" r="1"/>
      <circle cx="372" cy="30" r="0.8"/><circle cx="540" cy="46" r="1.1"/><circle cx="596" cy="88" r="0.8"/><circle cx="572" cy="176" r="1.2"/>
      <circle cx="612" cy="236" r="0.8"/><circle cx="30" cy="300" r="0.9"/><circle cx="300" cy="262" r="0.8"/><circle cx="352" cy="306" r="1"/>
      <circle cx="600" cy="322" r="1"/>
    </g>
    <circle cx="140" cy="150" r="41" fill="#7cc8ff" opacity=".22"/>
    <g clip-path="url(#earth)">
      <circle cx="140" cy="150" r="37" fill="url(#ocean)"/>
      <path d="M106 128q8-12 22-13l9 4-3 6 6 3-7 8-8 1-3 7-6-2-3 5 8 5-3 3-10-7-6-10z M122 153q8-3 14 2l9 6-4 9-7 5-4 12-5-9-1-10-5-8z M154 124l7-6 14 4 6 14-6 4-8-3-6 3-6-4 3-6z M156 143l11-2 9 6-3 11-6 12-6-2-2-11-7-6z" fill="#62ad5c"/>
      <path d="M124 113q16-5 32 0-16 5-32 0z M126 186q14-5 28 0-14 5-28 0z" fill="#f4fbff"/>
      <path d="M106 141q14-6 26 0t24-3 M130 166q14 5 24 0t22 1 M142 129q9-4 18 0" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      <circle cx="140" cy="150" r="37" fill="url(#shade)"/>
    </g>
    <g clip-path="url(#jupiter)">
      <circle cx="245" cy="150" r="53" fill="#ecd3ad"/>
      <path d="M190 96h110v13q-55 7-110 0z M190 192q55 6 110 0v14h-110z" fill="#b08d6c"/>
      <path d="M190 119q14-4 28 0t28 0 28 0 28 0v13q-14 4-28 0t-28 0-28 0-28 0z" fill="#b9714a"/>
      <path d="M190 138q55 6 110 0v8q-55 6-110 0z" fill="#f8ead0"/>
      <path d="M190 156q14 4 28 0t28 0 28 0 28 0v14q-14 4-28 0t-28 0-28 0-28 0z" fill="#c58459"/>
      <path d="M190 179q55 6 110 0v4q-55 6-110 0z M190 125q55 5 110 0v2q-55 5-110 0z" fill="#dcae80"/>
      <ellipse cx="266" cy="169" rx="14" ry="8.5" fill="#f3dcb8"/>
      <ellipse cx="266" cy="169" rx="10.5" ry="6" fill="#b5492f"/>
      <ellipse cx="265" cy="168" rx="6" ry="3" fill="#d0704e"/>
      <circle cx="245" cy="150" r="53" fill="url(#shade)"/>
    </g>
    <circle cx="450" cy="150" r="112" fill="url(#corona)"/>
    <circle cx="450" cy="150" r="72" fill="url(#sun)"/>
    <path d="M405 128q14-9 27-2t24-3 M424 176q15 8 28 0t30 3 M468 116q12-3 20 5 M400 152q10 5 19 0" fill="none" stroke="#fff3b8" stroke-width="4" stroke-linecap="round" opacity=".45"/>
    <g fill="#e8791a" opacity=".5"><ellipse cx="478" cy="146" rx="7" ry="4"/><ellipse cx="490" cy="152" rx="3" ry="2"/><ellipse cx="428" cy="152" rx="4" ry="2.5"/></g>
    <g fill="white" text-anchor="middle" font-family="sans-serif" font-size="20">
      <text x="140" y="235">Erde</text><text x="245" y="235">Jupiter</text><text x="450" y="250">Sonne</text>
    </g>
  </svg>`)}`

export const imageExercise = {
  id: "image-exercise",
  type: "image-drag-and-drop",
  task: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Welche Himmelskörper sind Planeten oder ein Stern? Ordne sie zu.",
          },
        ],
      },
    ],
  },
  image: solarSystem,
  imageAlt: "Erde, Jupiter und Sonne vor einem Sternenhimmel",
  zonesVisible: true,
  zones: [
    {
      id: "planets",
      title: "Planeten",
      x: 12,
      y: 75,
      width: 30,
      height: 20,
      answers: [
        { id: "earth", text: "Erde" },
        { id: "jupiter", text: "Jupiter" },
      ],
    },
    {
      id: "star",
      title: "Stern",
      x: 53,
      y: 75,
      width: 35,
      height: 20,
      answers: [{ id: "sun", text: "Sonne" }],
    },
  ],
  distractors: [
    { id: "moon", text: "Mond" },
    { id: "pluto", text: "Pluto" },
  ],
} satisfies SnapshotOf<typeof ImageDragAndDrop>
