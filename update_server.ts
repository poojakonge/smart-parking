import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(/rating: ([\d.]+)/g, (match, p1) => {
  const hasEV = Math.random() > 0.5;
  const hasCCTV = Math.random() > 0.2;
  const isCovered = Math.random() > 0.5;
  const hasWheelchair = Math.random() > 0.3;
  const walkingDistance = Math.floor(Math.random() * 10) + 1;
  return `rating: ${p1},
    amenities: { hasEV: ${hasEV}, hasCCTV: ${hasCCTV}, isCovered: ${isCovered}, hasWheelchair: ${hasWheelchair} },
    walkingDistance: ${walkingDistance}`;
});

fs.writeFileSync('server.ts', content);
