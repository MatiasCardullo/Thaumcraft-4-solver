
// =====================================================================
// ÁRBOL DE ASPECTOS
// =====================================================================
const ASPECTS = {
  Aer: null, Aqua: null, Ignis: null, Terra: null, Ordo: null, Perditio: null,
  Auram:        ["Praecantatio","Aer"],
  Alienis:      ["Vacuos","Tenebrae"],
  Arbor:        ["Aer","Herba"],
  Bestia:       ["Victus","Motus"],
  Cognitio:     ["Ignis","Spiritus"],
  Corpus:       ["Mortuus","Bestia"],
  Exanimis:     ["Motus","Mortuus"],
  Fabrico:      ["Humanus","Instrumentum"],
  Fames:        ["Victus","Vacuos"],
  Gelum:        ["Ignis","Perditio"],
  Herba:        ["Victus","Terra"],
  Humanus:      ["Bestia","Cognitio"],
  Instrumentum: ["Ordo","Humanus"],
  Iter:         ["Motus","Terra"],
  Limus:        ["Victus","Aqua"],
  Lucrum:       ["Humanus","Fames"],
  Lux:          ["Aer","Ignis"],
  Machina:      ["Motus","Instrumentum"],
  Messis:       ["Herba","Humanus"],
  Metallum:     ["Terra","Vitreus"],
  Meto:         ["Messis","Instrumentum"],
  Mortuus:      ["Victus","Perditio"],
  Motus:        ["Aer","Ordo"],
  Pannus:       ["Instrumentum","Bestia"],
  Perfodio:     ["Terra","Humanus"],
  Permutatio:   ["Perditio","Ordo"],
  Potentia:     ["Ordo","Ignis"],
  Praecantatio: ["Vacuos","Potentia"],
  Sano:         ["Victus","Ordo"],
  Sensus:       ["Aer","Spiritus"],
  Spiritus:     ["Victus","Mortuus"],
  Telum:        ["Instrumentum","Ignis"],
  Tempestas:    ["Aer","Aqua"],
  Tenebrae:     ["Vacuos","Lux"],
  Tutamen:      ["Instrumentum","Terra"],
  Vacuos:       ["Aer","Perditio"],
  Venenum:      ["Aqua","Perditio"],
  Victus:       ["Aqua","Terra"],
  Vinculum:     ["Motus","Perditio"],
  Vitium:       ["Praecantatio","Perditio"],
  Vitreus:      ["Terra","Ordo"],
  Volatus:      ["Aer","Motus"]
};

// Aspectos agregados por mods de terceros (no forman parte de Thaumcraft
// 4 base, así que quedan afuera del resolvedor y solo aparecen en el
// árbol de aspectos si el usuario tilda la casilla correspondiente).
const EXTRA_ASPECTS = {
  Caelum:    { comps: ["Vitreus","Metallum"],  mod: "Thaumic Boots" },
  Tabernus:  { comps: ["Tutamen","Iter"],      mod: "Thaumic Boots" },
  Exubitor:  { comps: ["Alienis","Mortuus"],   mod: "Thaumic Warden" },
  Desidia:   { comps: ["Vinculum","Spiritus"], mod: "Forbidden Magic" },
  Gula:      { comps: ["Fames","Vacuos"],      mod: "Forbidden Magic" },
  Infernus:  { comps: ["Ignis","Praecantatio"],mod: "Forbidden Magic" },
  Invidia:   { comps: ["Sensus","Fames"],      mod: "Forbidden Magic" },
  Ira:       { comps: ["Ignis","Telum"],       mod: "Forbidden Magic" },
  Luxuria:   { comps: ["Corpus","Fames"],      mod: "Forbidden Magic" },
  Superbia:  { comps: ["Volatus","Vacuos"],    mod: "Forbidden Magic" },
  Sanctus:   { comps: ["Spiritus","Auram"],    mod: "The Elysium" },
  Electrum:  { comps: ["Potentia","Machina"],  mod: "GregTech" },
  Magneto:   { comps: ["Metallum","Iter"],     mod: "GregTech" },
  Nebrisum:  { comps: ["Lucrum","Perfodio"],   mod: "GregTech" },
  Radio:     { comps: ["Potentia","Lux"],      mod: "GregTech" },
  Strontio:  { comps: ["Perditio","Cognitio"], mod: "GregTech" },
  Terminus:  { comps: ["Alienis","Lucrum"],    mod: "Avaritia" },
  Tempus:    { comps: ["Vacuos","Ordo"],       mod: "Magic Bees" },
  Tincturem: { comps: ["Lux","Ordo"],          mod: "Botanical Addon" },
};

// Descompone un aspecto en la cantidad total de cada aspecto primario
// (Aer/Aqua/Ignis/Terra/Ordo/Perditio) que hace falta para llegar a él
// combinando recursivamente sus componentes.
function computePrimalBreakdown(name, aspectsDict){
  const result = {};
  function walk(n, count){
    const comps = aspectsDict[n];
    if(!comps){ result[n] = (result[n] || 0) + count; return; }
    walk(comps[0], count);
    walk(comps[1], count);
  }
  walk(name, 1);
  return result;
}

function buildGraph(aspects){
  const g = {};
  for(const k in aspects) g[k] = new Set();
  for(const [asp, comps] of Object.entries(aspects)){
    if(!comps) continue;
    const [a,b] = comps;
    if(aspects.hasOwnProperty(a)){ g[asp].add(a); g[a].add(asp); }
    if(aspects.hasOwnProperty(b)){ g[asp].add(b); g[b].add(asp); }
  }
  return g;
}
let ASPECT_GRAPH = buildGraph(ASPECTS);

// Peso de complejidad: los 6 aspectos primarios valen 1; cada aspecto
// compuesto suma la complejidad de sus dos componentes. Así un
// aspecto armado a partir de compuestos ya complejos pesa mucho más
// que uno armado directamente de primarios.
function computeAspectComplexity(aspectsDict){
  aspectsDict = aspectsDict || ASPECTS;
  const complexity = {};
  function getComplexity(name){
    if(complexity[name] !== undefined) return complexity[name];
    const comps = aspectsDict[name];
    if(!comps){ complexity[name] = 1; return 1; }
    const c = getComplexity(comps[0]) + getComplexity(comps[1]);
    complexity[name] = c;
    return c;
  }
  Object.keys(aspectsDict).forEach(getComplexity);
  return complexity;
}
let ASPECT_COMPLEXITY = computeAspectComplexity();

// Peso de interacción: en cuántas combinaciones distintas se usa cada
// aspecto como componente de otro aspecto.
function computeAspectInteraction(aspectsDict){
  aspectsDict = aspectsDict || ASPECTS;
  const interaction = {};
  Object.keys(aspectsDict).forEach(name => interaction[name] = 0);
  for(const comps of Object.values(aspectsDict)){
    if(!comps) continue;
    interaction[comps[0]] = (interaction[comps[0]] || 0) + 1;
    interaction[comps[1]] = (interaction[comps[1]] || 0) + 1;
  }
  return interaction;
}
const ASPECT_INTERACTION = computeAspectInteraction();

function shortestAspectPath(start, end){
  if(start===end) return [start];
  const visited = new Set([start]);
  const queue = [[start]];
  while(queue.length){
    const path = queue.shift();
    const node = path[path.length-1];
    for(const nb of ASPECT_GRAPH[node]){
      if(nb===end) return [...path, nb];
      if(!visited.has(nb)){ visited.add(nb); queue.push([...path, nb]); }
    }
  }
  return null;
}

function exactLengthWalk(start, end, length){
  if(length < 0) return null;
  let levels = [new Set([start])];
  for(let i=0;i<length;i++){
    const next = new Set();
    for(const node of levels[levels.length-1]) for(const nb of ASPECT_GRAPH[node]) next.add(nb);
    levels.push(next);
    if(next.size===0) break;
  }
  if(levels.length <= length || !levels[length].has(end)) return null;
  const path = [end];
  let cur = end;
  for(let step=length; step>0; step--){
    const candidates = levels[step-1];
    let chosen = null;
    for(const c of candidates){ if(ASPECT_GRAPH[c].has(cur)){ chosen = c; break; } }
    if(chosen===null) return null;
    path.push(chosen);
    cur = chosen;
  }
  path.reverse();
  return path;
}

