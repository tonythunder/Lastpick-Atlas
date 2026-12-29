/* All marks are drawn here, without game art, external fonts or requests. */
(() => {
  'use strict';
  const lines = {
    folder: 'M2 7V5h8l2 3h10v11H2V7Zm0 3h20',
    out: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', in: 'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5',
    down:'m6 9 6 6 6-6', check:'m5 12 5 5L20 7', plus:'M5 12h14M12 5v14',
    undo:'M4 10h11a5 5 0 0 1 0 10h-4M9 5l-5 5 5 5', search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    lock:'M6 10h12v11H6zm2 0V7a4 4 0 0 1 8 0v3m-4 4v3',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.5',
    arrow:'M4 12h15m-6-6 6 6-6 6', cross:'M5 5l14 14M19 5 5 19',
    swap:'M3 8h16l-4-4M21 16H5l4 4', stack:'m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
    Top:'m3 18 9-14 9 14-9-5Z', Jungle:'M12 21C4 18 4 13 3 8l6 5 3-10 3 10 6-5c-1 5-1 10-9 13Z',
    Mid:'m3 12 9-9 9 9-9 9Zm6 0 3-3 3 3-3 3Z', Bot:'m4 4 11 3 5 13L7 15Zm6 6 10 10',
    Support:'M12 21C3 17 4 9 4 6l8-3 8 3c0 3 1 11-8 15Zm0-13v7m-3-4h6',
    ban:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM6 18 18 6', bars:'M5 20V9m7 11V4m7 16v-7',
    grid:'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z'
  };
  const ico = (name, size=17) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+lines[name]+'"/></svg>';
  const crest = t => '<svg aria-hidden="true" width="28" height="28" fill="currentColor" viewBox="0 0 36 36"><path d="'+(t ?
    'M17 2 7 15h5L2 27l12-2 3-8v17h3V17l4 8 10 2-9-12h5L19 2Z' :
    'M18 0l4 12 10-8-7 11 11 3-11 3 7 11-10-7-4 11-4-11-11 7 8-11-11-3 11-3L3 4l11 8Zm0 11-4 7 4 7 4-7Z')+'" fill-rule="evenodd"/></svg>';

  // Small, mirrored paper masks. Hue, ears, forehead and visor vary independently.
  const palettes = [
    ['f39576','ffdb90','d13b23'],['53c6ba','adffca','067568'],['b19cfd','f0d3ff','7047c0'],
    ['89baf8','bcf4ff','2855c0'],['e882ae','ffdad1','a52273'],['d7ce59','fffdac','747918'],
    ['e6aa67','fff4c5','c25619'],['85d1eb','c5fff7','1773aa'],['9fc685','eaffbd','357e5d']
  ];
  function badge(name) {
    let seed=23;
    for(const char of name) seed=(Math.imul(seed,31)+char.codePointAt(0))>>>0;
    const draw=n=>{const x=seed%n; seed=Math.floor(seed/n); return x};
    const [bg,light,dark]=palettes[draw(palettes.length)].map(x=>'#'+x);
    const ink='#151d35';
    const shape=[
      'M32 13 20 16 6 6 10 32 15 46 32 56',
      'M32 10 22 13 12 8 6 25 13 42 32 54',
      'M32 12 16 7 16 22 4 18 11 37 14 47 32 53',
      'M32 9 15 15 9 29 11 43 21 51 32 55',
      'M32 8 25 18 7 12 15 28 6 26 18 48 32 56',
      'M32 17 26 12 15 10 16 18 5 21 13 44 32 54'
    ][draw(6)];
    const eyelid=['M13 26 28 32 31 40 20 37Z','M15 28h16l-6 12-9-5Z','M13 31 29 26 30 39 18 38Z','M13 25 31 34 25 40 14 36Z'][draw(4)];
    const crown=['M32 14 19 18 29 28 32 26Z','M32 16 15 21 30 26Z','M32 10 27 18 32 30Z','M31 15 25 19 20 17 29 25Z'][draw(4)];
    const eyes=['M19 31 26 34 25 36 20 35Z','M22 31h4v5h-4Z','M20 32h7l-4 4Z'][draw(3)];
    const half='<path fill="'+ink+'" d="'+shape+'Z"/><path fill="'+dark+'" d="M32 20 14 23 17 42 32 51Z"/><path fill="'+light+'" d="'+crown+'M32 50 22 40 32 42Z"/><path fill="'+ink+'" d="'+eyelid+'"/><path fill="#fff" d="'+eyes+'"/>';
    return '<svg aria-hidden="true" class="face" viewBox="0 0 64 64"><rect width="64" height="64" fill="'+bg+'"/><path d="M0 0h41L0 44Zm64 64H29l35-39Z" fill="'+light+'" opacity=".48"/><path d="M4 64 32 41 60 64Z" fill="'+dark+'"/>'+half+'<g transform="translate(64) scale(-1 1)">'+half+'</g><path fill="'+ink+'" d="M28 39h8l-4 6Z"/></svg>';
  }
  globalThis.Art={ico,crest,badge};
})();
