import * as THREE from "./three.module.js";

const gold = 0xe9c75a;
const silver = 0xc0c0c0;
const white = 0xffffff;
const dark = 0x2a2c31;

export function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function material(color, options = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: options.roughness !== undefined ? options.roughness : .48,
    metalness: options.metalness !== undefined ? options.metalness : .12,
    clearcoat: options.clearcoat !== undefined ? options.clearcoat : .18,
    transparent: options.transparent !== undefined ? options.transparent : false,
    opacity: options.opacity !== undefined ? options.opacity : 1,
    side: options.side !== undefined ? options.side : THREE.FrontSide,
    emissive: options.emissive !== undefined ? options.emissive : 0x000000,
    emissiveIntensity: options.emissiveIntensity !== undefined ? options.emissiveIntensity : 0
  });
}

function mesh(geometry, mat, position, scale) {
  const item = new THREE.Mesh(geometry, mat);
  if (position) item.position.set(...position);
  if (scale) item.scale.set(...scale);
  return item;
}

function arrow(start, end, color = gold) {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const group = new THREE.Group();
  const shaft = mesh(new THREE.CylinderGeometry(.035, .035, length - .25, 12), material(color, { roughness: .35 }), [0, 0, 0]);
  shaft.rotation.x = Math.PI / 2;
  const head = mesh(new THREE.ConeGeometry(.12, .28, 16), material(color, { roughness: .35 }), [0, 0, length / 2 - .1]);
  head.rotation.x = Math.PI / 2;
  group.add(shaft, head);
  group.position.copy(start);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.normalize());
  return group;
}

function tube(points, radius, color) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return mesh(new THREE.TubeGeometry(curve, 48, radius, 10, false), material(color, { roughness: .42 }));
}

function addHotspot(root, id, position, label) {
  const marker = mesh(new THREE.SphereGeometry(.09, 12, 10), material(gold, { emissive: gold, emissiveIntensity: .35 }), position);
  marker.userData.hotspot = id;
  root.add(marker);
  return { id, label, position: new THREE.Vector3(...position) };
}

function buildCell(mode) {
  const root = new THREE.Group();
  const membraneMat = material(0x66b3ff, { transparent: true, opacity: .16, side: THREE.DoubleSide, roughness: .2 });
  const membrane = mesh(new THREE.SphereGeometry(1.55, 48, 32), membraneMat);
  membrane.scale.set(1.15, .86, 1);
  root.add(membrane);
  const nucleus = mesh(new THREE.SphereGeometry(.42, 32, 20), material(0xb9a4ff, { roughness: .38 }), [-.15, .12, .05]);
  root.add(nucleus);
  const nucleolus = mesh(new THREE.SphereGeometry(.14, 20, 14), material(0x8068d8, { roughness: .42 }), [-.15, .12, .42]);
  root.add(nucleolus);
  const mitochondriaMat = material(0xffb56b, { roughness: .45 });
  [[-.78,-.42,.15],[.72,-.38,.12],[.55,.55,-.1]].forEach((position, index) => {
    const item = mesh(new THREE.CapsuleGeometry(.16, .42, 8, 16), mitochondriaMat, position, [1, 1, 1]);
    item.rotation.z = index % 2 ? .7 : -.7;
    root.add(item);
  });
  const vacuole = mesh(new THREE.SphereGeometry(.28, 24, 16), material(0x83d8ff, { transparent: true, opacity: .42 }), [.78,.18,.22]);
  vacuole.scale.set(1.25,.8,.9);
  root.add(vacuole);
  const ribosomeMat = material(silver, { roughness: .55 });
  [[-.4,.7,.3],[.15,.72,.35],[.4,.1,.65],[-.7,.18,.5],[.05,-.65,.35],[-.25,-.55,.45]].forEach(position => root.add(mesh(new THREE.SphereGeometry(.055, 10, 8), ribosomeMat, position)));
  const hotspots = [
    addHotspot(root, "nucleus", [-.15,.12,.48], "Nucleus"),
    addHotspot(root, "mitochondria", [-.78,-.42,.42], "Mitochondria"),
    addHotspot(root, "membrane", [1.55,.15,.05], "Cell membrane"),
    addHotspot(root, "vacuole", [.78,.18,.48], "Vacuole")
  ];
  if (mode === "division") {
    nucleus.position.set(-.55,.12,.05);
    const nucleus2 = mesh(new THREE.SphereGeometry(.42,32,20), material(0xb9a4ff,{roughness:.38}), [.55,.12,.05]);
    root.add(nucleus2);
    const spindle = tube([[-.9,.12,.1],[0,.12,.1],[.9,.12,.1]], .025, gold);
    root.add(spindle);
    const divisionRing = mesh(new THREE.TorusGeometry(.55,.035,10,70), material(gold,{emissive:gold,emissiveIntensity:.2}), [0,0,.15]);
    divisionRing.rotation.x = Math.PI / 2;
    root.add(divisionRing);
    hotspots.push(addHotspot(root,"division",[0,.55,.35],"Division centre"), addHotspot(root,"spindle",[.3,.12,.42],"Spindle fibres"));
  }
  return { root, hotspots, animation(time) {
    root.rotation.y = time * .12;
    if (mode === "division") root.scale.setScalar(1 + Math.sin(time * 1.1) * .025);
  }};
}