// =====================================================================
// GRID HEXAGONAL (coordenadas axiales)
// =====================================================================
const DIRECTIONS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const key = ([q,r]) => q+","+r;
const neighbors = ([q,r]) => DIRECTIONS.map(([dq,dr]) => [q+dq, r+dr]);
const hexDistance = (a,b) => { const dq=a[0]-b[0], dr=a[1]-b[1]; return (Math.abs(dq)+Math.abs(dq+dr)+Math.abs(dr))/2; };

function bfsGridPath(available, start, end, avoid){
  const ek = key(end);
  if(key(start)===ek) return [start];
  const visited = new Set([key(start)]);
  const queue = [[start]];
  while(queue.length){
    const path = queue.shift();
    const node = path[path.length-1];
    for(const nb of neighbors(node)){
      const nk = key(nb);
      if(!available.has(nk)) continue;
      if(avoid.has(nk) && nk!==ek) continue;
      if(nk===ek) return [...path, nb];
      if(!visited.has(nk)){ visited.add(nk); queue.push([...path, nb]); }
    }
  }
  return null;
}

// Busca un camino simple (sin repetir celdas) de exactamente `targetLength`
// pasos entre dos celdas, evitando `avoid`. Permite "zigzaguear" cuando la
// distancia directa no alcanza para la cadena de aspectos necesaria.
function findPathOfLength(available, avoid, start, end, targetLength, maxExplore){
  const endK = key(end);
  let explored = 0;
  const visited = new Set([key(start)]);
  const path = [start];

  function dfs(current, remaining){
    explored++;
    if(explored > maxExplore) return null;
    if(remaining === 0) return key(current) === endK ? path.slice() : null;
    if(hexDistance(current, end) > remaining) return null; // poda: no llega a tiempo
    for(const nb of neighbors(current)){
      const nk = key(nb);
      if(nk === endK){
        if(remaining !== 1) continue; // solo se llega al destino en el último paso
      } else {
        if(!available.has(nk) || avoid.has(nk) || visited.has(nk)) continue;
      }
      visited.add(nk);
      path.push(nb);
      const res = dfs(nb, remaining - 1);
      if(res) return res;
      path.pop();
      visited.delete(nk);
      if(explored > maxExplore) return null;
    }
    return null;
  }

  return dfs(start, targetLength);
}

// =====================================================================
// SOLVER (árbol incremental con ramificación + rotación de pares
// iniciales + ranking por celdas usadas)
// =====================================================================

// Intenta conectar dos celdas ya ubicadas en el tablero (cada una con un
// aspecto ya definido), evitando pasar por cualquier celda ya ocupada
// por otra conexión. Prueba primero el camino más corto y, si la cadena
// de aspectos no encaja en esa longitud, va probando caminos más largos
// (zigzag) hasta encontrar uno que sí calce.
function tryConnectCells(trulyAvailable, occupied, fromCoord, fromAspect, toCoord, toAspect){
  const MAX_EXTRA = 12;     // cuánto zigzag extra se permite probar
  const MAX_EXPLORE = 4000; // límite de nodos explorados por búsqueda, para no colgar el navegador

  const fromK = key(fromCoord), toK = key(toCoord);
  const avoidCells = new Set([...occupied].filter(k => k!==fromK && k!==toK));

  const minPath = bfsGridPath(trulyAvailable, fromCoord, toCoord, avoidCells);
  if(!minPath) return null;
  const minLen = minPath.length - 1;

  for(let L = minLen; L <= minLen + MAX_EXTRA; L++){
    const chain = exactLengthWalk(fromAspect, toAspect, L);
    if(!chain) continue; // esta longitud no sirve para la cadena de aspectos
    const path = (L === minLen) ? minPath : findPathOfLength(trulyAvailable, avoidCells, fromCoord, toCoord, L, MAX_EXPLORE);
    if(path) return { path, chain };
  }
  return null;
}

// Arma un árbol de conexiones arrancando por el par (t1, t2): primero
// calcula ese camino, y recién después va sumando el resto de los
// aspectos fijos de a uno, probando conectar cada nuevo aspecto tanto
// contra los aspectos ya sumados como contra cualquier celda intermedia
// de los caminos ya trazados (así puede "ramificar" en vez de ir
// siempre aspecto final contra aspecto final).
function buildTreeStartingWith(cellsMap, terminals, trulyAvailable, t1, t2){
  const MAX_ATTACH_CANDIDATES = 8; // cuántos puntos de anclaje cercanos se prueban por aspecto nuevo

  // Todas las celdas fijas son obstáculo desde el arranque: ninguna
  // conexión debe atravesar el aspecto fijo de otra investigación.
  const occupied = new Set(terminals.map(t => key([t.q,t.r])));
  const treeNodes = new Map(); // clave de celda -> aspecto, solo nodos ya conectados al árbol
  const edges = [];
  const warnings = [];

  function addPathToTree(fromNode, toNode, res){
    edges.push({ a: fromNode, b: toNode, path: res.path, chain: res.chain });
    res.path.forEach((coord, idx) => {
      const ck = key(coord);
      occupied.add(ck);
      if(cellsMap.get(ck).state !== 'fixed'){
        treeNodes.set(ck, res.chain[idx]);
      }
    });
  }

  treeNodes.set(key([t1.q,t1.r]), t1.aspect);
  treeNodes.set(key([t2.q,t2.r]), t2.aspect);

  const firstRes = tryConnectCells(trulyAvailable, occupied, [t1.q,t1.r], t1.aspect, [t2.q,t2.r], t2.aspect);
  if(firstRes){
    addPathToTree(t1, t2, firstRes);
  } else {
    warnings.push(`No encontré espacio libre para conectar ${t1.aspect} (${t1.q}, ${t1.r}) con ${t2.aspect} (${t2.q}, ${t2.r}): todas las rutas están ocupadas o no alcanzan. Liberá más celdas del tablero.`);
  }

  let remaining = terminals.filter(t => t !== t1 && t !== t2);

  while(remaining.length){
    // El próximo aspecto a sumar es el geométricamente más cercano a
    // algún nodo que ya está en el árbol (aspecto o celda intermedia).
    let pick = null;
    for(const t of remaining){
      let bestDist = Infinity;
      for(const ck of treeNodes.keys()){
        const [q,r] = ck.split(',').map(Number);
        const d = hexDistance([t.q,t.r],[q,r]);
        if(d < bestDist) bestDist = d;
      }
      if(!pick || bestDist < pick.bestDist) pick = { t, bestDist };
    }
    const t = pick.t;
    remaining = remaining.filter(x => x !== t);

    // Candidatos de anclaje: cualquier nodo ya en el árbol (aspecto
    // fijo o celda intermedia de un camino ya trazado), del más cercano
    // al más lejano.
    const candidates = [...treeNodes.entries()]
      .map(([ck,asp]) => { const [q,r] = ck.split(',').map(Number); return { q, r, aspect: asp, d: hexDistance([t.q,t.r],[q,r]) }; })
      .sort((x,y) => x.d - y.d)
      .slice(0, MAX_ATTACH_CANDIDATES);

    let best = null;
    for(const cand of candidates){
      const res = tryConnectCells(trulyAvailable, occupied, [t.q,t.r], t.aspect, [cand.q,cand.r], cand.aspect);
      if(res){
        const newCells = res.path.length - 2; // celdas intermedias nuevas que aporta este candidato
        if(!best || newCells < best.newCells) best = { cand, res, newCells };
      }
    }

    let connected = false;
    if(best){
      addPathToTree(t, { q: best.cand.q, r: best.cand.r, aspect: best.cand.aspect }, best.res);
      connected = true;
    }

    if(!connected){
      const ref = candidates[0] ? shortestAspectPath(t.aspect, candidates[0].aspect) : null;
      warnings.push(`No se pudo conectar ${t.aspect} (${t.q}, ${t.r}) con el resto de la red${ref ? `. Camino mínimo de aspectos de referencia: ${ref.join(' → ')}` : ''}. Probá liberar más celdas.`);
      // Lo dejamos como semilla suelta igual, por si otro aspecto que
      // se sume más adelante logra alcanzarlo desde otro lado.
      treeNodes.set(key([t.q,t.r]), t.aspect);
    }
  }

  // -------------------------------------------------------------------
  // Pasada de "atajos": el armado de arriba es voraz y depende del
  // orden en que se van sumando los aspectos, así que puede pasar que
  // dos ramas terminen corriendo cerca una de la otra sin enterarse.
  // Acá revisamos, para cada rama que no tenga nada colgando de ella,
  // si conectarla a algún otro nodo del árbol (en vez de a su punto de
  // anclaje original) usa menos celdas nuevas; si es así, la reconectamos.
  relaxTree(cellsMap, trulyAvailable, edges, treeNodes, occupied);

  // Pasada de "puentes": revisa, celda por celda dentro de cada rama,
  // si ya quedó pegada a otra celda del árbol con un aspecto
  // compatible, y si es así poda el resto de la rama ahí. Corre
  // después de relaxTree (que puede haber movido anclajes y creado
  // nuevas adyacencias) y una vez más relaxTree después, por si el
  // recorte habilita a su vez otro acortamiento.
  bridgeTree(cellsMap, edges, treeNodes, occupied);
  relaxTree(cellsMap, trulyAvailable, edges, treeNodes, occupied);

  // Pasada de "celda redundante": ahora que ya se probaron todos los
  // reanclajes y atajos posibles, revisa si dos ramas distintas (raíz
  // incluida) terminaron necesitando, cada una por su lado, una celda
  // con el mismo rol cuando con una sola, compartida, alcanza para las dos.
  eliminateRedundantCells(cellsMap, edges, treeNodes, occupied);

  const intermediateEntries = [...treeNodes.entries()].filter(([ck]) => cellsMap.get(ck).state !== 'fixed');
  const cellsUsed = intermediateEntries.length;
  const complexityUsed = intermediateEntries.reduce((sum, [,asp]) => sum + (ASPECT_COMPLEXITY[asp] || 0), 0);
  return { edges, assignment: new Map(treeNodes), warnings, cellsUsed, complexityUsed };
}

