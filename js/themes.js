// Décors : couleurs du terrain, de l'étendue autour de l'île et de l'horizon.
// tile : sol ; sand : plage ; light, shade, sun : éclairage ; mode : 0 eau, 1 lave, 2 banquise, 3 eau électrique ; pano : image d'horizon ; line : ligne d'eau dans cette image.
export const DECOR = {
  origine: { sand: '#ffe0a0', tile: '#9bd45c', light: '#ffffff', shade: '#2c7f86', sun: 1, mode: 0, deep: '#1fb0bd', shal: '#7fe6d6', foam: '#ffffff', far: '#3ccdcf', low: '#99e0f8', high: '#4fb4e8', pano: 'prairie', line: .27, tint: '#ffffff' },
  cendre: { sand: '#7a564a', tile: '#b9835a', light: '#ffd9bd', shade: '#a8481e', sun: 1, mode: 1, deep: '#f0641a', shal: '#ffb03a', foam: '#ffe27a', far: '#f58a4a', low: '#f9ba8e', high: '#e0705a', pano: 'cendre', line: .115, tint: '#ffffff' },
  recif: { sand: '#fff0d0', tile: '#ffd9a4', light: '#f2fffc', shade: '#1f7f9c', sun: 1, mode: 0, deep: '#0c84a8', shal: '#6ff0dc', foam: '#ffffff', far: '#2fa9c0', low: '#a6ecf0', high: '#3f9ad8', pano: 'prairie', line: .27, tint: '#9fe0f0' },
  foret: { sand: '#d8c48c', tile: '#7fae4a', light: '#f4ffd8', shade: '#3c5a24', sun: .95, mode: 0, deep: '#3f8a5c', shal: '#a6d884', foam: '#f0ffd8', far: '#6faa6a', low: '#d8e8a4', high: '#8fbf7a', pano: 'prairie', line: .27, tint: '#cfe08a' },
  foudre: { sand: '#77749c', tile: '#8a90a8', light: '#cfc0ff', shade: '#3a2a68', sun: .9, mode: 3, deep: '#2a2170', shal: '#5a45b8', foam: '#b9a2ff', far: '#1c1748', low: '#2a1a43', high: '#120b26', pano: 'foudre', line: .3, tint: '#ffffff' },
  glacier: { sand: '#f2f8ff', tile: '#e9f5ff', light: '#eef6ff', shade: '#6fa9cc', sun: 1.05, mode: 2, deep: '#4b9fd0', shal: '#a9e2f4', foam: '#ffffff', far: '#86bbdd', low: '#afd4e3', high: '#6aa9dc', pano: 'glacier', line: .24, tint: '#ffffff' },
  citadelle: { sand: '#ffe2a8', tile: '#e2c48a', light: '#fff0c8', shade: '#a8721e', sun: 1, mode: 1, deep: '#e8a01e', shal: '#ffd85a', foam: '#fff2a8', far: '#f2bc5a', low: '#fbe0a0', high: '#e8a860', pano: 'cendre', line: .115, tint: '#ffe08a' },
};