function buildPhysics(mode) {
  const root = new THREE.Group();
  const ground = mesh(new THREE.BoxGeometry(4.2,.12,2.3), material(0x45484e,{roughness:.88}), [0,-.62,0]);
  root.add(ground);
  const block = mesh(new THREE.BoxGeometry(.8,.8,.8), material(gold,{roughness:.42,metalness:.08}), [-.7,.05,.15]);
  root.add(block);
  const force = arrow(new THREE.Vector3(-.2,.05,.15), new THREE.Vector3(1.35,.05,.15), gold);
  root.add(force);
  const surfaceLine = tube([[-1.7,-.55,.8],[1.7,-.55,.8]], .035, silver);
  root.add(surfaceLine);
  const hotspots = [
    addHotspot(root,"force",[1.35,.05,.15],"Applied force"),
    addHotspot(root,"mass",[-.7,.55,.15],"Mass"),
    addHotspot(root,"surface",[.4,-.55,.8],"Surface")
  ];
  if (mode === "circuit") {
    root.clear();
    const battery = mesh(new THREE.BoxGeometry(.55,.9,.55), material(silver,{metalness:.45}), [-1.25,.15,0]);
    const bulb = mesh(new THREE.SphereGeometry(.34,32,20), material(0xfff1a6,{emissive:gold,emissiveIntensity:.45,transparent:true,opacity:.85}), [1.15,.15,0]);
    const switchBox = mesh(new THREE.BoxGeometry(.42,.22,.42), material(dark), [.05,-.65,0]);
    root.add(battery,bulb,switchBox);
    root.add(tube([[-1.25,.6,0],[-1.25,1.1,0],[1.15,1.1,0],[1.15,.5,0]],.035,gold));
    root.add(tube([[-1.25,-.3,0],[-1.25,-.65,0],[.05,-.65,0]],.035,gold));
    root.add(tube([[-1.25,-.65,0],[.05,-.65,0],[1.15,-.65,0],[1.15,-.2,0]],.035,gold));
    const switchLever = tube([[-.15,-.55,.1],[.25,-.35,.1]],.035,white);
    root.add(switchLever);
    return { root, hotspots:[
      addHotspot(root,"battery",[-1.25,.65,.2],"Battery"),
      addHotspot(root,"bulb",[1.15,.55,.2],"Bulb"),
      addHotspot(root,"switch",[.05,-.35,.2],"Switch")
    ], animation(time){ bulb.material.emissiveIntensity=.25+Math.sin(time*2)*.12; root.rotation.y=.15+Math.sin(time*.25)*.12; }};
  }
  return { root, hotspots, animation(time) {
    block.position.x=-.7+Math.sin(time*.8)*.45;
    force.position.x=block.position.x+.5;
    root.rotation.y=Math.sin(time*.18)*.12;
  }};
}