// Intenta acortar un árbol ya armado buscando, para cada rama "hoja"
// (ninguna otra rama cuelga de sus celdas intermedias), un punto de
// anclaje alternativo en el resto del árbol que la conecte con menos
// celdas nuevas que su punto de anclaje actual. Si lo encuentra,
// reemplaza esa rama por el atajo. Corre unas pocas rondas por si un
// atajo habilita a su vez otro (por ejemplo, tras acortar una rama, la
// siguiente puede engancharse a alguna de sus celdas nuevas).
function relaxTree(cellsMap, trulyAvailable, edges, treeNodes, occupied){
  const MAX_ROUNDS = 2;
  const MAX_RELAX_CANDIDATES = 10;

  for(let round = 0; round < MAX_ROUNDS; round++){
    let improvedAny = false;

    for(let i = 1; i < edges.length; i++){
      const edge = edges[i];
      const t = edge.a; // el terminal que se sumó al árbol con esta rama
      const ownedCoords = edge.path.slice(1, -1).map(c => key(c)); // celdas propias de esta rama
      if(ownedCoords.length === 0) continue; // ya conecta directo, no hay nada que acortar

      // Si alguna otra rama usa una celda de esta como su punto de
      // anclaje, esta rama no es una "hoja": no la tocamos, porque
      // acortarla podría dejar colgada a la otra.
      const anchoredCoords = new Set(edges.filter((_, j) => j !== i).map(e => key([e.b.q, e.b.r])));
      const isLeaf = !ownedCoords.some(ck => anchoredCoords.has(ck));
      if(!isLeaf) continue;

      // Liberamos temporalmente las celdas propias de esta rama para
      // que el nuevo intento pueda pasar por ellas si le conviene.
      const occupiedWithoutOwn = new Set(occupied);
      ownedCoords.forEach(ck => occupiedWithoutOwn.delete(ck));

      const ownedSet = new Set(ownedCoords);
      const tKey = key([t.q, t.r]);
      const candidates = [...treeNodes.entries()]
        .filter(([ck]) => !ownedSet.has(ck) && ck !== tKey)
        .map(([ck, asp]) => { const [q, r] = ck.split(',').map(Number); return { q, r, aspect: asp, d: hexDistance([t.q,t.r],[q,r]) }; })
        .sort((x, y) => x.d - y.d)
        .slice(0, MAX_RELAX_CANDIDATES);

      const currentNewCells = ownedCoords.length;
      let best = null;
      for(const cand of candidates){
        if(cand.q === edge.b.q && cand.r === edge.b.r) continue; // mismo destino que ya tiene
        const res = tryConnectCells(trulyAvailable, occupiedWithoutOwn, [t.q,t.r], t.aspect, [cand.q,cand.r], cand.aspect);
        if(res){
          const newCells = res.path.length - 2;
          if(newCells < currentNewCells && (!best || newCells < best.newCells)){
            best = { cand, res, newCells };
          }
        }
      }

      if(best){
        ownedCoords.forEach(ck => { occupied.delete(ck); treeNodes.delete(ck); });
        edges[i] = { a: t, b: { q: best.cand.q, r: best.cand.r, aspect: best.cand.aspect }, path: best.res.path, chain: best.res.chain };
        best.res.path.forEach((coord, idx) => {
          const ck = key(coord);
          occupied.add(ck);
          if(cellsMap.get(ck).state !== 'fixed'){
            treeNodes.set(ck, best.res.chain[idx]);
          }
        });
        improvedAny = true;
      }
    }

    if(!improvedAny) break;
  }
}

// Pasada de "puentes cortos": a diferencia de relaxTree (que descarta
// toda la rama y busca desde cero un nuevo camino completo hacia algún
// nodo del árbol, lo cual exige encontrar una cadena de aspectos de una
// longitud EXACTA que calce con la distancia en la grilla), acá vamos
// celda por celda a lo largo del camino ya construido de cada rama y
// nos preguntamos algo más simple: ¿esta celda ya quedó pegada, en el
// tablero, a otra celda que también es parte del árbol (de otra rama,
// o del tramo raíz), y esos dos aspectos combinan directamente? Si es
// así, no hace falta seguir cadena abajo: podamos el resto de la rama
// ahí mismo y la empalmamos con esa celda vecina. Esto agarra atajos
// que relaxTree se puede perder porque no dependen de recalcular una
// ruta entera, solo de una adyacencia física + un enlace válido del
// árbol de combinación.
function bridgeTree(cellsMap, edges, treeNodes, occupied){
  const MAX_ROUNDS = 3;

  function aspectAt(ck, coord){
    const cell = cellsMap.get(ck);
    if(cell && cell.state === 'fixed') return cell.aspect;
    if(treeNodes.has(ck)) return treeNodes.get(ck);
    return null;
  }

  for(let round = 0; round < MAX_ROUNDS; round++){
    let improvedAny = false;

    for(let i = 1; i < edges.length; i++){
      const edge = edges[i];
      const ownedCoords = edge.path.slice(1, -1).map(c => key(c));
      if(ownedCoords.length < 2) continue; // ya es lo más corto posible

      // Igual que en relaxTree: si otra rama cuelga de una celda de
      // esta, no la tocamos.
      const anchoredCoords = new Set(edges.filter((_, j) => j !== i).map(e => key([e.b.q, e.b.r])));
      const isLeaf = !ownedCoords.some(ck => anchoredCoords.has(ck));
      if(!isLeaf) continue;

      const ownedSet = new Set(ownedCoords);
      const tKey = key([edge.a.q, edge.a.r]);
      let shortcut = null;

      // Recorremos la rama desde su arranque (la celda más cercana al
      // aspecto que se sumó) hacia su punto de anclaje actual, y nos
      // quedamos con el primer punto donde ya se puede saltar afuera:
      // así se maximiza cuánto se poda.
      for(let p = 1; p < ownedCoords.length && !shortcut; p++){
        const coord = edge.path[p];
        const aspectHere = edge.chain[p];
        for(const nb of neighbors(coord)){
          const nk = key(nb);
          if(nk === tKey) continue;              // el propio arranque de la rama, no es atajo
          if(ownedSet.has(nk)) continue;          // sigue siendo esta misma rama
          if(p+1 < edge.path.length && key(edge.path[p+1]) === nk) continue; // el siguiente paso natural, no es un atajo nuevo
          const nbAspect = aspectAt(nk, nb);
          if(!nbAspect) continue;                 // esa celda no forma parte del árbol todavía
          if(!ASPECT_GRAPH[aspectHere] || !ASPECT_GRAPH[aspectHere].has(nbAspect)) continue;
          shortcut = { p, coord: nb, aspect: nbAspect };
          break;
        }
      }

      if(shortcut){
        const dropped = ownedCoords.slice(shortcut.p); // celdas que dejan de hacer falta
        dropped.forEach(ck => { occupied.delete(ck); treeNodes.delete(ck); });
        edge.path = edge.path.slice(0, shortcut.p + 1).concat([shortcut.coord]);
        edge.chain = edge.chain.slice(0, shortcut.p + 1).concat([shortcut.aspect]);
        edge.b = { q: shortcut.coord[0], r: shortcut.coord[1], aspect: shortcut.aspect };
        improvedAny = true;
      }
    }

    if(!improvedAny) break;
  }
}

