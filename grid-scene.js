// Three.js is pinned so the landing scene stays reproducible.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

const gold = 0xe9c75a;
const deepGold = 0x79560b;

function makeCanvasTexture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function makePaperMaterial() {
  const map = makeCanvasTexture(512, 512, (context, width, height) => {
    context.fillStyle = "#f0ece1";
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 820; i += 1) {
      const x = (i * 193.7) % width;
      const y = (i * 317.3) % height;
      context.fillStyle = i % 3 === 0 ? "rgba(110,91,67,.055)" : "rgba(255,255,255,.2)";
      context.fillRect(x, y, i % 5 === 0 ? 2 : 1, 1);
    }
    context.strokeStyle = "rgba(134,117,91,.07)";
    context.lineWidth = 1;
    for (let y = 16; y < height; y += 37) {
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(width * .32, y - 2, width * .7, y + 2, width, y - 1);
      context.stroke();
    }
  });
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map,
    roughness: .78,
    metalness: 0,
    clearcoat: .04,
    side: THREE.DoubleSide
  });
}

function makeLeatherTexture() {
  return makeCanvasTexture(512, 512, (context, width, height) => {
    context.fillStyle = "#e8e4dc";
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 1800; i += 1) {
      const x = (i * 71.9) % width;
      const y = (i * 139.3) % height;
      context.fillStyle = i % 2 ? "rgba(40,34,29,.045)" : "rgba(255,255,255,.11)";
      context.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 11 === 0 ? 2 : 1);
    }
  });
}

function makeWoodMaterial() {
  const map = makeCanvasTexture(512, 256, (context, width, height) => {
    const base = context.createLinearGradient(0, 0, width, height);
    base.addColorStop(0, "#654832");
    base.addColorStop(.48, "#79563d");
    base.addColorStop(1, "#4c382d");
    context.fillStyle = base;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 58; i += 1) {
      const y = (i * 37.7) % height;
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(width * .28, y - 8 + (i % 5) * 3, width * .66, y + 7 - (i % 4) * 3, width, y + 2);
      context.strokeStyle = i % 3 === 0 ? "rgba(216,174,126,.19)" : "rgba(27,18,14,.18)";
      context.lineWidth = i % 4 === 0 ? 2 : 1;
      context.stroke();
    }
    context.strokeStyle = "rgba(209,166,119,.15)";
    context.lineWidth = 2;
    [[102, 74], [388, 181]].forEach(([x, y]) => {
      context.beginPath();
      context.ellipse(x, y, 34, 8, -.08, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.ellipse(x, y, 18, 4, -.08, 0, Math.PI * 2);
      context.stroke();
    });
  });
  return new THREE.MeshPhysicalMaterial({ color: 0xffffff, map, roughness: .62, metalness: 0, clearcoat: .12, clearcoatRoughness: .6 });
}

function makeFabricTexture() {
  return makeCanvasTexture(256, 256, (context, width, height) => {
    context.fillStyle = "#f4f3ef";
    context.fillRect(0, 0, width, height);
    context.strokeStyle = "rgba(55,61,68,.09)";
    context.lineWidth = 1;
    for (let offset = -height; offset < width; offset += 5) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset + height, height);
      context.stroke();
      context.beginPath();
      context.moveTo(offset + height, 0);
      context.lineTo(offset, height);
      context.stroke();
    }
  });
}

function makeGlobeTexture() {
  return makeCanvasTexture(1024, 512, (context, width, height) => {
    const ocean = context.createLinearGradient(0, 0, 0, height);
    ocean.addColorStop(0, "#294459");
    ocean.addColorStop(.52, "#1c3b52");
    ocean.addColorStop(1, "#142d42");
    context.fillStyle = ocean;
    context.fillRect(0, 0, width, height);
    const continents = [
      [[105,111],[138,83],[187,69],[221,93],[253,97],[277,124],[258,151],[234,160],[220,188],[194,205],[170,181],[144,175],[125,147]],
      [[238,205],[267,214],[286,241],[278,279],[263,321],[250,366],[230,338],[223,299],[214,260],[221,228]],
      [[455,117],[489,100],[527,110],[541,131],[519,145],[486,142],[468,132]],
      [[490,151],[524,153],[545,188],[540,228],[521,268],[501,298],[482,269],[475,232],[479,190]],
      [[539,103],[589,84],[646,88],[699,104],[747,97],[788,116],[815,138],[790,157],[748,151],[715,169],[687,155],[654,168],[628,149],[599,154],[572,135]],
      [[737,222],[768,217],[797,234],[788,255],[756,260],[739,244]],
      [[854,301],[887,291],[919,307],[924,326],[895,341],[865,331]]
    ];
    continents.forEach((points, index) => {
      context.beginPath();
      points.forEach(([x, y], pointIndex) => {
        if (pointIndex === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.fillStyle = index % 2 ? "#716d55" : "#74806b";
      context.fill();
      context.strokeStyle = "rgba(32,45,43,.62)";
      context.lineWidth = 3;
      context.stroke();
    });
    context.strokeStyle = "rgba(226,232,231,.12)";
    context.lineWidth = 8;
    [[130,104,300,120],[500,89,720,105],[650,209,815,216],[275,366,341,381]].forEach(([x1,y1,x2,y2]) => {
      context.beginPath();
      context.moveTo(x1, y1);
      context.bezierCurveTo(x1 + 38, y1 - 14, x2 - 30, y2 + 12, x2, y2);
      context.stroke();
    });
  });
}

function makeLeatherMaterial(color, grainTexture) {
  return new THREE.MeshPhysicalMaterial({
    color,
    map: grainTexture,
    roughness: .72,
    metalness: 0,
    clearcoat: .08,
    clearcoatRoughness: .55
  });
}

function makeFabricMaterial(color, weaveTexture) {
  return new THREE.MeshStandardMaterial({ color, map: weaveTexture, roughness: .96, metalness: 0 });
}

function makeMetalMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: .62,
    roughness: .36,
    clearcoat: .16,
    clearcoatRoughness: .46
  });
}

function tube(points, radius, material, segments = 48, radialSegments = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radialSegments, false), material);
}

function makeRoadGeometry(curve, width, thickness, segments) {
  const positions = [];
  const indices = [];
  const half = width / 2;
  const verticesPerRow = 5;
  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    const center = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const side = new THREE.Vector3(tangent.y, -tangent.x, 0).normalize();
    const bank = Math.sin(u * Math.PI * 8) * .09;
    const left = center.clone().addScaledVector(side, -half);
    const right = center.clone().addScaledVector(side, half);
    positions.push(
      left.x, left.y, left.z + .2 - bank,
      center.x, center.y, center.z + .24,
      right.x, right.y, right.z + .2 + bank,
      left.x, left.y, left.z - thickness,
      right.x, right.y, right.z - thickness
    );
    if (i === 0) continue;
    const previous = i * verticesPerRow - verticesPerRow;
    const current = i * verticesPerRow;
    indices.push(
      previous, previous + 1, current + 1, previous, current + 1, current,
      previous + 1, previous + 2, current + 2, previous + 1, current + 2, current + 1,
      previous, current, current + 3, previous, current + 3, previous + 3,
      previous + 2, previous + 4, current + 4, previous + 2, current + 4, current + 2,
      previous + 3, current + 3, current + 4, previous + 3, current + 4, previous + 4
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeMathSymbol(kind, material) {
  const group = new THREE.Group();
  const strokes = kind === "sigma"
    ? [[[-.72,.86,0],[.72,.86,0],[-.34,.02,0],[.72,-.86,0],[-.72,-.86,0]]]
    : kind === "pi"
      ? [[[-.8,.72,0],[.8,.72,0]],[[-.5,.72,0],[-.5,-.72,0]],[[.5,.72,0],[.5,-.72,0]]]
      : [[[-.38,1,0],[-.76,.62,0],[-.48,.3,0],[-.63,-.12,0],[-.45,-.58,0],[.38,-1,0]]];
  strokes.forEach(points => group.add(tube(points,.075,material,48,10)));
  return group;
}

function makePolyhedron(material) {
  const group = new THREE.Group();
  const solid = new THREE.Mesh(new THREE.IcosahedronGeometry(.92, 1), material);
  solid.material = material.clone();
  solid.material.wireframe = true;
  group.add(solid);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), material);
  group.add(core);
  return group;
}