function buildChemistry(mode) {
  const root = new THREE.Group();
  if (mode === "molecule") {
    const carbon = mesh(new THREE.SphereGeometry(.36,32,20), material(0x41454b,{roughness:.42}), [0,0,0]);
    root.add(carbon);
    const hydrogenMat = material(white,{roughness:.38});
    const positions=[[1.05,0,0],[-1.05,0,0],[0,1.05,0],[0,-1.05,0]];
    positions.forEach(position => {
      root.add(mesh(new THREE.SphereGeometry(.22,24,16),hydrogenMat,position));
      const start=new THREE.Vector3(0,0,0),end=new THREE.Vector3(...position);
      const direction=end.clone().sub(start),length=direction.length();
      const bond=mesh(new THREE.CylinderGeometry(.055,.055,length-.38,12),material(silver,{roughness:.42}),[0,0,0]);
      bond.position.copy(start.clone().add(end).multiplyScalar(.5));
      bond.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      root.add(bond);
    });
    return { root, hotspots:[
      addHotspot(root,"carbon",[0,.45,.25],"Carbon"),
      addHotspot(root,"hydrogen",[1.05,.25,.2],"Hydrogen"),
      addHotspot(root,"bond",[.55,.05,.15],"Covalent bond")
    ], animation(time){ root.rotation.y=time*.16; root.rotation.x=Math.sin(time*.2)*.12; }};
  }
  const nucleus = mesh(new THREE.SphereGeometry(.42,32,20), material(gold,{emissive:gold,emissiveIntensity:.12}), [0,0,0]);
  root.add(nucleus);
  const electronMat = material(0x69b7ff,{emissive:0x69b7ff,emissiveIntensity:.35});
  const electrons=[];
  [1.05,1.5,1.95].forEach((radius,index)=>{
    const orbit=mesh(new THREE.TorusGeometry(radius,.012,8,72),material(silver,{transparent:true,opacity:.35}),[0,0,0]);
    orbit.rotation.x=Math.PI/2+index*.25;
    orbit.rotation.y=index*.5;
    root.add(orbit);
    const electron=mesh(new THREE.SphereGeometry(.09,14,10),electronMat,[radius,0,0]);
    electron.userData.radius=radius;electron.userData.speed=.7+index*.18;electron.userData.phase=index*1.4;
    electrons.push(electron);root.add(electron);
  });
  return { root, hotspots:[
    addHotspot(root,"nucleus",[0,.45,.2],"Nucleus"),
    addHotspot(root,"electron",[1.05,.15,.2],"Electron"),
    addHotspot(root,"orbit",[1.5,.25,.2],"Electron shell")
  ], animation(time){ root.rotation.y=time*.1; electrons.forEach(e=>{e.position.x=Math.cos(time*e.userData.speed+e.userData.phase)*e.userData.radius;e.position.z=Math.sin(time*e.userData.speed+e.userData.phase)*e.userData.radius;}); }};
}