// Pasada de "celda redundante": el caso que bridgeTree no puede
// arreglar es cuando la adyacencia útil aparece justo en la ÚLTIMA
// celda de una rama hoja (la que ya se conecta directo al resto del
// árbol) — ahí no hay nada que podar del lado de esa rama, porque esa
// celda ya es indispensable. Pero puede pasar que sea la OTRA rama
// (incluida la raíz, que no se puede tocar en sus extremos) la que
// tiene una celda de sobra: si el tramo raíz necesita, por ejemplo,
// un "Terra" pegado a Vitreus para seguir camino, y la rama hoja YA
// va a poner un "Terra" propio pegado a Vitreus (para llegar ella
// misma), esas dos celdas de "Terra" son redundantes entre sí — con
// una sola alcanza para las dos. Acá revisamos cada celda intermedia
// de cada rama (raíz incluida, pero sin tocar sus extremos) y nos
// preguntamos: ¿ya hay otra celda distinta, puesta por otra rama, que
// queda pegada tanto a la celda anterior como a la siguiente de esta
// cadena, con aspectos que combinan igual de bien? Si es así, esta
// celda sobra: la sacamos y reusamos la que ya estaba puesta.
function eliminateRedundantCells(cellsMap, edges, treeNodes, occupied){
  const MAX_ROUNDS = 3;
  const sharedCoords = new Set(); // celdas que ya pasaron a ser compartidas: no se vuelven a tocar

  function aspectAt(ck){
    const cell = cellsMap.get(ck);
    if(cell && cell.state === 'fixed') return cell.aspect;
    if(treeNodes.has(ck)) return treeNodes.get(ck);
    return null;
  }

  for(let round = 0; round < MAX_ROUNDS; round++){
    let improvedAny = false;

    for(const edge of edges){
      // path[0] y path[length-1] son los extremos (terminal o punto de
      // anclaje), no celdas propias descartables: solo se revisan las
      // posiciones intermedias.
      for(let p = 1; p < edge.path.length - 1; p++){
        const ck = key(edge.path[p]);
        if(sharedCoords.has(ck)) continue; // ya es una celda compartida, no se toca de nuevo

        const before = edge.path[p-1];
        const after = edge.path[p+1];
        const aspBefore = edge.chain[p-1];
        const aspAfter = edge.chain[p+1];

        let replacement = null;
        for(const nb of neighbors(before)){
          const nk = key(nb);
          if(nk === ck) continue; // la celda propia, no es un reemplazo
          const nbAspect = aspectAt(nk);
          if(!nbAspect) continue; // esa celda no forma parte del árbol
          if(!ASPECT_GRAPH[aspBefore] || !ASPECT_GRAPH[aspBefore].has(nbAspect)) continue;
          if(!ASPECT_GRAPH[nbAspect] || !ASPECT_GRAPH[nbAspect].has(aspAfter)) continue;
          // también tiene que quedar pegada a la celda siguiente
          if(!neighbors(nb).some(x => key(x) === key(after))) continue;
          replacement = { coord: nb, aspect: nbAspect };
          break;
        }

        if(replacement){
          occupied.delete(ck);
          treeNodes.delete(ck);
          edge.path[p] = replacement.coord;
          edge.chain[p] = replacement.aspect;
          sharedCoords.add(key(replacement.coord));
          improvedAny = true;
        }
      }
    }

    if(!improvedAny) break;
  }
}

// Genera varias soluciones candidatas —una por cada par inicial posible
// (con 3 aspectos: A→B luego C, B→C luego A, A→C luego B; con más
// aspectos, todos los pares posibles)— y las devuelve ordenadas primero
// por menos advertencias y después por menos celdas intermedias usadas
function solveBoard(cells){
  const terminals = [...cells.values()].filter(c => c.state==='fixed');
  if(terminals.length < 2){
    return [{ edges: [], assignment: new Map(), warnings: ['Fijá al menos 2 aspectos en el tablero.'], cellsUsed: 0, complexityUsed: 0 }];
  }
  const trulyAvailable = new Set([...cells.values()].filter(c=>c.state!=='blocked').map(c=>key([c.q,c.r])));

  const results = [];
  for(let i=0;i<terminals.length;i++){
    for(let j=i+1;j<terminals.length;j++){
      results.push(buildTreeStartingWith(cells, terminals, trulyAvailable, terminals[i], terminals[j]));
    }
  }

  // Quita soluciones que terminan siendo idénticas en el tablero
  // (mismas celdas con los mismos aspectos asignados).
  const seen = new Set();
  const unique = [];
  for(const r of results){
    const fp = [...r.assignment.entries()].sort().map(([k,v]) => k+':'+v).join('|') + '#' + r.warnings.length;
    if(seen.has(fp)) continue;
    seen.add(fp);
    unique.push(r);
  }

  // Quita también soluciones que conectan los mismos aspectos con la
  // misma cadena de aspectos intermedios, pero por un camino físico
  // distinto en el tablero (ej: un resultado bordea el hueco por el
  // hexágono de arriba y otro por el de abajo). Para el jugador es la
  // misma solución, así que solo se conserva una.
  function edgeFingerprint(e){
    const aKey = `${e.a.q},${e.a.r}`;
    const bKey = `${e.b.q},${e.b.r}`;
    if(aKey <= bKey) return aKey+'>'+bKey+':'+e.chain.join('>');
    return bKey+'>'+aKey+':'+[...e.chain].reverse().join('>');
  }
  const seenStructural = new Set();
  const structurallyUnique = [];
  for(const r of unique){
    const sfp = r.edges.map(edgeFingerprint).sort().join(';') + '#' + r.warnings.length;
    if(seenStructural.has(sfp)) continue;
    seenStructural.add(sfp);
    structurallyUnique.push(r);
  }

  // Ranking: primero menos advertencias, después menos celdas
  // intermedias usadas y, a igualdad de celdas, menos peso de
  // complejidad total de los aspectos intermedios asignados (preferir
  // rutas que usan aspectos más simples de conseguir).
  structurallyUnique.sort((a,b) => {
    if(a.warnings.length !== b.warnings.length) return a.warnings.length - b.warnings.length;
    if(a.cellsUsed !== b.cellsUsed) return a.cellsUsed - b.cellsUsed;
    return a.complexityUsed - b.complexityUsed;
  });

  return structurallyUnique.slice(0, 8);
}

function iconPath(name){
  return `aspects/${name}.svg`;
}
function iconPathPng(name){
  return `aspects/${name}.png`;
}

// Handler común para el onerror de cualquier ícono (tanto <img> como
// <image> dentro de un <svg>). Primera falla: probamos el .png del
// mismo aspecto. Si el .png también falla, ya no insistimos más: lo
// escondemos y, si está dentro de una celda del tablero, marcamos la
// celda como "sin ícono" para que se note a simple vista.
function handleIconError(el, name){
  if(el.dataset.iconFallback !== 'png'){
    el.dataset.iconFallback = 'png';
    const png = iconPathPng(name);
    if(el.tagName && el.tagName.toLowerCase() === 'image'){
      el.setAttribute('href', png);
    } else {
      el.src = png;
    }
    return;
  }
  el.style.display = 'none';
  const cellGroup = el.closest ? el.closest('.cell') : null;
  if(cellGroup) cellGroup.classList.add('icon-missing');
}