function makeProgressCore(ringMaterial, accentMaterial, coreMaterial) {
  const group=new THREE.Group();
  const base=new THREE.Mesh(new THREE.TorusGeometry(1.2,.12,16,120),ringMaterial);group.add(base);
  const circle=[];
  for(let i=0;i<=128;i++){const a=-Math.PI/2+i/128*Math.PI*2;circle.push([Math.cos(a)*1.2,Math.sin(a)*1.2,0]);}
  const arcGeometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(circle.map(point=>new THREE.Vector3(...point)),true),128,.145,14,true);
  const arc=new THREE.Mesh(arcGeometry,accentMaterial);arcGeometry.setDrawRange(0,0);group.add(arc);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.54,36,28),coreMaterial);group.add(core);
  const innerRing=new THREE.Mesh(new THREE.TorusGeometry(.73,.035,10,72),accentMaterial);innerRing.rotation.x=.16;group.add(innerRing);
  const milestones=[];
  for(let i=0;i<8;i++){
    const angle=-Math.PI/2+i/8*Math.PI*2;
    const marker=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),accentMaterial.clone());
    marker.position.set(Math.cos(angle)*1.2,Math.sin(angle)*1.2,.02);group.add(marker);milestones.push(marker);
  }
  const achievements=[];
  for(let i=0;i<3;i++){
    const indicator=new THREE.Mesh(new THREE.OctahedronGeometry(.14,0),accentMaterial);
    indicator.position.set(Math.cos(i*2.1)*1.68,Math.sin(i*2.1)*1.68,.16);group.add(indicator);achievements.push(indicator);
  }
  group.userData.progressVisual={arc,core,milestones,achievements,arcCount:arcGeometry.index?.count||arcGeometry.attributes.position.count};
  return group;
}

function makePlanner(coverMaterial, pageMaterial, inkMaterial, pencilMaterial, graphiteMaterial, eraserMaterial, hardwareMaterial) {
  const group=new THREE.Group();
  const cover=new THREE.Mesh(new THREE.BoxGeometry(1.55,1.9,.18),coverMaterial);group.add(cover);
  const pages=new THREE.Mesh(new THREE.BoxGeometry(1.43,1.76,.12),pageMaterial);pages.position.z=.13;group.add(pages);
  for(let i=0;i<6;i++){
    const line=new THREE.Mesh(new THREE.BoxGeometry(.92,.018,.012),inkMaterial);
    line.position.set(.12,.56-i*.2,.2);group.add(line);
  }
  const pencil=new THREE.Group();
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1.76,12),pencilMaterial);pencil.add(barrel);
  const ferrule=new THREE.Mesh(new THREE.CylinderGeometry(.057,.057,.1,12),hardwareMaterial);ferrule.position.y=.91;pencil.add(ferrule);
  const eraser=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.12,12),eraserMaterial);eraser.position.y=1.02;pencil.add(eraser);
  const lead=new THREE.Mesh(new THREE.ConeGeometry(.05,.16,12),graphiteMaterial);lead.position.y=-.96;lead.rotation.z=Math.PI;pencil.add(lead);
  pencil.position.set(.86,0,.18);pencil.rotation.z=-.12;group.add(pencil);
  const rings=[];
  for(let i=0;i<5;i++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.09,.025,8,20),hardwareMaterial);
    ring.position.set(-.79,-.68+i*.34,.03);ring.rotation.y=Math.PI/2;group.add(ring);rings.push(ring);
  }
  const pagePivot=new THREE.Group();pagePivot.position.set(-.02,.04,.22);group.add(pagePivot);
  const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.68,1.42),pageMaterial);leaf.position.x=.34;pagePivot.add(leaf);
  for(let row=0;row<5;row+=1){
    const line=new THREE.Mesh(new THREE.BoxGeometry(.46,.014,.012),inkMaterial);
    line.position.set(.35,.38-row*.19,.015);pagePivot.add(line);
  }
  group.userData.pagePivot=pagePivot;
  group.userData.plannerRings=rings;
  return group;
}

function makeWorkspace(woodMaterial, bookCoverMaterial, paperMaterial, inkMaterial) {
  const group = new THREE.Group();
  const screenFrame = new THREE.MeshPhysicalMaterial({color:0x141820,metalness:.48,roughness:.28,clearcoat:.6});
  const screenMaterial = new THREE.MeshBasicMaterial({color:0x151b21});
  const standMaterial = makeMetalMaterial(0x69737d);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(2.15,1.42,.12),screenFrame);
  screen.position.set(0,.62,0);
  group.add(screen);
  const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=672;
  const context=canvas.getContext("2d");
  context.scale(1.6,1.6);
  context.fillStyle="#171c22";context.fillRect(0,0,640,420);
  context.fillStyle="#f1d16e";context.fillRect(30,28,155,13);
  context.fillStyle="#a9a39a";context.font="18px Arial";context.fillText("SUBJECT OVERVIEW",30,72);
  context.strokeStyle="#514b3c";context.lineWidth=2;
  for(let row=0;row<3;row+=1){
    const y=112+row*88;context.strokeRect(28,y,584,66);
    context.fillStyle="#d6d0c3";context.fillRect(48,y+17,145,7);
    context.fillStyle="#938e83";context.fillRect(48,y+35,95,5);
    context.fillStyle="#3c372b";context.fillRect(335,y+23,230,10);
    context.fillStyle="#e9c75a";context.fillRect(335,y+23,110+row*48,10);
  }
  const screenTexture=new THREE.CanvasTexture(canvas);screenTexture.colorSpace=THREE.SRGBColorSpace;screenTexture.anisotropy=8;
  screenMaterial.map=screenTexture;screenMaterial.color.setHex(0xffffff);screenMaterial.needsUpdate=true;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(1.98,1.25),screenMaterial);
  display.position.set(0,.62,.066);group.add(display);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.11,.18,.47,20),standMaterial);
  neck.position.set(0,-.28,-.015);group.add(neck);
  const base=new THREE.Mesh(new THREE.BoxGeometry(1.08,.1,.56),standMaterial);
  base.position.set(0,-.52,.04);group.add(base);
  const desk=new THREE.Mesh(new THREE.BoxGeometry(2.75,.16,1.42),woodMaterial);
  desk.position.set(0,-1.05,.18);group.add(desk);
  const book=makeBook(bookCoverMaterial,paperMaterial,inkMaterial,false);
  book.position.set(-1.12,-.33,.68);book.rotation.x=-.08;book.scale.setScalar(.43);group.add(book);
  const keyboard=new THREE.Mesh(new THREE.BoxGeometry(1.3,.07,.38),standMaterial);
  keyboard.position.set(.05,-.91,.73);group.add(keyboard);
  const keys=[];
  for(let row=0;row<3;row+=1)for(let column=0;column<9;column+=1){
    const key=new THREE.Mesh(new THREE.BoxGeometry(.09,.025,.065),paperMaterial);
    key.position.set(-.52+column*.13,-.86,.59+row*.1);group.add(key);keys.push(key);
  }
  group.userData.workspaceKeys=keys;
  return group;
}