function buildMath(mode) {
  const root=new THREE.Group();
  const cube=mesh(new THREE.BoxGeometry(1.15,1.15,1.15),material(0x72b7ff,{roughness:.42}),[-1.15,.15,.1]);
  const sphere=mesh(new THREE.SphereGeometry(.72,32,20),material(gold,{roughness:.38}),[.15,.15,.1]);
  const cone=mesh(new THREE.ConeGeometry(.68,1.45,32),material(0x9d87ff,{roughness:.42}),[1.25,-.05,.1]);
  root.add(cube,sphere,cone);
  if(mode==="transform"){
    root.clear();
    const transformed=mesh(new THREE.BoxGeometry(1.25,1.25,1.25),material(gold,{roughness:.42}),[0,.15,.1]);
    root.add(transformed);
    const axis=tube([[0,-1.5,0],[0,1.5,0]],.035,silver);root.add(axis);
    const plane=mesh(new THREE.PlaneGeometry(3.2,2.6),material(0x69b7ff,{transparent:true,opacity:.15,side:THREE.DoubleSide}),[0,0,-.7]);plane.rotation.x=Math.PI/2;root.add(plane);
    return {root,hotspots:[
      addHotspot(root,"cube",[0,.85,.35],"Original shape"),
      addHotspot(root,"axis",[.15,1.35,.2],"Axis"),
      addHotspot(root,"plane",[1.1,.1,-.7],"Plane")
    ],animation(time){root.rotation.y=time*.14;transformed.rotation.y=time*.25;}};
  }
  return {root,hotspots:[
    addHotspot(root,"cube",[-1.15,.85,.35],"Cube"),
    addHotspot(root,"sphere",[.15,.85,.35],"Sphere"),
    addHotspot(root,"cone",[1.25,.85,.35],"Cone")
  ],animation(time){root.rotation.y=time*.12;root.rotation.x=Math.sin(time*.22)*.08;}};
}

function buildComputing(mode) {
  const root=new THREE.Group();
  if(mode==="linked"){
    const nodes=[];
    [[-1.45,0,0],[0,0,0],[1.45,0,0]].forEach((position,index)=>{
      const node=mesh(new THREE.BoxGeometry(.75,.75,.75),material(index===0?gold:silver,{roughness:.42}),position);root.add(node);nodes.push(node);
      if(index<2)root.add(arrow(new THREE.Vector3(position[0]+.38,0,0),new THREE.Vector3(position[0]+1.05,0,0),gold));
    });
    return {root,hotspots:[
      addHotspot(root,"node",[-1.45,.55,.25],"Node"),
      addHotspot(root,"pointer",[-.75,.15,.25],"Pointer"),
      addHotspot(root,"head",[-1.45,-.55,.25],"Head")
    ],animation(time){nodes.forEach((node,index)=>node.position.y=Math.sin(time*1.2+index)*.08);root.rotation.y=Math.sin(time*.2)*.15;}};
  }
  const values=mode==="sorting"?[7,2,5,9,3]:[4,8,1,6,3];
  const bars=[];
  values.forEach((value,index)=>{
    const bar=mesh(new THREE.BoxGeometry(.55,value*.13,.55),material(index===2?gold:silver,{roughness:.42}),[-1.6+index*.8,-.25+value*.065,0]);
    root.add(bar);bars.push(bar);
  });
  const ids=mode==="array"?["index","value","capacity"]:["bar","comparison","swap"];
  const labels=mode==="array"?["Index","Value","Capacity"]:["Value","Comparison","Swap"];
  const hotspots=[
    addHotspot(root,ids[0],[.0,.75,.25],labels[0]),
    addHotspot(root,ids[1],[.8,.55,.25],labels[1]),
    addHotspot(root,ids[2],[-.8,.55,.25],labels[2])
  ];
  return {root,hotspots,animation(time){
    root.rotation.y=Math.sin(time*.18)*.12;
    if(mode==="sorting"){
      const active=Math.floor((time*.7)%bars.length);
      bars.forEach((bar,index)=>bar.scale.y=1+(index===active?Math.sin(time*4)*.12:0));
    }
  }};
}

function buildObject(object) {
  if(object==="cell")return buildCell("cell");
  if(object==="division")return buildCell("division");
  if(object==="motion")return buildPhysics("motion");
  if(object==="circuit")return buildPhysics("circuit");
  if(object==="atom")return buildChemistry("atom");
  if(object==="molecule")return buildChemistry("molecule");
  if(object==="solids")return buildMath("solids");
  if(object==="transform")return buildMath("transform");
  if(object==="array")return buildComputing("array");
  if(object==="sorting")return buildComputing("sorting");
  if(object==="linked")return buildComputing("linked");
  return buildMath("solids");
}