// =====================================================================
// ÁRBOL DE ASPECTOS — layout de grafo con d3-force
// =====================================================================
function computeAspectTiers(aspectsDict){
  aspectsDict = aspectsDict || ASPECTS;
  const tier = {};
  function getTier(name){
    if(tier[name] !== undefined) return tier[name];
    const comps = aspectsDict[name];
    if(!comps){ tier[name] = 0; return 0; }
    const t = 1 + Math.max(getTier(comps[0]), getTier(comps[1]));
    tier[name] = t;
    return t;
  }
  Object.keys(aspectsDict).forEach(getTier);
  return tier;
}

let treeSimulation = null;
// Guarda la última posición conocida de cada nodo (aspectos y joints)
// entre renders, para no perder el acomodo manual cada vez que se abre
// la pestaña o se tilda/destilda un mod. Vive mientras dure la sesión
// de la página (se pierde al recargar).
const treeNodePositions = new Map();

// Lee qué mods están tildados en la lista de checkboxes de la pestaña.
function getEnabledMods(){
  const enabled = new Set();
  document.querySelectorAll('.mod-checkbox:checked').forEach(cb => {
    enabled.add(cb.getAttribute('data-mod'));
  });
  return enabled;
}

// Combina los aspectos base con los de los mods tildados en `enabledMods`
// (un Set de nombres de mod, ej. nuevo Set(["Forbidden Magic"])).
function buildCombinedAspects(enabledMods){
  if(!enabledMods || enabledMods.size === 0) return ASPECTS;
  const combined = { ...ASPECTS };
  for(const [name, info] of Object.entries(EXTRA_ASPECTS)){
    if(enabledMods.has(info.mod)) combined[name] = info.comps;
  }
  return combined;
}

// Diccionario de aspectos "activo" en este momento (base + los mods
// tildados), usado por el resolvedor: la lista de aspectos para fijar
// en el tablero y el grafo de conexiones del solver. Se recalcula cada
// vez que se tilda/destilda un checkbox de mod.
let activeAspectsDict = ASPECTS;

function refreshActiveAspects(){
  activeAspectsDict = buildCombinedAspects(getEnabledMods());
  ASPECT_GRAPH = buildGraph(activeAspectsDict);
  ASPECT_COMPLEXITY = computeAspectComplexity(activeAspectsDict);
  return activeAspectsDict;
}

// Corta un segmento que va de (x0,y0) hacia (x1,y1) a una distancia `r`
// del punto de partida, siguiendo esa misma dirección. Se usa para que
// las curvas no arranquen/terminen debajo del círculo de cada aspecto.
function trimTowards(x0, y0, x1, y1, r){
  const dx = x1 - x0, dy = y1 - y0;
  const dist = Math.sqrt(dx*dx + dy*dy) || 1;
  return [x0 + (dx/dist) * r, y0 + (dy/dist) * r];
}