function makeRecallDeck(coverMaterials, paperMaterial, inkMaterial, hardwareMaterial) {
  const group=new THREE.Group(),pivots=[];
  for(let index=0;index<3;index+=1){
    const pivot=new THREE.Group();
    pivot.position.set((index-1)*.86,(index===1?0:.1),index===1?.24:-.08);
    const card=new THREE.Mesh(new THREE.BoxGeometry(.92,1.28,.075),coverMaterials[index]);
    pivot.add(card);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.78,1.13),paperMaterial);
    face.position.z=.04;pivot.add(face);
    for(let line=0;line<5;line+=1){
      const stroke=new THREE.Mesh(new THREE.BoxGeometry(.5-(line%2)*.08,.016,.01),inkMaterial);
      stroke.position.set(0,.32-line*.15,.052);pivot.add(stroke);
    }
    const badge=new THREE.Mesh(new THREE.TorusGeometry(.12,.02,8,36),hardwareMaterial);
    badge.position.set(0,.43,.055);pivot.add(badge);
    group.add(pivot);pivots.push(pivot);
  }
  group.userData.recallPivots=pivots;
  return group;
}

function makeExamDocument(coverMaterial, paperMaterial, inkMaterial, hardwareMaterial, sandMaterial) {
  const group=new THREE.Group(),checks=[];
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.55,2.02,.16),coverMaterial);group.add(board);
  const sheet=new THREE.Mesh(new THREE.BoxGeometry(1.38,1.82,.045),paperMaterial);
  sheet.position.set(0,-.02,.105);group.add(sheet);
  const clip=new THREE.Mesh(new THREE.BoxGeometry(.48,.16,.09),hardwareMaterial);
  clip.position.set(0,.91,.16);group.add(clip);
  const title=new THREE.Mesh(new THREE.BoxGeometry(.74,.045,.02),inkMaterial);
  title.position.set(-.08,.65,.14);group.add(title);
  for(let row=0;row<5;row+=1){
    const line=new THREE.Mesh(new THREE.BoxGeometry(.78,.02,.016),inkMaterial);
    line.position.set(.05,.4-row*.27,.14);group.add(line);
    const y=.4-row*.27;
    const checkbox=new THREE.Mesh(new THREE.BoxGeometry(.11,.11,.025),hardwareMaterial);
    checkbox.position.set(-.48,y,.15);group.add(checkbox);checks.push(checkbox);
    if(row%2===0)group.add(tube([[-.51,y-.005,.17],[-.485,y-.035,.17],[-.442,y+.035,.17]],.012,inkMaterial,10,6));
  }
  const timer=new THREE.Group();
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.07,32),hardwareMaterial);top.position.y=.56;timer.add(top);
  const bottom=top.clone();bottom.position.y=-.56;timer.add(bottom);
  const glassMaterial=new THREE.MeshPhysicalMaterial({color:0xe4e8e8,transparent:true,opacity:.38,roughness:.12,metalness:.02,transmission:.3,thickness:.18,ior:1.33});
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(.045,.29,1.02,32,1,true),glassMaterial);timer.add(glass);
  const sand=new THREE.Mesh(new THREE.ConeGeometry(.18,.32,24),sandMaterial);sand.position.y=-.34;timer.add(sand);
  timer.position.set(.95,.63,.18);timer.scale.setScalar(.55);group.add(timer);
  group.userData.examTimer=timer;group.userData.examChecks=checks;
  return group;
}

function makeGlobe(globeMaterial, lineMaterial, standMaterial) {
  const group=new THREE.Group();
  const globe=new THREE.Mesh(new THREE.SphereGeometry(.88,48,32),globeMaterial);group.add(globe);
  const equator=new THREE.Mesh(new THREE.TorusGeometry(.9,.012,8,80),lineMaterial);group.add(equator);
  const meridianA=new THREE.Mesh(new THREE.TorusGeometry(.9,.01,8,80),lineMaterial);meridianA.rotation.y=Math.PI/2;group.add(meridianA);
  const meridianB=meridianA.clone();meridianB.rotation.set(.72,.4,.3);group.add(meridianB);
  const axis=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,2.2,10),lineMaterial);axis.rotation.z=-.28;group.add(axis);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.62,.78,.14,32),standMaterial);base.position.y=-1.2;group.add(base);
  const stand=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,.55,16),standMaterial);stand.position.y=-.88;group.add(stand);
  return group;
}

function makeGraduationCap(material, bandMaterial, tasselMaterial, buttonMaterial) {
  const group=new THREE.Group();
  const top=new THREE.Mesh(new THREE.BoxGeometry(1.8,.13,1.8),material);top.rotation.y=.1;group.add(top);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.62,.76,.42,32),material);crown.position.y=-.27;group.add(crown);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.7,.74,.1,32),bandMaterial);band.position.y=-.45;group.add(band);
  const button=new THREE.Mesh(new THREE.SphereGeometry(.06,16,12),buttonMaterial);button.position.y=.1;group.add(button);
  const tassel=tube([[.72,.02,.58],[.92,-.35,.66],[.88,-.72,.64],[.7,-.84,.64]],.032,tasselMaterial,48,8);group.add(tassel);
  const tasselTip=new THREE.Mesh(new THREE.SphereGeometry(.075,14,10),tasselMaterial);tasselTip.position.set(.7,-.88,.64);group.add(tasselTip);
  group.userData.tassel=tassel;
  group.userData.tasselTip=tasselTip;
  return group;
}

function makePageWriting(lines, inkColor, accentColor) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=704;
  const context=canvas.getContext("2d");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const total=lines.reduce((sum,line)=>sum+line.length,0);
  let lastCount=-1;
  const draw=progress=>{
    const rawCount=Math.floor(Math.max(0,Math.min(1,progress))*total);
    const count=rawCount>=total?total:rawCount-rawCount%2;
    if(count===lastCount)return;
    lastCount=count;context.clearRect(0,0,canvas.width,canvas.height);
    let remaining=count;
    lines.forEach((line,index)=>{
      const rawVisible=Math.min(line.length,remaining);remaining-=rawVisible;
      const lastCompleteWord=rawVisible<line.length?line.slice(0,rawVisible).lastIndexOf(" "):-1;
      const visible=lastCompleteWord>0?lastCompleteWord:rawVisible;
      context.font=index===0?"700 42px Georgia, serif":"500 31px Georgia, serif";
      context.fillStyle=index===0?accentColor:inkColor;
      context.textBaseline="middle";
      context.fillText(line.slice(0,visible),38,98+index*145,438);
      if(index===0&&visible===line.length){context.fillStyle=accentColor;context.globalAlpha=.58;context.fillRect(40,128,185,3);context.globalAlpha=1;}
    });
    texture.needsUpdate=true;
  };
  draw(0);
  return {material,draw};
}