export function createScene({ host, object, hotspots, onHotspot, reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = "ai3d-canvas";
  renderer.domElement.setAttribute("aria-label","Interactive 3D educational object");
  host.replaceChildren(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,1,.1,100);
  camera.position.set(0,.15,5.2);
  scene.add(new THREE.HemisphereLight(0xffffff,0x222222,2.2));
  const key=new THREE.DirectionalLight(0xffffff,3.2);key.position.set(3,4,5);scene.add(key);
  const rim=new THREE.DirectionalLight(gold,1.8);rim.position.set(-4,-1,-3);scene.add(rim);
  const model=buildObject(object);
  const root=model.root;
  root.scale.setScalar(.92);
  scene.add(root);
  const hotspotButtons=[];
  hotspots.forEach(hotspot=>{
    const button=document.createElement("button");
    button.type="button";button.className="ai3d-hotspot";button.dataset.hotspot=hotspot.id;button.textContent=hotspot.label;button.setAttribute("aria-pressed","false");
    button.addEventListener("click",()=>onHotspot(hotspot.id));
    const hotspotPosition=model.hotspots.find(item=>item.id===hotspot.id);
    host.append(button);hotspotButtons.push({button,position:hotspotPosition?hotspotPosition.position:new THREE.Vector3()});
  });
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  const pointers=new Map();
  let lastPinch=0,dragged=false,animation=!reducedMotion;
  let lastX=0,lastY=0;
  const setPointer=(event)=>{const rect=renderer.domElement.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;};
  renderer.domElement.addEventListener("pointerdown",event=>{
    renderer.domElement.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});lastX=event.clientX;lastY=event.clientY;dragged=false;
  });
  renderer.domElement.addEventListener("pointermove",event=>{
    if(!pointers.has(event.pointerId))return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2){const points=[...pointers.values()];const distance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);if(lastPinch)camera.position.z=THREE.MathUtils.clamp(camera.position.z+(lastPinch-distance)*.012,3.1,8);lastPinch=distance;dragged=true;return;}
    const dx=event.clientX-lastX,dy=event.clientY-lastY;if(Math.abs(dx)+Math.abs(dy)>2)dragged=true;
    root.rotation.y+=dx*.008;root.rotation.x+=dy*.006;lastX=event.clientX;lastY=event.clientY;
  });
  renderer.domElement.addEventListener("pointerup",event=>{
    pointers.delete(event.pointerId);lastPinch=0;
    if(dragged)return;
    setPointer(event);raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(root.children,true).find(item=>item.object.userData.hotspot);
    if(hit)onHotspot(hit.object.userData.hotspot);
  });
  renderer.domElement.addEventListener("wheel",event=>{event.preventDefault();camera.position.z=THREE.MathUtils.clamp(camera.position.z+event.deltaY*.004,3.1,8);},{passive:false});
  const resize=()=>{
    const width=host.clientWidth,height=host.clientHeight||470;
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  };
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const startedAt=performance.now();
  let frame=0;
  const render=()=>{
    frame=requestAnimationFrame(render);
    const time=(performance.now()-startedAt)/1000;
    if(animation)model.animation(time);
    hotspotButtons.forEach(({button,position})=>{
      const world=root.localToWorld(position.clone());
      const projected=world.project(camera);
      const visible=projected.z<1;
      button.hidden=!visible;
      button.style.left=((projected.x*.5+.5)*host.clientWidth)+"px";
      button.style.top=((-projected.y*.5+.5)*host.clientHeight)+"px";
    });
    renderer.render(scene,camera);
  };
  render();
  return {
    rotate(value){root.rotation.y+=value;},
    zoomBy(value){camera.position.z=THREE.MathUtils.clamp(camera.position.z+value,3.1,8);},
    reset(){root.rotation.set(0,0,0);camera.position.set(0,.15,5.2);},
    setAnimation(value){animation=value;},
    dispose(){cancelAnimationFrame(frame);observer.disconnect();renderer.dispose();host.replaceChildren();}
  };
}