function renderTreeGraph(){
  const container = document.getElementById('treeMapContainer');

  // Antes de tirar el gráfico viejo, guardamos dónde había quedado
  // parado cada nodo (incluidos los joints) para poder retomar desde
  // ahí la próxima vez, en lugar de volver a barajar todo.
  if(treeSimulation){
    for(const n of treeSimulation.nodes()) treeNodePositions.set(n.id, { x: n.x, y: n.y });
    treeSimulation.stop();
    treeSimulation = null;
  }
  container.innerHTML = '';

  const infoPanel = document.getElementById('treeAspectInfo');
  if(infoPanel){ infoPanel.classList.add('hidden'); infoPanel.innerHTML = ''; }

  const enabledMods = getEnabledMods();
  const combinedAspects = buildCombinedAspects(enabledMods);

  const tiers = computeAspectTiers(combinedAspects);
  const complexity = computeAspectComplexity(combinedAspects);
  const interaction = computeAspectInteraction(combinedAspects);
  const pad = 26;

  // El "viewBox" es lo que se ve en pantalla al abrir la pestaña; el
  // "mundo" es el lienzo real donde vive la simulación de físicas,
  // bastante más grande para que los aspectos no choquen contra el
  // borde. Con el zoom/pan de más abajo se puede navegar todo el mundo
  // aunque no entre entero en la ventana.
  // Medimos el div contenedor real (menos su padding) para que el <svg>
  // lo llene exacto y no se vea un cuadrado más chico flotando adentro.
  const containerStyle = getComputedStyle(container);
  const padX = parseFloat(containerStyle.paddingLeft || 0) + parseFloat(containerStyle.paddingRight || 0);
  const padY = parseFloat(containerStyle.paddingTop || 0) + parseFloat(containerStyle.paddingBottom || 0);
  const viewWidth  = Math.max(320, Math.round(container.clientWidth - padX) || 700);
  const viewHeight = Math.max(320, Math.round(container.clientHeight - padY) || 520);

  // El tamaño del círculo de cada aspecto refleja su peso de
  // interacción: en cuántas combinaciones distintas se usa como
  // componente. El color/borde marca si es un aspecto primario, un
  // compuesto de Thaumcraft base, o un aspecto agregado por un mod.
  const MIN_R = 12, MAX_R = 26;
  const maxInteraction = Math.max(1, ...Object.values(interaction));
  const nodes = Object.keys(combinedAspects).map(name => {
    const w = interaction[name] || 0;
    const r = MIN_R + (w / maxInteraction) * (MAX_R - MIN_R);
    const isExtra = EXTRA_ASPECTS.hasOwnProperty(name);
    const node = { id: name, tier: tiers[name], interaction: w, r, isExtra, mod: isExtra ? EXTRA_ASPECTS[name].mod : null };
    const saved = treeNodePositions.get(name);
    if(saved){ node.x = saved.x; node.y = saved.y; }
    return node;
  });

  // El mundo crece con la cantidad de aspectos que haya que acomodar
  // (más grande si se tildan mods), para que siempre haya lugar de sobra.
  const worldWidth  = Math.max(1200, nodes.length * 22);
  const worldHeight = Math.max(850, nodes.length * 16);

  const links = [];
  for(const [name, comps] of Object.entries(combinedAspects)){
    if(!comps) continue;
    // La flecha va desde cada componente hacia el aspecto que forman
    // (ej: Aer → Motus, Ordo → Motus), mostrando "esto se combina en aquello".
    links.push({ source: comps[0], target: name });
    links.push({ source: comps[1], target: name });
  }

  // Los links de `links` (usados para dibujar) apuntan a los aspectos
  // por nombre; los resolvemos acá mismo a los objetos-nodo reales para
  // que d.source/d.target tengan siempre x,y actualizados, sin depender
  // de que d3.forceLink los resuelva (eso solo pasa con physicsLinks).
  const nodesById = new Map(nodes.map(n => [n.id, n]));
  links.forEach(l => {
    l.source = nodesById.get(l.source);
    l.target = nodesById.get(l.target);
  });

  // Cada flecha tiene un nodo "joint" invisible en su punto medio que
  // participa de la simulación de físicas y sirve de punto de control
  // para dibujarla como curva (así queda curva y no una línea recta,
  // sin que el usuario tenga que moverlo a mano). La clave del joint
  // se arma con los nombres de los aspectos que conecta, para poder
  // recuperar su posición guardada aunque cambie el orden de los links.
  const jointNodes = links.map(l => {
    const jid = `joint:${l.source.id}->${l.target.id}`;
    const node = { id: jid, isJoint: true };
    const saved = treeNodePositions.get(jid);
    if(saved){ node.x = saved.x; node.y = saved.y; }
    return node;
  });
  links.forEach((l, i) => { l.joint = jointNodes[i]; });

  const physicsLinks = [];
  links.forEach((l, i) => {
    physicsLinks.push({ source: l.source.id, target: jointNodes[i].id, half: true });
    physicsLinks.push({ source: jointNodes[i].id, target: l.target.id, half: true });
  });

  const allSimNodes = nodes.concat(jointNodes);

  const svg = d3.select(container).append('svg')
    .attr('viewBox', `0 0 ${viewWidth} ${viewHeight}`)
    .attr('width', viewWidth).attr('height', viewHeight);

  // Todo el contenido va adentro de este <g> para poder moverlo/escalarlo
  // en conjunto con el pan y el zoom (rueda del mouse, pellizco táctil,
  // o arrastrando el fondo vacío del gráfico).
  const zoomLayer = svg.append('g').attr('class', 'zoom-layer');

  zoomLayer.append('defs').append('marker')
    .attr('id', 'arrowhead')
    .attr('viewBox', '0 0 10 10')
    .attr('refX', 8.5)
    .attr('refY', 5)
    .attr('markerWidth', 6.5)
    .attr('markerHeight', 6.5)
    .attr('orient', 'auto-start-reverse')
    .append('path')
    .attr('d', 'M 0 0 L 10 5 L 0 10 z')
    .attr('fill', '#8a7ca8');

  const pathSel = zoomLayer.append('g')
    .selectAll('path')
    .data(links)
    .join('path')
    .attr('fill', 'none')
    .attr('stroke', '#8a7ca8')
    .attr('stroke-width', 1.6)
    .attr('opacity', 0.65)
    .attr('marker-end', 'url(#arrowhead)');

  const jointSel = zoomLayer.append('g')
    .selectAll('circle')
    .data(jointNodes)
    .join('circle')
    .attr('r', 6)
    .attr('class', 'joint-handle');

  const nodeSel = zoomLayer.append('g')
    .selectAll('g')
    .data(nodes)
    .join('g')
    .style('cursor', 'grab');

  function fillColor(d){
    if(d.isExtra) return '#1c2f36';
    return d.tier === 0 ? '#332a49' : '#241d33';
  }
  function strokeColor(d){
    if(d.isExtra) return '#5ab0c9';
    return d.tier === 0 ? '#c9a227' : '#4a3d63';
  }
  function strokeWidth(d){
    return (d.tier === 0 || d.isExtra) ? 2.5 : 1.5;
  }

  nodeSel.append('circle')
    .attr('r', d => d.r)
    .attr('fill', fillColor)
    .attr('stroke', strokeColor)
    .attr('stroke-width', strokeWidth);

  nodeSel.append('image')
    .attr('href', d => iconPath(d.id))
    .attr('width', d => d.r * 1.44)
    .attr('height', d => d.r * 1.44)
    .attr('x', d => -(d.r * 1.44) / 2)
    .attr('y', d => -(d.r * 1.44) / 2)
    .style('pointer-events', 'none')
    .on('error', function(event, d){ handleIconError(this, d.id); });

  nodeSel.append('text')
    .text(d => d.id)
    .attr('y', d => d.r + 13)
    .attr('text-anchor', 'middle')
    .attr('font-size', 10)
    .attr('fill', '#cfc3a3')
    .attr('font-family', "'JetBrains Mono', monospace")
    .style('pointer-events', 'none');

  // ---- Selección de aspecto: muestra el detalle de composición ----
  let selectedId = null;

  function clearSelection(){
    selectedId = null;
    nodeSel.select('circle')
      .attr('stroke', strokeColor)
      .attr('stroke-width', strokeWidth);
    pathSel.attr('opacity', 0.65);
    if(infoPanel){ infoPanel.classList.add('hidden'); infoPanel.innerHTML = ''; }
  }

  function applySelection(d){
    selectedId = d.id;
    nodeSel.select('circle')
      .attr('stroke', n => n.id === d.id ? '#e0bc4a' : strokeColor(n))
      .attr('stroke-width', n => n.id === d.id ? 3.5 : strokeWidth(n));
    pathSel.attr('opacity', l => (l.source.id === d.id || l.target.id === d.id) ? 1 : 0.18);

    if(infoPanel){
      const breakdown = computePrimalBreakdown(d.id, combinedAspects);
      const parts = Object.entries(breakdown).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const breakdownStr = parts.map(([n, c]) => `${c} ${n}`).join(', ');
      const modLine = d.isExtra ? `<div class="meta">Aspecto de mod: ${d.mod}</div>` : '';
      infoPanel.innerHTML = `
        <div class="title"><img src="${iconPath(d.id)}" alt="" onerror="handleIconError(this, '${d.id}')">${d.id}</div>
        <div class="breakdown">${breakdownStr}</div>
        <div class="meta">Nivel ${d.tier} · Complejidad ${complexity[d.id]}</div>
        ${modLine}
      `;
      infoPanel.classList.remove('hidden');
    }
  }

  nodeSel.on('click', function(event, d){
    event.stopPropagation();
    if(selectedId === d.id){ clearSelection(); return; }
    applySelection(d);
  });
  svg.on('click', () => clearSelection());

  const simulation = d3.forceSimulation(allSimNodes)
    .force('link', d3.forceLink(physicsLinks).id(d => d.id).distance(4).strength(0.99))
    .force('charge', d3.forceManyBody().strength(d => d.isJoint ? -15 : -260))
    .force('collide', d3.forceCollide(d => d.isJoint ? 3 : d.r + 10))
    .force('center', d3.forceCenter(worldWidth/2, worldHeight/2))
    .force('x', d3.forceX(worldWidth/2).strength(d => d.isJoint ? 0.015 : 0.03))
    .force('y', d3.forceY(worldHeight/2).strength(d => d.isJoint ? 0.015 : 0.03));

  simulation.on('tick', () => {
    for(const n of allSimNodes){
      n.x = Math.max(pad, Math.min(worldWidth - pad, n.x));
      n.y = Math.max(pad, Math.min(worldHeight - pad, n.y));
    }
    pathSel.attr('d', d => {
      const rS = d.source.r, rT = d.target.r + 3;
      const [sx, sy] = trimTowards(d.source.x, d.source.y, d.joint.x, d.joint.y, rS);
      const [ex, ey] = trimTowards(d.target.x, d.target.y, d.joint.x, d.joint.y, rT);
      return `M ${sx},${sy} Q ${d.joint.x},${d.joint.y} ${ex},${ey}`;
    });
    jointSel.attr('cx', d => d.x).attr('cy', d => d.y);
    nodeSel.attr('transform', d => `translate(${d.x},${d.y})`);
  });

  function dragstarted(event, d){
    if(!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x; d.fy = d.y;
    d3.select(this).style('cursor', 'grabbing');
  }
  function dragged(event, d){
    d.fx = event.x; d.fy = event.y;
  }
  function dragended(event, d){
    if(!event.active) simulation.alphaTarget(0);
    d.fx = null; d.fy = null;
    d3.select(this).style('cursor', 'grab');
  }
  const dragBehavior = d3.drag().on('start', dragstarted).on('drag', dragged).on('end', dragended);
  nodeSel.call(dragBehavior);
  // Los joints NO son arrastrables ni clickeables a propósito: son solo
  // guías visuales de la física, no un control manual.

  // ---- Pan y zoom del lienzo ----
  // Al arrastrar el fondo vacío se mueve la vista; con la rueda del mouse
  // o pellizcando (táctil) se hace zoom. Como el drag de los aspectos
  // está atado directamente a cada nodo, d3 lo prioriza por sobre el
  // pan del fondo, así que ambos gestos conviven sin pisarse.
  const zoom = d3.zoom()
    .scaleExtent([0.35, 3.5])
    .translateExtent([[-worldWidth*0.2, -worldHeight*0.2], [worldWidth*1.2, worldHeight*1.2]])
    .on('zoom', (event) => {
      zoomLayer.attr('transform', event.transform);
    });
  svg.call(zoom);

  // Vista inicial: encuadra todo el "mundo" dentro de lo visible, con un
  // margen chico, para que al abrir la pestaña se vea el gráfico entero.
  const fitScale = Math.min(viewWidth / worldWidth, viewHeight / worldHeight) * 0.94;
  const fitTransform = d3.zoomIdentity
    .translate((viewWidth - worldWidth * fitScale) / 2, (viewHeight - worldHeight * fitScale) / 2)
    .scale(fitScale);
  svg.call(zoom.transform, fitTransform);

  treeSimulation = simulation;
}

// =====================================================================
// ESTADO Y RENDER
// =====================================================================
let cells = new Map();
let solutions = [];
let currentSolutionIndex = 0;
let solution = null;
let rotation = 0;
const SIZE = 30;

// Limpia cualquier solución calculada (se usa cada vez que el tablero
// cambia, para no mostrar un resultado que ya no corresponde).
function clearSolutions(){
  solutions = [];
  currentSolutionIndex = 0;
  solution = null;
}

function buildBoard(radius){
  const map = new Map();
  for(let q=-radius; q<=radius; q++){
    for(let r=-radius; r<=radius; r++){
      if(hexDistance([0,0],[q,r]) <= radius){
        map.set(key([q,r]), { q, r, state:'empty', aspect:null });
      }
    }
  }
  return map;
}

function hexToPixel(q,r){
  return [ SIZE*Math.sqrt(3)*(q + r/2), SIZE*1.5*r ];
}

// Rota un punto (px,py) alrededor de (cx0,cy0) por un ángulo en grados.
function rotateAroundCenter(px, py, cx0, cy0, angleDeg){
  const a = ((angleDeg % 360) + 360) % 360;
  if(a === 0) return [px, py];
  const rad = a * Math.PI / 180;
  const dx = px - cx0, dy = py - cy0;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  return [cx0 + dx*cos - dy*sin, cy0 + dx*sin + dy*cos];
}

// Corners del hexágono ya rotados de forma rígida (así el grillado sigue
// encajando prolijo en cualquier ángulo, no solo múltiplos de 60°).
function hexCorners(cx, cy, cx0, cy0, angleDeg){
  const pts = [];
  for(let i=0;i<6;i++){
    const ang = Math.PI/180 * (60*i - 30);
    const px = cx + SIZE*Math.cos(ang);
    const py = cy + SIZE*Math.sin(ang);
    pts.push(rotateAroundCenter(px, py, cx0, cy0, angleDeg));
  }
  return pts.map(p => p.join(',')).join(' ');
}

function renderBoard(){
  const stage = document.getElementById('stage');

  // viewBox cuadrado, lo bastante grande como para que el tablero rotado
  // (a cualquier ángulo) nunca se salga de cuadro.
  let maxDist = 0;
  for(const c of cells.values()){
    const [x,y] = hexToPixel(c.q, c.r);
    const d = Math.hypot(x,y) + SIZE;
    if(d > maxDist) maxDist = d;
  }
  const pad = SIZE * 1.6;
  const w = 2*(maxDist + pad), h = w;
  const cx0 = w/2, cy0 = h/2;

  let svg = `<svg viewBox="0 0 ${w} ${h}" width="${Math.min(w, 820)}" height="${Math.min(h, 720)}">`;

  // líneas de conexión (debajo de las celdas), también rotadas
  if(solution && solution.edges.length){
    svg += '<g>';
    for(const e of solution.edges){
      const pts = e.path.map(([q,r]) => {
        const [x,y] = hexToPixel(q,r);
        const [rx,ry] = rotateAroundCenter(x+cx0, y+cy0, cx0, cy0, rotation);
        return `${rx},${ry}`;
      }).join(' ');
      svg += `<polyline points="${pts}" fill="none" stroke="#c9a227" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`;
    }
    svg += '</g>';
  }

  svg += '<g>';
  for(const c of cells.values()){
    const [x,y] = hexToPixel(c.q, c.r);
    const cx = x + cx0, cy = y + cy0; // centro sin rotar
    const pts = hexCorners(cx, cy, cx0, cy0, rotation); // contorno del hex, rotado
    const [icx, icy] = rotateAroundCenter(cx, cy, cx0, cy0, rotation); // centro rotado (para el ícono, sin girarlo)
    let fill = '#241d33', stroke = '#453a5c', strokeW = 1.5;
    let asp = null;

    if(c.state === 'blocked'){
      fill = '#171220'; stroke = '#2c2440';
    } else if(c.state === 'fixed'){
      asp = c.aspect;
      stroke = '#c9a227'; strokeW = 3;
    } else if(solution && solution.assignment.has(key([c.q,c.r]))){
      asp = solution.assignment.get(key([c.q,c.r]));
      stroke = '#7a6a9c'; strokeW = 1.5;
    }

    const iconSize = SIZE * 1.05;
    const cellClass = 'cell' + (c.state === 'fixed' ? ' cell-fixed' : '');

    svg += `<g class="${cellClass}" data-key="${key([c.q,c.r])}">
      <polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"><title>${asp ? asp+' ' : ''}(${c.q}, ${c.r})</title></polygon>
      ${asp ? `
        <image href="${iconPath(asp)}" x="${icx - iconSize/2}" y="${icy - iconSize/2}" width="${iconSize}" height="${iconSize}"
          style="pointer-events:none" onerror="handleIconError(this, '${asp}')" />
        <text x="${icx}" y="${icy + SIZE*0.72}" class="cell-name">${asp}</text>
      ` : ''}
    </g>`;
  }
  svg += '</g></svg>';

  stage.innerHTML = svg;
  attachCellInteractions();
}

// Arrastre unificado de un aspecto: puede arrancar desde un ítem de la
// lista (sin `sourceKey`) o desde una celda ya fija del tablero (pasando
// su `sourceKey`, para poder moverla o soltarla en el tacho). El
// fantasma que sigue al puntero es un <div> en position:fixed sobre
// todo el documento —no un elemento dentro del <svg>— así nunca se
// corta contra el borde del tablero, sea cual sea el destino.
function beginAspectDrag(aspect, startX, startY, opts){
  opts = opts || {};
  const sourceKey = opts.sourceKey || null;
  const trashEl = document.getElementById('trashZone');
  let started = false;
  let ghost = null;
  let hoverEl = null;
  let overTrash = false;

  function setHover(el){
    if(hoverEl === el) return;
    if(hoverEl) hoverEl.classList.remove('cell-drop-hover');
    hoverEl = el;
    if(hoverEl) hoverEl.classList.add('cell-drop-hover');
  }

  function cellUnderPoint(x, y){
    const el = document.elementFromPoint(x, y);
    const cellEl = el && el.closest ? el.closest('.cell') : null;
    if(!cellEl) return null;
    const k = cellEl.getAttribute('data-key');
    const c = cells.get(k);
    if(!c) return null;
    return { el: cellEl, key: k, cell: c };
  }

  function isOverTrash(x, y){
    if(!trashEl) return false;
    const r = trashEl.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function onMove(e){
    if(!started){
      // Umbral chico antes de considerar que arrancó un arrastre, así
      // un simple clic no dispara nada.
      if(Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return;
      started = true;
      ghost = document.createElement('div');
      ghost.className = 'aspect-drag-ghost';
      ghost.innerHTML = `<img src="${iconPath(aspect)}" alt="" onerror="handleIconError(this, '${aspect}')">`;
      document.body.appendChild(ghost);
      if(sourceKey){
        const sourceEl = document.querySelector(`.cell[data-key="${sourceKey}"]`);
        if(sourceEl) sourceEl.classList.add('dragging');
      }
      if(trashEl) trashEl.classList.add('drag-active');
    }
    ghost.style.left = e.clientX + 'px';
    ghost.style.top = e.clientY + 'px';

    const nowOverTrash = isOverTrash(e.clientX, e.clientY);
    if(nowOverTrash !== overTrash){
      overTrash = nowOverTrash;
      if(trashEl) trashEl.classList.toggle('drag-hover', overTrash);
    }
    if(overTrash){
      setHover(null);
    } else {
      const hit = cellUnderPoint(e.clientX, e.clientY);
      const valid = hit && hit.key !== sourceKey && hit.cell.state !== 'blocked';
      setHover(valid ? hit.el : null);
    }
  }

  function onUp(e){
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    setHover(null);
    if(ghost) ghost.remove();
    if(sourceKey){
      const sourceEl = document.querySelector(`.cell[data-key="${sourceKey}"]`);
      if(sourceEl) sourceEl.classList.remove('dragging');
    }
    if(trashEl) trashEl.classList.remove('drag-active', 'drag-hover');
    if(!started) return; // fue un clic, no un arrastre

    if(isOverTrash(e.clientX, e.clientY)){
      if(sourceKey){
        const sourceCell = cells.get(sourceKey);
        if(sourceCell){
          sourceCell.state = 'empty';
          sourceCell.aspect = null;
          clearSolutions();
          renderBoard();
          renderResults();
        }
      }
      return;
    }

    const hit = cellUnderPoint(e.clientX, e.clientY);
    if(!hit || hit.key === sourceKey || hit.cell.state === 'blocked') return;

    if(sourceKey){
      const sourceCell = cells.get(sourceKey);
      if(!sourceCell) return;
      if(hit.cell.state === 'fixed'){
        const tmp = hit.cell.aspect;
        hit.cell.aspect = sourceCell.aspect;
        sourceCell.aspect = tmp;
      } else {
        hit.cell.state = 'fixed';
        hit.cell.aspect = sourceCell.aspect;
        sourceCell.state = 'empty';
        sourceCell.aspect = null;
      }
    } else {
      hit.cell.state = 'fixed';
      hit.cell.aspect = aspect;
    }
    clearSolutions();
    renderBoard();
    renderResults();
  }

  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
}

function attachCellInteractions(){
  const stage = document.getElementById('stage');
  const svgNode = stage.querySelector('svg');
  if(!svgNode) return;
  const svgSel = d3.select(svgNode);
  const cellSel = svgSel.selectAll('.cell');

  cellSel.on('click', function(){
    handleCellClick(this.getAttribute('data-key'));
  });

  cellSel.on('pointerdown', function(event){
    const k = this.getAttribute('data-key');
    const c = cells.get(k);
    if(!c || c.state !== 'fixed') return;
    event.preventDefault();
    beginAspectDrag(c.aspect, event.clientX, event.clientY, { sourceKey: k });
  });
}

function handleCellClick(k){
  const c = cells.get(k);
  if(!c) return;
  // Fijar un aspecto ahora se hace arrastrándolo desde la lista; un
  // clic solo sirve para bloquear/desbloquear una celda vacía. Las
  // celdas con aspecto fijo se mueven o se borran arrastrando (hacia
  // otra celda o hacia el tacho), no con un clic.
  if(c.state === 'fixed') return;
  c.state = c.state === 'blocked' ? 'empty' : 'blocked';
  clearSolutions();
  renderBoard();
  renderResults();
}

function renderResults(){
  const box = document.getElementById('results');
  const nav = document.getElementById('resultNav');

  if(!solutions.length || !solution){
    box.innerHTML = '<p class="empty-note">Todavía no resolviste ninguna conexión. Fijá al menos 2 aspectos y tocá "Resolver conexiones".</p>';
    nav.classList.add('hidden');
    return;
  }

  let html = '';
  for(const w of solution.warnings){
    html += `<div class="warnbox">⚠️ ${w}</div>`;
  }
  if(solution.edges.length === 0 && solution.warnings.length === 0){
    html += '<p class="empty-note">No hay suficientes aspectos fijos todavía.</p>';
  }
  for(const e of solution.edges){
    html += `<div class="connbox">
      <strong>${e.a.aspect}</strong> (${e.a.q}, ${e.a.r}) → <strong>${e.b.aspect}</strong> (${e.b.q}, ${e.b.r})
      <div class="chain">${e.chain.join(' → ')}</div>
    </div>`;
  }
  box.innerHTML = html;

  // leyenda de aspectos en uso
  const used = new Set();
  for(const c of cells.values()) if(c.aspect) used.add(c.aspect);
  for(const asp of solution.assignment.values()) used.add(asp);
  if(used.size){
    let leg = '<div class="legend">';
    for(const asp of [...used].sort()){
      leg += `<div class="item">
        <span class="swatch">
          <img src="${iconPath(asp)}" alt="" style="width:100%;height:100%;object-fit:contain;" onerror="handleIconError(this, '${asp}')">
        </span>${asp}
      </div>`;
    }
    leg += '</div>';
    box.innerHTML += leg;
  }

  if(solutions.length > 1){
    nav.classList.remove('hidden');
    const n = solution.cellsUsed;
    const cx = solution.complexityUsed;
    document.getElementById('resultNavLabel').textContent =
      `Resultado ${currentSolutionIndex+1} de ${solutions.length} · ${n} celda${n===1?'':'s'} intermedia${n===1?'':'s'} · complejidad ${cx}`;
  } else {
    nav.classList.add('hidden');
  }
}

// =====================================================================
// INIT + EVENTOS UI
// =====================================================================
function buildAspectMenu(){
  const menu = document.getElementById('aspectMenu');
  menu.innerHTML = Object.keys(activeAspectsDict).sort().map(a => `
    <button type="button" class="aspect-item" data-aspect="${a}">
      <img class="aspect-icon" src="${iconPath(a)}" alt="" onerror="handleIconError(this, '${a}')">
      <span>${a}</span>
    </button>
  `).join('');
}

// Arrastrar un aspecto de la lista hasta una celda del tablero lo fija
// ahí. Usa Pointer Events (en vez de d3.drag) porque el origen (la
// lista, en HTML) y el destino (el tablero, un <svg> que se reconstruye
// entero en cada renderBoard) son dos árboles de DOM distintos.
function setupAspectDragToBoard(){
  const menu = document.getElementById('aspectMenu');
  menu.addEventListener('pointerdown', (ev) => {
    const btn = ev.target.closest('.aspect-item');
    if(!btn) return;
    ev.preventDefault();
    beginAspectDrag(btn.getAttribute('data-aspect'), ev.clientX, ev.clientY);
  });
}

document.getElementById('newBoardBtn').addEventListener('click', () => {
  const radius = Math.max(1, Math.min(8, parseInt(document.getElementById('radiusInput').value,10) || 3));
  document.getElementById('radiusInput').value = radius;
  cells = buildBoard(radius);
  clearSolutions();
  renderBoard();
  renderResults();
});

document.getElementById('solveBtn').addEventListener('click', () => {
  solutions = solveBoard(cells);
  currentSolutionIndex = 0;
  solution = solutions[currentSolutionIndex] || null;
  renderBoard();
  renderResults();
});

document.getElementById('prevResultBtn').addEventListener('click', () => {
  if(!solutions.length) return;
  currentSolutionIndex = (currentSolutionIndex - 1 + solutions.length) % solutions.length;
  solution = solutions[currentSolutionIndex];
  renderBoard();
  renderResults();
});

document.getElementById('nextResultBtn').addEventListener('click', () => {
  if(!solutions.length) return;
  currentSolutionIndex = (currentSolutionIndex + 1) % solutions.length;
  solution = solutions[currentSolutionIndex];
  renderBoard();
  renderResults();
});

document.getElementById('rotateLeftBtn').addEventListener('click', () => {
  rotation -= 30;
  renderBoard();
});
document.getElementById('rotateRightBtn').addEventListener('click', () => {
  rotation += 30;
  renderBoard();
});

// =====================================================================
// TABS
// =====================================================================
const tabPanels = {
  solver: document.getElementById('tab-solver'),
  tree: document.getElementById('tab-tree'),
};

function activateTab(name){
  document.querySelectorAll('#tabsBar .tab-btn').forEach(b => {
    const active = b.getAttribute('data-tab') === name;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  for(const [k, panel] of Object.entries(tabPanels)){
    panel.classList.toggle('hidden', k !== name);
  }
  if(name === 'tree'){
    renderTreeGraph();
  } else if(treeSimulation){
    // Se deja de renderizar el árbol al salir de la pestaña, para no
    // gastar ciclos de la simulación de fuerzas mientras no se ve.
    // Antes de soltarla, guardamos dónde quedó cada nodo para poder
    // retomar exactamente desde ahí la próxima vez que se abra.
    for(const n of treeSimulation.nodes()) treeNodePositions.set(n.id, { x: n.x, y: n.y });
    treeSimulation.stop();
    treeSimulation = null;
  }
}

document.getElementById('tabsBar').addEventListener('click', (ev) => {
  const btn = ev.target.closest('.tab-btn');
  if(!btn) return;
  activateTab(btn.getAttribute('data-tab'));
});

document.querySelectorAll('.mod-checkbox').forEach(cb => {
  cb.addEventListener('change', () => {
    refreshActiveAspects();
    buildAspectMenu();
    // Si algún aspecto fijado en el tablero pertenecía a un mod que se
    // acaba de destildar, lo soltamos para no dejar el tablero en un
    // estado que el resolvedor ya no puede entender.
    let boardChanged = false;
    for(const c of cells.values()){
      if(c.state === 'fixed' && !activeAspectsDict.hasOwnProperty(c.aspect)){
        c.state = 'empty';
        c.aspect = null;
        boardChanged = true;
      }
    }
    if(boardChanged) clearSolutions();
    renderBoard();
    renderResults();
    if(!tabPanels.tree.classList.contains('hidden')) renderTreeGraph();
  });
});

refreshActiveAspects();
buildAspectMenu();
setupAspectDragToBoard();
cells = buildBoard(3);
renderBoard();
renderResults();