function positionRoadLabel(label, anchorX, anchorY) {
  label.hidden=false;
  label.classList.add("is-visible");
  const {width,height}=label.getBoundingClientRect();
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const candidates=[
    [anchorX+16,anchorY-height/2],
    [anchorX-width-16,anchorY-height/2],
    [anchorX-width/2,anchorY-height-16],
    [anchorX-width/2,anchorY+16],
    [18,anchorY-height/2],
    [innerWidth-width-18,anchorY-height/2]
  ].map(([x,y])=>({left:clamp(x,18,innerWidth-width-18),top:clamp(y,84,innerHeight-height-18)}));
  const blockers=[...document.querySelectorAll(".st-header,main h1,main h2,main h3,main p,main button,main .st-btn,main .st-feature-card,main .st-demo-card,main .st-preview-card,.at-install-banner")]
    .filter(element=>getComputedStyle(element).display!=="none"&&getComputedStyle(element).visibility!=="hidden")
    .map(element=>element.getBoundingClientRect());
  const score=position=>blockers.reduce((sum,blocker)=>{
    const area=Math.max(0,Math.min(position.left+width,blocker.right)-Math.max(position.left,blocker.left))
      *Math.max(0,Math.min(position.top+height,blocker.bottom)-Math.max(position.top,blocker.top));
    return sum+area;
  },0);
  const placement=candidates.map(position=>({position,overlap:score(position)})).sort((a,b)=>a.overlap-b.overlap)[0];
  if(!placement||placement.overlap>width*height*.12){label.classList.remove("is-visible");label.hidden=true;return false;}
  label.style.left=`${placement.position.left}px`;
  label.style.top=`${placement.position.top}px`;
  return true;
}

function makeAtom(nucleusMaterial, orbitMaterial, electronMaterial) {
  const group = new THREE.Group();
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 14), nucleusMaterial);
  group.add(nucleus);
  const orbitSpecs = [[.95,.48,.3],[.62,.95,-.55],[.78,.7,.9]];
  orbitSpecs.forEach(([rx,ry,rotation],index)=>{
    const points=[];
    for(let i=0;i<=64;i++){const angle=i/64*Math.PI*2;points.push([Math.cos(angle)*rx,Math.sin(angle)*ry,0]);}
    const orbital=tube(points,.035,orbitMaterial,96,6);
    orbital.rotation.set(rotation,index*.9,rotation*.45);
    group.add(orbital);
    const electronPlane=new THREE.Group();electronPlane.rotation.copy(orbital.rotation);group.add(electronPlane);
    const electron=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),electronMaterial);
    electron.position.set(rx,0,.08);electronPlane.add(electron);
  });
  return group;
}

function makeMolecule(material, nodeMaterial) {
  const group=new THREE.Group();
  const nodes=[[-.8,.3,0],[0,.9,.25],[.82,.25,-.15],[.35,-.72,.3],[-.6,-.63,-.2]];
  nodes.forEach((position,index)=>{
    const atom=new THREE.Mesh(new THREE.SphereGeometry(index===1?.24:.17,16,12),nodeMaterial);
    atom.position.set(...position);group.add(atom);
    const next=nodes[(index+1)%nodes.length];group.add(tube([position,[(position[0]+next[0])/2,(position[1]+next[1])/2+.12,(position[2]+next[2])/2],next],.055,material,32,8));
  });
  return group;
}

function makeGear(material) {
  const group=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.13,12,48),material);group.add(ring);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.22,24),material);hub.rotation.x=Math.PI/2;group.add(hub);
  for(let i=0;i<10;i++){
    const tooth=new THREE.Mesh(new THREE.BoxGeometry(.27,.2,.25),material);
    const angle=i/10*Math.PI*2;tooth.position.set(Math.cos(angle)*.78,Math.sin(angle)*.78,0);tooth.rotation.z=angle;group.add(tooth);
  }
  return group;
}

function makeDna(leftMaterial, rightMaterial, rungMaterial) {
  const group=new THREE.Group(),left=[],right=[];
  for(let i=0;i<=56;i++){
    const t=i/56,angle=t*Math.PI*5,y=(t-.5)*2.8;
    left.push([Math.cos(angle)*.48,y,Math.sin(angle)*.48]);
    right.push([Math.cos(angle+Math.PI)*.48,y,Math.sin(angle+Math.PI)*.48]);
  }
  group.add(tube(left,.075,leftMaterial,140,8),tube(right,.075,rightMaterial,140,8));
  for(let i=0;i<=12;i++){
    const index=Math.round(i/12*56);
    group.add(tube([left[index],right[index]],.035,rungMaterial,10,6));
  }
  return group;
}

function makeBook(coverMaterial, suppliedPageMaterial, suppliedInkMaterial, animateWriting=false) {
  const group=new THREE.Group();
  const writingLines=[];
  const writingPages=[];
  let rightWriting=null;
  const pageMaterial=suppliedPageMaterial||new THREE.MeshPhysicalMaterial({color:0xf0ece1,roughness:.78,metalness:0,clearcoat:.04,side:THREE.DoubleSide});
  const inkMaterial=suppliedInkMaterial||new THREE.MeshStandardMaterial({color:0x3d4650,roughness:.74});
  const pageGeometry=()=>{
    const geometry=new THREE.PlaneGeometry(1.18,1.62,12,2);
    const position=geometry.attributes.position;
    for(let i=0;i<position.count;i+=1){const x=position.getX(i)/.59;position.setZ(i,.11*x*x+.025*(1-Math.abs(position.getY(i))/.81));}
    geometry.computeVertexNormals();
    return geometry;
  };
  const leftCover=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.72,.13),coverMaterial);leftCover.position.set(-.67,0,-.14);leftCover.rotation.z=-.025;group.add(leftCover);
  const rightCover=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.72,.13),coverMaterial);rightCover.position.set(.67,0,-.14);rightCover.rotation.z=.025;group.add(rightCover);
  for(let layer=0;layer<5;layer+=1){
    const z=-.035+layer*.025;
    const left=new THREE.Mesh(pageGeometry(),pageMaterial);left.position.set(-.64,0,z);left.rotation.z=-.02;group.add(left);
    const right=new THREE.Mesh(pageGeometry(),pageMaterial);right.position.set(.64,0,z);right.rotation.z=.02;group.add(right);
  }
  if(animateWriting){
    const leftWriting=makePageWriting(["Study Tracer","Learn","Practice","Progress"],"#34405a","#896512");
    rightWriting=makePageWriting(["Your next step","starts here.","Record your learning.","Keep moving forward."],"#34405a","#896512");
    const leftSurface=new THREE.Mesh(pageGeometry(),leftWriting.material);leftSurface.position.set(-.64,0,.105);group.add(leftSurface);
    writingPages.push(leftWriting,rightWriting);
  }
  const spine=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,1.68,20),coverMaterial);spine.position.z=-.02;group.add(spine);
  const addInk=(x,y,width)=>{const line=new THREE.Mesh(new THREE.BoxGeometry(width,.018,.012),inkMaterial);line.position.set(x,y,.13);if(animateWriting){line.scale.x=.04;line.position.x=x+width*.48;writingLines.push({line,x,y,width});}group.add(line);};
  if(!animateWriting)for(let row=0;row<7;row+=1){addInk(-.68,-.49+row*.16,.66-(row%3)*.08);addInk(.68,-.49+row*.16,.66-(row%2)*.07);}
  const pagePivot=new THREE.Group();pagePivot.position.set(.04,0,.23);group.add(pagePivot);
  const leaf=new THREE.Mesh(pageGeometry(),pageMaterial);leaf.position.x=.59;pagePivot.add(leaf);
  if(rightWriting){const rightSurface=new THREE.Mesh(pageGeometry(),rightWriting.material);rightSurface.position.set(.59,0,.005);pagePivot.add(rightSurface);}
  else for(let row=0;row<6;row+=1){const line=new THREE.Mesh(new THREE.BoxGeometry(.67-(row%2)*.08,.018,.012),inkMaterial);line.position.set(.59,-.4+row*.16,.11);pagePivot.add(line);}
  group.userData.pagePivot=pagePivot;
  group.userData.writingLines=writingLines;
  group.userData.writingPages=writingPages;
  return group;
}

