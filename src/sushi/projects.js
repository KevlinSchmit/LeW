// Keep the project on the plate, even when the chef replaces its food.
const featured = new Map([
  ['ebi', 'DuoMart'],
  ['tekka', 'SynchroNook'],
  ['unagi', 'Remy'],
  ['saba', 'BlueCatch'],
  ['hotate', 'Soundscape Visualizer'],
  ['inari', 'Track Kit'],
  ['temaki', 'LuOriea'],
]);

export function assignPlateProjects(plates) {
  const counts = new Map([...featured.values()].map(title => [title, 0]));
  for (const {userData} of plates) {
    userData.projectTitle = featured.get(userData.sushiKind);
    if (userData.projectTitle) counts.set(userData.projectTitle, counts.get(userData.projectTitle) + 1);
  }

  for (const [index, plate] of plates.entries()) {
    if (plate.userData.projectTitle) continue;
    const neighbors = [-1, 1].map(offset =>
      plates[(index + offset + plates.length) % plates.length].userData.projectTitle);
    const choices = [...counts].filter(([title]) => !neighbors.includes(title));
    choices.sort((a, b) => a[1] - b[1]);
    const [title, count] = choices[0];
    plate.userData.projectTitle = title;
    counts.set(title, count + 1);
  }
}