export function mount(host, options={}) {
  const lowMemory=options.lowMemory===true;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:!lowMemory,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(Math.max(options.pixelRatio||devicePixelRatio||1,1),1.5));
  renderer.setSize(innerWidth,innerHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  let shadowsEnabled=!lowMemory&&innerWidth>=900;
  renderer.shadowMap.enabled=shadowsEnabled;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.toneMappingExposure=document.documentElement.dataset.theme==="light"?.92:1.12;
  renderer.domElement.className="st-motion-grid-canvas st-vine-canvas";
  renderer.domElement.setAttribute("aria-hidden","true");host.append(renderer.domElement);

  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x080807,.0035);
  const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,180);
  camera.fov=innerWidth<560?52:38;camera.updateProjectionMatrix();
  let lightTheme=document.documentElement.dataset.theme==="light";
  scene.fog.color.setHex(lightTheme?0xf1efe8:0x080807);
  const beadMaterial=new THREE.MeshPhysicalMaterial({color:0x3c596b,metalness:.16,roughness:.25,clearcoat:.85,clearcoatRoughness:.2});
  const paperMaterial=makePaperMaterial();
  const leatherTexture=makeLeatherTexture();
  const fabricTexture=makeFabricTexture();
  const woodMaterial=makeWoodMaterial();
  const inkMaterial=new THREE.MeshStandardMaterial({color:0x3d4650,roughness:.74});
  const graphiteMaterial=makeMetalMaterial(0x3d444c);
  const steelMaterial=makeMetalMaterial(0x92999d);
  const bookCoverMaterial=makeLeatherMaterial(0x493534,leatherTexture);
  const plannerCoverMaterial=makeLeatherMaterial(0x2d3c4a,leatherTexture);
  const recallCoverMaterials=[
    makeLeatherMaterial(0x2c3b48,leatherTexture),
    makeLeatherMaterial(0x4a3035,leatherTexture),
    makeLeatherMaterial(0x3d4244,leatherTexture)
  ];
  const examCoverMaterial=makeLeatherMaterial(0x41494f,leatherTexture);
  const pencilMaterial=new THREE.MeshPhysicalMaterial({color:0x987348,roughness:.66,metalness:0});
  const eraserMaterial=new THREE.MeshStandardMaterial({color:0x805657,roughness:.82});
  const progressRingMaterial=makeMetalMaterial(0x69737c);
  const progressAccentMaterial=new THREE.MeshPhysicalMaterial({color:0xc7a05a,metalness:.28,roughness:.38,clearcoat:.3,emissive:0x281a08,emissiveIntensity:.12});
  const atomNucleusMaterial=makeMetalMaterial(0x454d55);
  const atomOrbitMaterial=new THREE.MeshStandardMaterial({color:0x7d878e,metalness:.36,roughness:.48});
  const electronMaterial=new THREE.MeshPhysicalMaterial({color:0x7b9bad,metalness:.12,roughness:.24,clearcoat:.68});
  const gearMaterial=makeMetalMaterial(0x717a81);
  const dnaLeftMaterial=new THREE.MeshPhysicalMaterial({color:0x466575,metalness:.2,roughness:.4,clearcoat:.3});
  const dnaRightMaterial=new THREE.MeshPhysicalMaterial({color:0x8b705b,metalness:.14,roughness:.48,clearcoat:.2});
  const dnaRungMaterial=makeMetalMaterial(0x9b9f9e);
  const mathMaterial=makeMetalMaterial(0x6c7780);
  const globeTexture=makeGlobeTexture();
  const globeMaterial=new THREE.MeshPhysicalMaterial({color:0xffffff,map:globeTexture,metalness:.02,roughness:.74,clearcoat:.18,clearcoatRoughness:.48});
  const globeLineMaterial=new THREE.MeshStandardMaterial({color:0xaeb8be,metalness:.18,roughness:.48,transparent:true,opacity:.38,depthWrite:false});
  const globeStandMaterial=makeMetalMaterial(0x59636b);
  const capMaterial=makeFabricMaterial(0x28323d,fabricTexture);
  const capBandMaterial=makeFabricMaterial(0x1d252e,fabricTexture);
  const tasselMaterial=new THREE.MeshStandardMaterial({color:0x9a7a4e,roughness:.86});
  const capButtonMaterial=makeMetalMaterial(0x78838a);
  const examSandMaterial=new THREE.MeshStandardMaterial({color:0xbba16f,roughness:.82});
  scene.add(new THREE.HemisphereLight(lightTheme?0xf2f2ef:0xd9e1eb,lightTheme?0x666a6c:0x1b2530,lightTheme?1.2:1.05));
  const softKey=new THREE.DirectionalLight(0xf1f3f5,lightTheme?1.05:1.4);softKey.position.set(-8,5,7);scene.add(softKey);
  const key=new THREE.DirectionalLight(0xffffff,lightTheme?2.35:3.05);key.position.set(-4,7,8);
  key.castShadow=shadowsEnabled;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.left=-36;key.shadow.camera.right=36;key.shadow.camera.top=42;key.shadow.camera.bottom=-42;
  key.shadow.camera.near=.1;key.shadow.camera.far=180;key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00015;key.shadow.normalBias=.018;
  scene.add(key);
  const rim=new THREE.DirectionalLight(lightTheme?0xc2ced8:0x9bb4c9,lightTheme?1.05:1.6);rim.position.set(5,-3,-5);scene.add(rim);
  const fill=new THREE.PointLight(0xdce6f0,lightTheme?7:13,34);fill.position.set(2,12,5);scene.add(fill);

  let mobile=innerWidth<760;
  const simplified=mobile||lowMemory;
  const configureShadows=object=>{
    if(!shadowsEnabled)return;
    object.traverse(item=>{
      if(item.isMesh){item.castShadow=true;item.receiveShadow=true;}
    });
  };
  const updateShadowQuality=()=>{
    const enabled=!lowMemory&&innerWidth>=900;
    if(enabled===shadowsEnabled)return;
    shadowsEnabled=enabled;
    renderer.shadowMap.enabled=enabled;
    key.castShadow=enabled;
    scene.traverse(item=>{
      if(item.isMesh){item.castShadow=enabled;item.receiveShadow=enabled;}
    });
  };
  const roadMaterial=new THREE.MeshPhysicalMaterial({color:lightTheme?0x737a80:0x3e4650,metalness:.18,roughness:.5,clearcoat:.18,clearcoatRoughness:.5,emissive:lightTheme?0x25231e:0x11151a,emissiveIntensity:.06,transparent:true,opacity:.12,depthWrite:false});
  const roadEdgeMaterial=makeMetalMaterial(lightTheme?0x747c82:0x59636d);roadEdgeMaterial.transparent=true;roadEdgeMaterial.opacity=.12;roadEdgeMaterial.depthWrite=false;
  const roadRailMaterial=makeMetalMaterial(lightTheme?0x82898d:0x7a858e);roadRailMaterial.transparent=true;roadRailMaterial.opacity=.12;roadRailMaterial.depthWrite=false;
  const roadMarkerMaterial=new THREE.MeshStandardMaterial({color:lightTheme?0x777e82:0x87919b,metalness:.16,roughness:.58,transparent:true,opacity:.12,depthWrite:false});
  let roadBaseOpacity=lightTheme ? .34 : .2;
  const roadPoints=[[0,-10,0],[0,-2,.12],[4,8,.32],[12,18,.1],[15,29,-.16],[9,40,.22],[-3,51,.38],[-12,62,.06],[-11,73,-.2],[-2,84,.18],[9,95,.35],[12,106,0],[3,117,-.22],[-9,128,.16],[-12,140,.28]].map(point=>new THREE.Vector3(...point));
  const roadCurve=new THREE.CatmullRomCurve3(roadPoints,false,"centripetal");
  roadCurve.arcLengthDivisions=simplified?640:1100;
  const roadWidth=mobile?4.8:6.4;
  const road=new THREE.Mesh(makeRoadGeometry(roadCurve,roadWidth,.48,simplified?360:620),roadMaterial);road.frustumCulled=false;road.receiveShadow=shadowsEnabled;scene.add(road);
  [-roadWidth/2,roadWidth/2].forEach((offset,index)=>{
    const samples=roadCurve.getSpacedPoints(simplified?360:620);
    const points=samples.map((point,i)=>{const tangent=roadCurve.getTangentAt(i/(samples.length-1)).normalize();return point.addScaledVector(new THREE.Vector3(tangent.y,-tangent.x,0).normalize(),offset).add(new THREE.Vector3(0,0,.2));});
    const edge=tube(points,index ? .095 : .075,roadEdgeMaterial,simplified?360:620,10);
    configureShadows(edge);scene.add(edge);
  });
  [-roadWidth*.31,roadWidth*.31].forEach(offset=>{
    const samples=roadCurve.getSpacedPoints(simplified?240:420);
    const points=samples.map((point,i)=>{const tangent=roadCurve.getTangentAt(i/(samples.length-1)).normalize();return point.addScaledVector(new THREE.Vector3(tangent.y,-tangent.x,0).normalize(),offset).add(new THREE.Vector3(0,0,.25));});
    const rail=tube(points,.035,roadRailMaterial,simplified?240:420,6);
    configureShadows(rail);scene.add(rail);
  });
  for(let u=.035;u<.99;u+=simplified ? .045 : .032){
    const center=roadCurve.getPointAt(u);
    const tangent=roadCurve.getTangentAt(u).normalize();
    const marker=new THREE.Mesh(new THREE.BoxGeometry(.12,.72,.045),roadMarkerMaterial);
    marker.position.set(center.x,center.y,center.z+.27);
    marker.rotation.z=Math.atan2(tangent.x,tangent.y);
    configureShadows(marker);scene.add(marker);
  }

  const objectRecords=[];
  const storySections=[...document.querySelectorAll("[data-road-object]")];
  const getMaxScroll=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
  const sectionProgress=section=>{
    const stage=section.querySelector(".st-road-visual-space")||section;
    const rect=stage.getBoundingClientRect();
    const focusY=mobile?innerHeight*.32:innerHeight/2;
    return Math.max(0,Math.min(1,(rect.top+scrollY+rect.height/2-focusY)/getMaxScroll()));
  };
  const projectedSize=record=>{
    record.object.updateMatrixWorld(true);
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    const point=new THREE.Vector3();
    record.fitCorners.forEach(corner=>{
      point.copy(corner).applyMatrix4(record.object.matrixWorld).project(camera);
      minX=Math.min(minX,point.x);maxX=Math.max(maxX,point.x);
      minY=Math.min(minY,point.y);maxY=Math.max(maxY,point.y);
    });
    return {width:(maxX-minX)*innerWidth/2,height:(maxY-minY)*innerHeight/2};
  };
  const positionRoadObject=(record,u)=>{
    const at=roadCurve.getPointAt(u);
    const tangent=roadCurve.getTangentAt(u).normalize();
    const sideVector=new THREE.Vector3(tangent.y,-tangent.x,0).normalize();
    const branchOffset=mobile?roadWidth*.14:roadWidth*.29;
    const branchReach=mobile ? .16 : 1.5;
    const objectReach=mobile ? .08 : .42;
    const branchStart=at.clone().addScaledVector(sideVector,record.side*branchOffset);
    const branchEnd=at.clone().addScaledVector(sideVector,record.side*(branchOffset+branchReach)).add(new THREE.Vector3(0,mobile ? .2 : .8,.62));
    const objectPosition=branchEnd.clone().addScaledVector(sideVector,record.side*objectReach).add(new THREE.Vector3(0,.2,.4));
    const branchPoints=[branchStart,branchStart.clone().addScaledVector(sideVector,record.side*branchReach*.48).add(new THREE.Vector3(0,mobile ? .08 : .22,.1)),branchEnd];
    record.branch.geometry.dispose();
    record.branch.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(branchPoints),40,mobile ? .08 : .16,10,false);
    const hangerPoints=[branchEnd,branchEnd.clone().add(new THREE.Vector3(0,-.25,.1)),objectPosition.clone().add(new THREE.Vector3(0,-.58,0))];
    record.hanger.geometry.dispose();
    record.hanger.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hangerPoints),24,.05,8,false);
    record.object.position.copy(objectPosition);
    record.sideVector=sideVector;
    record.u=u;
  };
  const ornamentSpecs=[
    {key:"workspace",type:"workspace",side:1,scale:1.12,name:"Academic workspace",description:"A clear view of subjects, courses, and assessment results."},
    {key:"planner",type:"planner",side:-1,scale:1.02,name:"Study planning",description:"A planner and notebook for arranging the next study session."},
    {key:"progress",type:"progress",side:1,scale:1.14,name:"Progress tracking",description:"A progress core lights as you move through your study journey."},
    {key:"recall",type:"recall",side:-1,scale:1.04,name:"Active revision",description:"A recall deck represents practice with questions and review."},
    {key:"exam",type:"exam",side:1,scale:1.04,name:"Exam practice",description:"A timed assessment sheet for structured practice."},
    {key:"journey",type:"journey",side:-1,scale:1.04,name:"Your study path",description:"A graduation cap marks the path through your academic work."}
  ];
  ornamentSpecs.forEach(spec=>{
    const section=storySections.find(item=>item.dataset.roadObject===spec.key);
    if(!section)return;
    let object;
    if(spec.type==="workspace")object=makeWorkspace(woodMaterial,bookCoverMaterial,paperMaterial,inkMaterial);
    else if(spec.type==="planner")object=makePlanner(plannerCoverMaterial,paperMaterial,inkMaterial,pencilMaterial,graphiteMaterial,eraserMaterial,steelMaterial);
    else if(spec.type==="progress")object=makeProgressCore(progressRingMaterial,progressAccentMaterial,beadMaterial);
    else if(spec.type==="recall")object=makeRecallDeck(recallCoverMaterials,paperMaterial,inkMaterial,steelMaterial);
    else if(spec.type==="exam")object=makeExamDocument(examCoverMaterial,paperMaterial,inkMaterial,steelMaterial,examSandMaterial);
    else object=makeGraduationCap(capMaterial,capBandMaterial,tasselMaterial,capButtonMaterial);
    const bounds=new THREE.Box3().setFromObject(object);
    const fitCenter=bounds.getCenter(new THREE.Vector3());
    const fitCorners=[];
    for(let x=0;x<2;x+=1)for(let y=0;y<2;y+=1)for(let z=0;z<2;z+=1){
      fitCorners.push(new THREE.Vector3(x?bounds.max.x:bounds.min.x,y?bounds.max.y:bounds.min.y,z?bounds.max.z:bounds.min.z));
    }
    const branch=new THREE.Mesh(new THREE.BufferGeometry(),roadEdgeMaterial);
    const hanger=new THREE.Mesh(new THREE.BufferGeometry(),roadRailMaterial);
    configureShadows(object);configureShadows(branch);configureShadows(hanger);
    const objectScale=spec.scale*(mobile ? .68 : 1);
    object.scale.setScalar(objectScale);
    object.rotation.set(0,0,0);
    object.visible=branch.visible=hanger.visible=true;
    const record={...spec,section,object,branch,hanger,scale:objectScale,fitCenter,fitCorners,visualSpace:section.querySelector(".st-road-visual-space")};
    positionRoadObject(record,sectionProgress(section));
    scene.add(branch,object,hanger);
    objectRecords.push(record);
  });
  const landmarkSpecs=[
    {u:.12,side:-1,type:"atom"},
    {u:.34,side:1,type:"sigma"},
    {u:.57,side:-1,type:"gear"},
    {u:.78,side:1,type:"dna"},
    {u:.93,side:-1,type:"pi"}
  ];
  landmarkSpecs.forEach(spec=>{
    const at=roadCurve.getPointAt(spec.u);
    const tangent=roadCurve.getTangentAt(spec.u).normalize();
    const sideVector=new THREE.Vector3(tangent.y,-tangent.x,0).normalize();
    let object;
    if(spec.type==="atom")object=makeAtom(atomNucleusMaterial,atomOrbitMaterial,electronMaterial);
    else if(spec.type==="gear")object=makeGear(gearMaterial);
    else if(spec.type==="dna")object=makeDna(dnaLeftMaterial,dnaRightMaterial,dnaRungMaterial);
    else object=makeMathSymbol(spec.type,mathMaterial);
    const scale=mobile ? .24 : .34;
    object.position.copy(at).addScaledVector(sideVector,spec.side*roadWidth*.3).add(new THREE.Vector3(0,.35,.72));
    object.rotation.set(0,0,0);
    object.scale.setScalar(scale);
    configureShadows(object);scene.add(object);
  });

  const heroMathMaterial=mathMaterial.clone();
  const heroGlobeMaterial=globeMaterial.clone();
  const heroGlobeLineMaterial=globeLineMaterial.clone();
  const heroGlobeStandMaterial=globeStandMaterial.clone();
  const heroSigma=makeMathSymbol("sigma",heroMathMaterial);heroSigma.position.set(-1.78,-.7,.25);heroSigma.scale.setScalar(.3);
  const heroGlobe=makeGlobe(heroGlobeMaterial,heroGlobeLineMaterial,heroGlobeStandMaterial);heroGlobe.position.set(1.78,.72,.15);heroGlobe.scale.setScalar(.31);
  const heroRig=new THREE.Group();heroRig.add(heroSigma,heroGlobe);heroRig.visible=false;scene.add(heroRig);
  heroRig.traverse(item=>{
    if(!item.material)return;
    const materials=Array.isArray(item.material)?item.material:[item.material];
    materials.forEach(material=>{material.transparent=true;material.depthWrite=false;});
  });
  const heroMaterials=[];
  heroRig.traverse(item=>{
    if(!item.material)return;
    (Array.isArray(item.material)?item.material:[item.material]).forEach(material=>{if(!heroMaterials.includes(material))heroMaterials.push(material);});
  });

  const onThemeChange=()=>{
    const light=document.documentElement.dataset.theme==="light";
    lightTheme=light;
    roadBaseOpacity=light ? .34 : .2;
    roadMaterial.color.setHex(light?0x737a80:0x3e4650);
    roadMaterial.emissive.setHex(light?0x25231e:0x11151a);
    roadEdgeMaterial.color.setHex(light?0x747c82:0x59636d);
    roadRailMaterial.color.setHex(light?0x82898d:0x7a858e);
    roadMarkerMaterial.color.setHex(light?0x777e82:0x87919b);
    destinationRecords.forEach(record=>{
      record.ringMaterial.color.setHex(light?0x79560b:0xffd967);
      record.ringMaterial.emissive.setHex(light?0x3d2b07:0x6c4900);
      record.haloMaterial.color.setHex(light?0x79560b:0xffdf72);
      record.haloMaterial.emissive.setHex(light?0x3b2a08:0x6a4800);
    });
    key.intensity=light?2.35:3.05;
    softKey.intensity=light?1.05:1.4;
    rim.intensity=light?1.05:1.6;
    fill.intensity=light?7:13;
    renderer.toneMappingExposure=light?.92:1.12;
    scene.fog.color.setHex(light?0xf1efe8:0x080807);
  };
  const themeObserver=new MutationObserver(onThemeChange);
  themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

  let targetProgress=0,currentProgress=0,active=false,disposed=false,frame=0,last=0;
  let roadStops=[];
  const destinationSections=[...document.querySelectorAll("[data-road-destination]")];
  const destinationRecords=[];
  const destinationScale=()=>innerWidth < 760 ? .88 : innerWidth < 1080 ? .58 : 1.18;
  const mapJourneyProgress=rawProgress=>{
    let start=0,end=1;
    for(const stop of roadStops){
      if(rawProgress<=stop.u){end=stop.u;break;}
      start=stop.u;
    }
    const span=Math.max(.0001,end-start);
    const t=Math.max(0,Math.min(1,(rawProgress-start)/span));
    const eased=t*t*(3-2*t);
    return start+span*eased;
  };
  const makeDestinationRecord=section=>{
    const group=new THREE.Group();
    const major=section.dataset.roadPriority==="major";
    group.scale.setScalar(major ? destinationScale() : .72);
    const haloMaterial=new THREE.MeshStandardMaterial({color:lightTheme?0x79560b:gold,emissive:lightTheme?0x3b2a08:0x6a4800,emissiveIntensity:.8,transparent:true,opacity:.62});
    const ringMaterial=new THREE.MeshPhysicalMaterial({color:lightTheme?0x79560b:gold,emissive:lightTheme?0x3d2b07:0x6c4900,emissiveIntensity:.7,metalness:.4,roughness:.38,transparent:true,opacity:.94});
    const halo=new THREE.Mesh(new THREE.TorusGeometry(1.58,.045,10,72),haloMaterial);group.add(halo);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.16,.12,14,72),ringMaterial);group.add(ring);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.24,24,18),beadMaterial);group.add(core);
    configureShadows(group);scene.add(group);
    return {section,group,ring,halo,core,ringMaterial,haloMaterial,u:0,major};
  };
  const updateTarget=()=>{
    const maxScroll=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const scrollProgress=Math.max(0,Math.min(1,scrollY/maxScroll));
    roadStops=destinationSections.map(section=>({section,u:sectionProgress(section)}));
    roadStops.forEach((stop,index)=>{
      const record=destinationRecords[index]||makeDestinationRecord(stop.section);
      destinationRecords[index]=record;record.u=stop.u;
      const objectRecord=objectRecords.find(item=>item.section===stop.section);
      if(objectRecord){
        record.group.position.copy(objectRecord.object.localToWorld(objectRecord.fitCenter.clone()));
        record.group.position.z-=.75;
      }else{
        record.group.position.copy(roadCurve.getPointAt(stop.u));record.group.position.z+=.48;
      }
    });
    objectRecords.forEach(record=>{
      const stop=roadStops.find(item=>item.section===record.section);
      if(stop&&Math.abs(stop.u-record.u)>.001)positionRoadObject(record,stop.u);
    });
    targetProgress=mapJourneyProgress(scrollProgress);
  };
  const resize=()=>{
    const nextMobile=innerWidth<760;
    if(nextMobile!==mobile){
      mobile=nextMobile;
      objectRecords.forEach(record=>positionRoadObject(record,record.u));
    }
    updateShadowQuality();
    destinationRecords.forEach(record=>record.group.scale.setScalar(record.major?destinationScale():.72));
    camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<560?52:38;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);updateTarget();
  };
  const pointer={x:0,y:0};
  const onPointer=e=>{if(e.pointerType!=="mouse"||innerWidth<760)return;pointer.x=(e.clientX/innerWidth-.5)*.8;pointer.y=(e.clientY/innerHeight-.5)*.45};
  const draw=now=>{
    if(!active||disposed)return;
    frame=requestAnimationFrame(draw);
    if(now-last<(innerWidth<760?42:28))return;
    const delta=Math.min(.05,(now-last||16)/1000);last=now;
    currentProgress+=(targetProgress-currentProgress)*Math.min(1,delta*3.2);
    const progress=currentProgress;
    let nearestStop=1;
    roadStops.forEach(stop=>{
      const distance=Math.abs(progress-stop.u);
      if(distance<nearestStop)nearestStop=distance;
      const current=distance<.023;
      stop.section.classList.toggle("is-road-current",current);
      if(current)stop.section.setAttribute("aria-current","location");
      else stop.section.removeAttribute("aria-current");
    });
    const arrival=1-Math.min(1,nearestStop/.085);
    const roadOpacity=roadBaseOpacity+(.5-roadBaseOpacity)*arrival*arrival*(3-2*arrival);
    roadMaterial.opacity=roadEdgeMaterial.opacity=roadRailMaterial.opacity=roadMarkerMaterial.opacity=roadOpacity;
    const onRoad=roadCurve.getPointAt(progress);
    const ahead=roadCurve.getPointAt(Math.min(.999,progress+.045));
    camera.position.set(onRoad.x+pointer.x*.45,onRoad.y-2.35,13.4-progress*1.6);
    let focusObject=null,focusDistance=Infinity;
    objectRecords.forEach(record=>{
      const distance=Math.abs(progress-record.u);
      if(distance<focusDistance){focusObject=record;focusDistance=distance;}
    });
    const focusRange=innerWidth < 760 ? .105 : .12;
    const focusAmount=focusDistance <= .023 ? 1 : 1-Math.min(1,(focusDistance-.023)/(focusRange-.023));
    const roadLookAt=new THREE.Vector3(ahead.x+pointer.x*.25,ahead.y+2.2,0);
    camera.lookAt(roadLookAt);
    camera.updateMatrixWorld();
    if(focusObject){
      const viewRight=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
      const viewUp=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
      const stage=focusObject.visualSpace.getBoundingClientRect();
      const objectCenter=focusObject.object.localToWorld(focusObject.fitCenter.clone());
      const worldPerPixel=2*camera.position.distanceTo(objectCenter)
        *Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/innerHeight;
      const focusTarget=objectCenter
        .addScaledVector(viewRight,(innerWidth/2-stage.left-stage.width/2)*worldPerPixel)
        .addScaledVector(viewUp,(stage.top+stage.height/2-innerHeight/2)*worldPerPixel);
      const eased=focusAmount*focusAmount*(3-2*focusAmount);
      roadLookAt.lerp(focusTarget,eased);
    }
    camera.lookAt(roadLookAt);
    camera.updateMatrixWorld();
    const tangentBefore=roadCurve.getTangentAt(Math.max(0,progress-.012));
    const tangentAfter=roadCurve.getTangentAt(Math.min(.999,progress+.012));
    const bend=Math.atan2(tangentAfter.x,tangentAfter.y)-Math.atan2(tangentBefore.x,tangentBefore.y);
    camera.rotateZ(Math.max(-.035,Math.min(.035,-bend*.14)));
    const forward=camera.getWorldDirection(new THREE.Vector3());
    const screenRight=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
    const screenUp=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
    const narrow=innerWidth<560;
    const tablet=innerWidth<1080;
    const heroAlpha=progress<.075?1:progress>.16?0:1-(progress-.075)/.085;
    const heroX=narrow?0:tablet?0:4.25;
    const heroY=narrow?3.5:tablet?3.25:.15;
    const heroDistance=12.2-Math.min(1,progress/.065)*.9;
    heroRig.position.copy(camera.position).addScaledVector(forward,heroDistance).addScaledVector(screenRight,heroX).addScaledVector(screenUp,heroY);
    heroRig.quaternion.copy(camera.quaternion);
    heroRig.scale.setScalar(narrow ? .58 : tablet ? .7 : .76);
    heroRig.visible=heroAlpha>.01;
    heroMaterials.forEach(material=>{material.opacity=heroAlpha;});
    objectRecords.forEach(record=>{
      const {object,branch,hanger,u}=record;
      const distance=Math.abs(progress-u);
      object.visible=branch.visible=hanger.visible=true;
      const proximity=Math.max(0,1-distance/.18);
      const baseScale=record.scale*(.9+.1*proximity);
      object.scale.setScalar(baseScale);
      if(record===focusObject&&record.visualSpace&&distance<focusRange){
        const stage=record.visualSpace.getBoundingClientRect();
        const size=projectedSize(record);
        if(stage.width>0&&stage.height>0&&size.width>0&&size.height>0){
          const narrow=innerWidth<560;
          const fit=Math.min(stage.width*(narrow ? .72 : .88)/size.width,stage.height*(narrow ? .78 : .84)/size.height);
          const fittedScale=baseScale*Math.min(fit,3);
          const easedFit=focusAmount*focusAmount*(3-2*focusAmount);
          object.scale.setScalar(baseScale+(fittedScale-baseScale)*easedFit);
        }
      }
      const visual=object.userData.progressVisual;
      if(visual){
        const fill=Math.max(0,Math.min(1,(progress-(u-.045))/.09));
        visual.arc.geometry.setDrawRange(0,Math.floor(visual.arcCount*fill));
        visual.milestones.forEach((marker,index)=>{marker.scale.setScalar(index/visual.milestones.length<fill?1.22:0.72);});
        visual.achievements.forEach((marker,index)=>{marker.scale.setScalar(index/visual.achievements.length<fill?1.15:.55);});
      }
    });
    destinationRecords.forEach(record=>{
      const distance=Math.abs(progress-record.u);
      const proximity=Math.max(0,1-distance/(record.major ? .14 : .1));
      record.group.visible=distance<(record.major ? .2 : .13);
      record.haloMaterial.opacity=(record.major ? .28 : .16)+proximity*(record.major ? .68 : .4);
      record.ringMaterial.emissiveIntensity=(record.major ? .55 : .3)+proximity*(record.major ? 1.9 : 1);
    });
    renderer.render(scene,camera);
  };
  const pause=()=>{active=false;cancelAnimationFrame(frame)};
  const resume=()=>{if(active||disposed||document.hidden)return;active=true;last=performance.now();updateTarget();frame=requestAnimationFrame(draw)};
  const dispose=()=>{
    pause();disposed=true;removeEventListener("resize",resize);removeEventListener("scroll",updateTarget);removeEventListener("pointermove",onPointer);themeObserver.disconnect();
    const geometries=new Set(),materialsSeen=new Set(),textures=new Set();
    scene.traverse(item=>{
      if(item.geometry&&!geometries.has(item.geometry)){geometries.add(item.geometry);item.geometry.dispose();}
      if(!item.material)return;
      const materials=Array.isArray(item.material)?item.material:[item.material];
      materials.forEach(material=>{
        if(material.map&&!textures.has(material.map)){textures.add(material.map);material.map.dispose();}
        if(!materialsSeen.has(material)){materialsSeen.add(material);material.dispose();}
      });
    });
    renderer.dispose();renderer.domElement.remove();
  };
  renderer.domElement.addEventListener("webglcontextlost",event=>{event.preventDefault();pause();host.dataset.sceneState="fallback"});
  addEventListener("resize",resize,{passive:true});addEventListener("scroll",updateTarget,{passive:true});addEventListener("pointermove",onPointer,{passive:true});
  updateTarget();
  const initialPoint=roadCurve.getPointAt(0);
  const initialAhead=roadCurve.getPointAt(.045);
  camera.position.set(initialPoint.x,initialPoint.y-2.35,13.4);
  camera.lookAt(initialAhead.x,initialAhead.y+2.2,0);
  renderer.render(scene,camera);
  return {resume,pause,dispose};
}
